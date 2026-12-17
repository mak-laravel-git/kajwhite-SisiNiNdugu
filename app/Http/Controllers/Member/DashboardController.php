<?php

namespace App\Http\Controllers\Member;

use App\Enums\JoiningFeeStatusEnum;
use App\Enums\MembershipStatusEnum;
use App\Http\Controllers\Controller;
use App\Http\Resources\AnnouncementResource;
use App\Http\Resources\MemberProfileResource;
use App\Http\Resources\NotificationResource;
use App\Models\Announcement;
use App\Services\AnnouncementService;
use App\Services\CampaignContributionDirectoryService;
use App\Services\MembershipReapplicationService;
use Illuminate\Http\Request;
use Illuminate\Notifications\DatabaseNotification;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __construct(
        private CampaignContributionDirectoryService $contributions,
        private MembershipReapplicationService $reapplications,
        private AnnouncementService $announcements,
    ) {}

    public function __invoke(Request $request): Response
    {
        $profile = $request->user()->memberProfile;

        $application = $profile
            ? MemberProfileResource::make($profile->load(['user', 'nextOfKin', 'familyMembers']))->resolve()
            : null;

        // A reapplying member keeps their number, but sees it again only once approved.
        if ($profile?->membership_status === MembershipStatusEnum::PENDING_APPROVAL) {
            $application['membershipNumber'] = null;
        }

        $fee = $profile?->joiningFeeObligation;
        $owesFee = $fee !== null && in_array($fee->status, [JoiningFeeStatusEnum::UNPAID, JoiningFeeStatusEnum::REJECTED], true);

        return Inertia::render('member/dashboard', [
            'annualFeeDue' => $owesFee ? [
                'label' => $fee->label(),
                'dueDate' => $fee->due_date?->toDateString(),
                'amountCents' => $fee->amount_cents,
                'overdue' => $fee->isPastDue(),
            ] : null,
            'recentNotifications' => $request->user()->notifications()->limit(5)->get()
                ->map(fn (DatabaseNotification $notification): array => NotificationResource::make($notification)->resolve())
                ->all(),
            'application' => $application,
            'canReapply' => $profile !== null && $this->reapplications->blockedReason($profile) === null,
            'contributionSummary' => $profile ? $this->contributions->memberSummary($profile) : null,
            'activeCampaigns' => $profile ? $this->contributions->activeCampaignsFor($profile) : [],
            // Applicants cannot open announcements in the portal yet.
            'recentAnnouncements' => in_array($profile?->membership_status, [null, MembershipStatusEnum::PENDING_APPROVAL, MembershipStatusEnum::REJECTED], true)
                ? []
                : $this->announcements->latestPublished()
                    ->map(fn (Announcement $item): array => AnnouncementResource::published($item, forMember: true))
                    ->all(),
        ]);
    }
}
