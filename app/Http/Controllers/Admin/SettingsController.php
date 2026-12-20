<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\DestroyEmailSettingsRequest;
use App\Http\Requests\Admin\DestroySmsSettingsRequest;
use App\Http\Requests\Admin\TestSmsRequest;
use App\Http\Requests\Admin\UpdateEmailSettingsRequest;
use App\Http\Requests\Admin\UpdateMembershipFeeRequest;
use App\Http\Requests\Admin\UpdateOrganizationSettingsRequest;
use App\Http\Requests\Admin\UpdatePaymentSettingsRequest;
use App\Http\Requests\Admin\UpdateSmsSettingsRequest;
use App\Models\Campaign;
use App\Models\MemberProfile;
use App\Models\MembershipFeeChange;
use App\Models\User;
use App\Notifications\TestEmailNotification;
use App\Services\FundDistributionService;
use App\Services\SettingsService;
use App\Services\Sms\SmsService;
use App\Support\PhoneNumber;
use App\Support\PortalAdmin;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Throwable;

class SettingsController extends Controller
{
    /**
     * Plain-language names for the texts an admin can switch on or off.
     *
     * @var array<string, string>
     */
    private const SMS_EVENT_LABELS = [
        'campaign_published' => 'A new campaign is published',
        'death_announcement' => 'A death announcement is published',
        'contribution_due_soon' => 'A contribution is due soon',
        'contribution_overdue' => 'A contribution is overdue',
        'annual_fee_final_warning' => 'Final warning about the annual fee',
        'account_suspended' => 'A member is suspended',
        'account_removed' => 'A member is removed',
        'payment_verified' => 'A payment is verified',
        'payment_rejected' => 'A payment is rejected',
    ];

    public function __construct(private SettingsService $settings) {}

    public function general(): Response
    {
        return Inertia::render('admin/settings/general', [
            'settings' => $this->settings->organization(),
            'logoUrl' => $this->settings->logoUrl(),
            'hasCustomLogo' => $this->settings->hasCustomLogo(),
            'currency' => 'USD',
            'timezone' => config('app.timezone'),
        ]);
    }

    public function updateGeneral(UpdateOrganizationSettingsRequest $request): RedirectResponse
    {
        $this->settings->updateOrganization(
            $request->validated(),
            $request->user(),
            $request->file('logo'),
            $request->boolean('removeLogo'),
        );

        return $this->saved('admin.settings.general', 'Organization settings saved.');
    }

    public function membership(): Response
    {
        return Inertia::render('admin/settings/membership', [
            'rules' => [
                'annualFee' => $this->settings->membershipFeeCents() / 100,
                'probationDays' => MemberProfile::probationDays(),
                'reapplicationWaitDays' => MemberProfile::reapplicationWaitDays(),
                'suspensionGraceDays' => MemberProfile::suspensionGraceDays(),
            ],
            'feeHistory' => MembershipFeeChange::query()
                ->with('changedBy')
                ->latest('id')
                ->get()
                ->map(fn (MembershipFeeChange $change): array => [
                    'id' => (string) $change->id,
                    'changedAt' => $change->created_at?->toIso8601String(),
                    'changedBy' => $change->changedBy?->name ?? 'System',
                    'oldAmountCents' => $change->old_amount_cents,
                    'newAmountCents' => $change->new_amount_cents,
                    'note' => $change->note,
                ])
                ->all(),
        ]);
    }

    public function updateMembership(UpdateMembershipFeeRequest $request): RedirectResponse
    {
        $changed = $this->settings->updateMembershipFee(
            $request->amountCents(),
            $request->user(),
            $request->validated('note'),
        );

        return $this->saved(
            'admin.settings.membership',
            $changed ? 'Annual membership fee updated.' : 'The fee is already that amount.',
        );
    }

    public function campaigns(FundDistributionService $distributions): Response
    {
        return Inertia::render('admin/settings/campaigns', [
            'rules' => [
                'deadlineDays' => Campaign::deadlineDays(),
                'suspensionGraceDays' => MemberProfile::suspensionGraceDays(),
                'probationDays' => MemberProfile::probationDays(),
                'administrativeFee' => $distributions->feePerContributionCents() / 100,
            ],
        ]);
    }

    public function payment(): Response
    {
        return Inertia::render('admin/settings/payment', [
            'settings' => [
                ...Arr::except($this->settings->zelle(), 'qrPath'),
                'qrUrl' => $this->settings->zelleQrUrl('admin.settings.payment.qr'),
            ],
        ]);
    }

    public function paymentQr(): StreamedResponse
    {
        return $this->settings->zelleQrResponse();
    }

    public function updatePayment(UpdatePaymentSettingsRequest $request): RedirectResponse
    {
        $this->settings->updateZelle($request->safe()->except('qr'), $request->user(), $request->file('qr'));

        return $this->saved('admin.settings.payment', 'Payment details saved.');
    }

    public function email(Request $request): Response
    {
        return Inertia::render('admin/settings/email', [
            'settings' => $this->settings->smtpForForm(),
            'testRecipient' => $request->user()->email,
        ]);
    }

    public function updateEmail(UpdateEmailSettingsRequest $request): RedirectResponse
    {
        $this->settings->updateSmtp($request->validated(), $request->user());

        return $this->saved('admin.settings.email', 'Email settings saved. Send a test email to check them.');
    }

    public function destroyEmail(DestroyEmailSettingsRequest $request): RedirectResponse
    {
        $this->settings->clearSmtp($request->user());

        return $this->saved('admin.settings.email', 'Now using the server default email settings.');
    }

    public function testEmail(Request $request): RedirectResponse
    {
        $admin = $request->user();

        try {
            Notification::sendNow($admin, new TestEmailNotification);
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => 'Test email failed: '.Str::limit($exception->getMessage(), 200),
            ]);

            return redirect()->route('admin.settings.email');
        }

        return $this->saved('admin.settings.email', "Test email sent to {$admin->email}.");
    }

    public function sms(Request $request): Response
    {
        return Inertia::render('admin/settings/sms', [
            'settings' => $this->settings->smsForForm(),
            'eventLabels' => self::SMS_EVENT_LABELS,
            'testRecipient' => PhoneNumber::e164($request->user()->memberProfile?->phone) ?? '',
        ]);
    }

    public function updateSms(UpdateSmsSettingsRequest $request): RedirectResponse
    {
        $this->settings->updateSms($request->validated(), $request->user());

        return $this->saved('admin.settings.sms', 'SMS settings saved. Send a test text to check them.');
    }

    public function destroySms(DestroySmsSettingsRequest $request): RedirectResponse
    {
        $this->settings->clearSms($request->user());

        return $this->saved('admin.settings.sms', 'Now using the server default SMS settings.');
    }

    public function testSms(TestSmsRequest $request, SmsService $sms): RedirectResponse
    {
        $log = $sms->sendToNumber(
            $request->validated('to'),
            'test',
            SmsService::compose('This is a test text from '.$this->settings->organization()['name'].'.'),
            $request->user(),
        );

        $message = match ($log->status) {
            'sent' => "Test text sent to {$log->to}.",
            'logged' => "Test text recorded in SMS History (log mode: nothing was sent to {$log->to}).",
            default => 'Test text failed: '.($log->error ?? 'unknown error'),
        };

        Inertia::flash('toast', ['type' => $log->status === 'failed' || $log->status === 'skipped' ? 'error' : 'success', 'message' => $message]);

        return redirect()->route('admin.settings.sms');
    }

    public function accounts(): Response
    {
        return Inertia::render('admin/settings/accounts', [
            'admins' => User::role(PortalAdmin::roles())
                ->with('roles')
                ->orderBy('name')
                ->get()
                ->map(fn (User $user) => [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'roles' => $user->getRoleNames(),
                ]),
        ]);
    }

    private function saved(string $route, string $message): RedirectResponse
    {
        Inertia::flash('toast', ['type' => 'success', 'message' => $message]);

        return redirect()->route($route);
    }
}
