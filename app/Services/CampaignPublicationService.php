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
     *     amountPerMemberCents: int,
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

        $campaign = Campaign::create([
            'claim_id' => $claim->id,
            'title' => $data['title'],
            'deceased_name' => $claim->deceased_name,
            'public_description' => $data['publicDescription'],
            'private_notes' => $data['privateNotes'] ?? null,
            'amount_per_member_cents' => $data['amountPerMemberCents'],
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

            $cohort = $this->cohortProfiles($locked->date_of_loss);
            $announcementAt = $locked->announcement_at?->copy()->startOfDay() ?? now()->startOfDay();
            $dueAt = Campaign::dueAtFor($announcementAt);

            $locked->update([
                'status' => CampaignStatusEnum::Published,
                'announcement_at' => $announcementAt,
                'due_at' => $dueAt,
                'expected_contributors' => $cohort->count(),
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
     * Change the amount or deadline of a campaign. Payments already sent keep
     * the amount they were for; refunds and top-ups are not decided, and nor
     * is undoing a suspension that already happened.
     *
     * A draft only takes a new amount: its deadline follows from the
     * announcement date when it is published.
     *
     * @return bool false when nothing was different
     */
    public function updateTerms(Campaign $campaign, User $admin, int $amountCents, ?CarbonInterface $dueDate = null, ?string $reason = null): bool
    {
        return DB::transaction(function () use ($campaign, $admin, $amountCents, $dueDate, $reason): bool {
            $locked = Campaign::query()->whereKey($campaign->getKey())->lockForUpdate()->firstOrFail();

            if (! in_array($locked->status, [CampaignStatusEnum::Draft, CampaignStatusEnum::Published], true)) {
                throw ValidationException::withMessages([
                    'campaign' => 'A closed campaign cannot be changed.',
                ]);
            }

            $published = $locked->status === CampaignStatusEnum::Published;
            $oldAmount = $locked->amount_per_member_cents;
            $oldDueAt = $locked->due_at;
            $newDueAt = $published && $dueDate !== null && $dueDate->toDateString() !== $oldDueAt?->toDateString()
                ? $dueDate->copy()->endOfDay()->startOfSecond()
                : null;

            if ($newDueAt !== null && ($newDueAt->isPast() || $newDueAt->lt($locked->announcement_at ?? $newDueAt))) {
                throw ValidationException::withMessages([
                    'dueDate' => 'The new deadline cannot be before today or before the announcement date.',
                ]);
            }

            if ($amountCents === $oldAmount && $newDueAt === null) {
                return false;
            }

            $locked->update([
                'amount_per_member_cents' => $amountCents,
                'due_at' => $newDueAt ?? $oldDueAt,
            ]);

            if (! $published) {
                return true;
            }

            $locked->obligations()
                ->whereIn('status', CampaignObligation::owedStatuses())
                ->update(['amount_due_cents' => $amountCents]);

            if ($newDueAt !== null) {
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
            }

            $locked->revisions()->create([
                'changed_by' => $admin->id,
                'old_amount_cents' => $oldAmount,
                'new_amount_cents' => $amountCents,
                'old_due_at' => $oldDueAt,
                'new_due_at' => $newDueAt ?? $oldDueAt,
                'reason' => $reason,
            ]);

            AdminActivity::create([
                'admin_id' => $admin->id,
                'action' => 'Changed campaign amount or deadline',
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

            return $locked->fresh();
        });
    }

    /**
     * Approved members with a membership number who had already joined when
     * the loss occurred. "Joined" is taken to be the approval date.
     *
     * @return Collection<int, MemberProfile>
     */
    public function cohortProfiles(CarbonInterface $dateOfLoss): Collection
    {
        return MemberProfile::query()
            ->whereNotNull('membership_number')
            ->where('membership_status', MembershipStatusEnum::APPROVED)
            ->where(fn (Builder $query) => $query
                ->whereNull('approved_at')
                ->orWhere('approved_at', '<=', $dateOfLoss->copy()->endOfDay()))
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
