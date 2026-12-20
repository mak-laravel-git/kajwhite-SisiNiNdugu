<?php

namespace App\Services;

use App\Enums\CampaignCollectionMethodEnum;
use App\Enums\CampaignObligationStatusEnum;
use App\Enums\CampaignStatusEnum;
use App\Enums\CampaignVisibilityEnum;
use App\Enums\ClaimStatusEnum;
use App\Enums\MembershipStatusEnum;
use App\Models\AdminActivity;
use App\Models\Campaign;
use App\Models\CampaignObligation;
use App\Models\Claim;
use App\Models\MemberProfile;
use App\Models\User;
use App\Notifications\CampaignClosedNotification;
use App\Notifications\CampaignPublishedNotification;
use App\Notifications\CampaignUpdatedNotification;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class CampaignPublicationService
{
    /**
     * @param  array{
     *     title: string,
     *     publicDescription: string,
     *     privateNotes?: string|null,
     *     goalAmountCents: int,
     *     announcementAt: string,
     *     collectionMethod: string,
     *     authorizedDestination?: string|null,
     *     visibility: string
     * }  $data
     */
    public function createDraftFromClaim(Claim $claim, User $admin, array $data): Campaign
    {
        if ($claim->status !== ClaimStatusEnum::APPROVED) {
            throw ValidationException::withMessages([
                'claim' => 'Only an approved claim can become a campaign.',
            ]);
        }

        if ($claim->campaign()->exists()) {
            throw ValidationException::withMessages([
                'claim' => 'A campaign already exists for this claim.',
            ]);
        }

        $announcementAt = Carbon::parse($data['announcementAt'])->startOfDay();

        // An estimate: the share is worked out again when the campaign is published.
        $share = Campaign::shareCents($data['goalAmountCents'], $this->cohortProfiles($claim->member_profile_id)->count());

        $campaign = Campaign::create([
            'claim_id' => $claim->id,
            'title' => $data['title'],
            'deceased_name' => $claim->deceased_name,
            'public_description' => $data['publicDescription'],
            'private_notes' => $data['privateNotes'] ?? null,
            'goal_amount_cents' => $data['goalAmountCents'],
            'amount_per_member_cents' => $share,
            'date_of_loss' => $claim->date_of_death,
            'announcement_at' => $announcementAt,
            'due_at' => Campaign::dueAtFor($announcementAt),
            'expected_contributors' => 0,
            'collection_method' => CampaignCollectionMethodEnum::from($data['collectionMethod']),
            'authorized_destination' => $data['authorizedDestination'] ?? null,
            'visibility' => CampaignVisibilityEnum::from($data['visibility']),
            'status' => CampaignStatusEnum::Draft,
            'created_by' => $admin->id,
        ]);

        AdminActivity::create([
            'admin_id' => $admin->id,
            'action' => 'Created campaign draft from claim',
            'target' => "{$campaign->title} ({$claim->reference})",
        ]);

        return $campaign;
    }

    /**
     * Publish a draft campaign: snapshot obligations and mark the linked claim.
     */
    public function publish(Campaign $campaign, User $admin): Campaign
    {
        return DB::transaction(function () use ($campaign, $admin): Campaign {
            $locked = Campaign::query()->whereKey($campaign->getKey())->lockForUpdate()->firstOrFail();

            if ($locked->status === CampaignStatusEnum::Published) {
                return $locked->load(['obligations', 'claim']);
            }

            if ($locked->status !== CampaignStatusEnum::Draft) {
                throw ValidationException::withMessages([
                    'campaign' => 'Only a draft campaign can be published.',
                ]);
            }

            $cohort = $this->cohortProfiles($locked->claim?->member_profile_id);
            $goalCents = $locked->goal_amount_cents;

            if ($goalCents !== null && $cohort->isEmpty()) {
                throw ValidationException::withMessages([
                    'campaign' => 'There are no approved members to share the goal between.',
                ]);
            }
            $announcementAt = $locked->announcement_at?->copy()->startOfDay() ?? now()->startOfDay();
            $dueAt = Campaign::dueAtFor($announcementAt);

            $locked->update([
                'status' => CampaignStatusEnum::Published,
                'announcement_at' => $announcementAt,
                'due_at' => $dueAt,
                'expected_contributors' => $cohort->count(),
                // Fixed from here on: members who join later are not counted.
                ...$goalCents === null ? [] : ['amount_per_member_cents' => Campaign::shareCents($goalCents, $cohort->count())],
            ]);

            foreach ($cohort as $profile) {
                $locked->obligations()->firstOrCreate(
                    ['member_profile_id' => $profile->id],
                    [
                        'amount_due_cents' => $locked->amount_per_member_cents,
                        'status' => CampaignObligationStatusEnum::Unpaid,
                    ],
                );
            }

            foreach ($locked->obligations()->with('memberProfile.user')->get() as $obligation) {
                $obligation->memberProfile->user->notify(new CampaignPublishedNotification($obligation));
            }

            if ($locked->claim_id !== null) {
                $this->markClaimCampaignCreated($locked->claim_id, $admin, $locked);
            }

            AdminActivity::create([
                'admin_id' => $admin->id,
                'action' => 'Published bereavement campaign',
                'target' => $locked->title,
            ]);

            return $locked->fresh(['obligations', 'claim']);
        });
    }

    /**
     * Move the deadline of a published campaign. The goal and each member's
     * share are fixed once the campaign exists. Suspensions that already
     * happened are not reversed.
     *
     * @return bool false when nothing was different
     */
    public function updateDeadline(Campaign $campaign, User $admin, CarbonInterface $dueDate, ?string $reason = null): bool
    {
        return DB::transaction(function () use ($campaign, $admin, $dueDate, $reason): bool {
            $locked = Campaign::query()->whereKey($campaign->getKey())->lockForUpdate()->firstOrFail();

            if ($locked->status !== CampaignStatusEnum::Published) {
                throw ValidationException::withMessages([
                    'campaign' => 'Only a published campaign can be changed.',
                ]);
            }

            $oldDueAt = $locked->due_at;

            if ($dueDate->toDateString() === $oldDueAt?->toDateString()) {
                return false;
            }

            $newDueAt = $dueDate->copy()->endOfDay()->startOfSecond();

            if ($newDueAt->isPast() || $newDueAt->lt($locked->announcement_at ?? $newDueAt)) {
                throw ValidationException::withMessages([
                    'dueDate' => 'The new deadline cannot be before today or before the announcement date.',
                ]);
            }

            $locked->update(['due_at' => $newDueAt]);

            $locked->obligations()
                ->where('status', CampaignObligationStatusEnum::Overdue)
                ->whereNotNull('rejection_reason')
                ->update(['status' => CampaignObligationStatusEnum::Rejected]);
            $locked->obligations()
                ->where('status', CampaignObligationStatusEnum::Overdue)
                ->update(['status' => CampaignObligationStatusEnum::Unpaid]);
            $locked->obligations()->update([
                'due_soon_reminded_at' => null,
                'overdue_reminded_at' => null,
            ]);

            $locked->revisions()->create([
                'changed_by' => $admin->id,
                'old_amount_cents' => $locked->amount_per_member_cents,
                'new_amount_cents' => $locked->amount_per_member_cents,
                'old_due_at' => $oldDueAt,
                'new_due_at' => $newDueAt,
                'reason' => $reason,
            ]);

            AdminActivity::create([
                'admin_id' => $admin->id,
                'action' => 'Changed campaign deadline',
                'target' => $locked->title,
            ]);

            foreach ($locked->obligations()->with(['campaign', 'memberProfile.user'])->get() as $obligation) {
                $obligation->memberProfile->user->notify(new CampaignUpdatedNotification($obligation));
            }

            return true;
        });
    }

    public function close(Campaign $campaign, User $admin): Campaign
    {
        return DB::transaction(function () use ($campaign, $admin): Campaign {
            $locked = Campaign::query()->whereKey($campaign->getKey())->lockForUpdate()->firstOrFail();

            if ($locked->status !== CampaignStatusEnum::Published) {
                throw ValidationException::withMessages([
                    'campaign' => 'Only a published campaign can be closed.',
                ]);
            }

            $locked->update(['status' => CampaignStatusEnum::Closed]);

            AdminActivity::create([
                'admin_id' => $admin->id,
                'action' => 'Closed bereavement campaign',
                'target' => $locked->title,
            ]);

            $locked->obligations()
                ->whereIn('status', CampaignObligation::owedStatuses())
                ->with(['campaign', 'memberProfile.user'])
                ->get()
                ->each(fn (CampaignObligation $obligation) => $obligation->memberProfile->user->notify(
                    new CampaignClosedNotification($obligation),
                ));

            return $locked->fresh();
        });
    }

    /**
     * Who a campaign published now would be shared between: every approved
     * member with a membership number whose official joining date has been
     * reached, except the bereaved member. Members from before this system may
     * have no date.
     *
     * @return Collection<int, MemberProfile>
     */
    public function cohortProfiles(?int $bereavedProfileId = null): Collection
    {
        return MemberProfile::query()
            ->whereNotNull('membership_number')
            ->where('membership_status', MembershipStatusEnum::APPROVED)
            ->where(fn (Builder $query) => $query
                ->whereNull('approved_at')
                ->orWhere('approved_at', '<=', now()))
            ->when($bereavedProfileId, fn (Builder $query) => $query->whereKeyNot($bereavedProfileId))
            ->orderBy('membership_number')
            ->get();
    }

    private function markClaimCampaignCreated(int $claimId, User $admin, Campaign $campaign): void
    {
        $claim = Claim::query()->whereKey($claimId)->lockForUpdate()->first();

        if ($claim === null || $claim->status !== ClaimStatusEnum::APPROVED) {
            return;
        }

        if (! $claim->status->canTransitionTo(ClaimStatusEnum::CAMPAIGN_CREATED)) {
            return;
        }

        $claim->update([
            'status' => ClaimStatusEnum::CAMPAIGN_CREATED,
            'reviewed_by' => $admin->id,
            'reviewed_at' => now(),
        ]);

        $claim->events()->create([
            'actor_id' => $admin->id,
            'event' => 'Campaign created',
            'note' => $campaign->title,
        ]);
    }
}
