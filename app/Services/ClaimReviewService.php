<?php

namespace App\Services;

use App\Enums\ClaimStatusEnum;
use App\Models\AdminActivity;
use App\Models\Claim;
use App\Models\User;
use App\Notifications\ClaimStatusNotification;
use Illuminate\Support\Facades\DB;

class ClaimReviewService
{
    /**
     * Approve a claim. Returns false when it can no longer be approved.
     */
    public function approve(Claim $claim, User $admin, ?string $notes = null): bool
    {
        return $this->transition($claim, $admin, ClaimStatusEnum::APPROVED, 'Claim approved', 'Approved bereavement claim', $notes);
    }

    /**
     * Reject a claim with a reason the member can read.
     */
    public function reject(Claim $claim, User $admin, string $reason): bool
    {
        return $this->transition($claim, $admin, ClaimStatusEnum::REJECTED, 'Claim rejected', 'Rejected bereavement claim', $reason);
    }

    /**
     * Ask the member for more information or documents.
     */
    public function requestInfo(Claim $claim, User $admin, string $message): bool
    {
        return $this->transition(
            $claim,
            $admin,
            ClaimStatusEnum::ADDITIONAL_INFO_REQUIRED,
            'Additional information requested',
            'Requested more information on bereavement claim',
            $message,
        );
    }

    /**
     * Move the claim under a row lock, so two admins (or a double submit)
     * can never both decide it. Returns false when the move is not allowed
     * from the claim's current status.
     */
    private function transition(Claim $claim, User $admin, ClaimStatusEnum $to, string $event, string $activity, ?string $note): bool
    {
        return DB::transaction(function () use ($claim, $admin, $to, $event, $activity, $note): bool {
            $locked = Claim::query()->with('memberProfile.user')->whereKey($claim->getKey())->lockForUpdate()->firstOrFail();

            if (! $locked->status->canTransitionTo($to)) {
                return false;
            }

            $locked->update([
                'status' => $to,
                'admin_notes' => $note !== null && $note !== '' ? $note : $locked->admin_notes,
                'reviewed_by' => $admin->id,
                'reviewed_at' => now(),
            ]);

            $locked->events()->create([
                'actor_id' => $admin->id,
                'event' => $event,
                'note' => $note !== null && $note !== '' ? $note : null,
            ]);

            $locked->memberProfile->user->notify(ClaimStatusNotification::for($locked, match ($to) {
                ClaimStatusEnum::APPROVED => ClaimStatusNotification::APPROVED,
                ClaimStatusEnum::REJECTED => ClaimStatusNotification::REJECTED,
                default => ClaimStatusNotification::INFO_REQUIRED,
            }));

            AdminActivity::create([
                'admin_id' => $admin->id,
                'action' => $activity,
                'target' => "{$locked->reference} ({$locked->memberProfile->user->name})",
            ]);

            return true;
        });
    }
}
