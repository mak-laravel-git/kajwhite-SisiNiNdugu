<?php

namespace App\Services;

use App\Models\AdminActivity;
use App\Models\JoiningFeeObligation;
use App\Models\MembershipFeeChange;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Settings an admin can change from the panel. Values are read from the
 * database every time (no caching) so long-running queue workers pick up
 * changes without a restart.
 */
class SettingsService
{
    private const ORGANIZATION = 'organization';

    private const ZELLE = 'zelle';

    private const ZELLE_DISK = 'local';

    private const LOGO_DISK = 'local';

    private const DEFAULT_LOGO = '/images/logo/logo.png';

    private const SMTP = 'smtp';

    private const SMS = 'sms';

    private const MEMBERSHIP_FEE = 'membership_fee';

    /**
     * @return array{name: string, email: string, phones: list<string>}
     */
    public function organization(): array
    {
        $saved = $this->get(self::ORGANIZATION);

        return [
            'name' => $saved['name'] ?? (string) config('snn.organization_name'),
            'email' => $saved['email'] ?? (string) config('snn.contact_email'),
            'phones' => array_values(array_filter($saved['phones'] ?? (array) config('snn.contact_phones'))),
        ];
    }

    /**
     * A new logo replaces the saved one; otherwise it is kept unless the
     * admin removes it.
     *
     * @param  array{name: string, email: string, phones: array<int, string|null>}  $data
     */
    public function updateOrganization(array $data, User $admin, ?UploadedFile $logo = null, bool $removeLogo = false): void
    {
        $oldPath = $this->logoPath();
        $path = match (true) {
            $logo !== null => $logo->store('settings/logo', self::LOGO_DISK),
            $removeLogo => null,
            default => $oldPath,
        };

        $this->put(self::ORGANIZATION, [
            'name' => $data['name'],
            'email' => $data['email'],
            'phones' => array_values(array_filter($data['phones'])),
            'logoPath' => $path,
        ], $admin, 'Updated organization settings');

        if ($oldPath !== null && $oldPath !== $path) {
            Storage::disk(self::LOGO_DISK)->delete($oldPath);
        }
    }

    /** Link to the site logo: the uploaded one, or the bundled default. */
    public function logoUrl(): string
    {
        $path = $this->logoPath();

        if ($path === null || ! Storage::disk(self::LOGO_DISK)->exists($path)) {
            return self::DEFAULT_LOGO;
        }

        return route('public.site-logo', ['v' => substr(md5($path), 0, 8)], false);
    }

    public function hasCustomLogo(): bool
    {
        return $this->logoUrl() !== self::DEFAULT_LOGO;
    }

    public function logoResponse(): StreamedResponse
    {
        $path = $this->logoPath();

        abort_if($path === null || ! Storage::disk(self::LOGO_DISK)->exists($path), 404);

        return Storage::disk(self::LOGO_DISK)->response($path, null, ['Cache-Control' => 'public, max-age=86400']);
    }

    private function logoPath(): ?string
    {
        return ($this->get(self::ORGANIZATION)['logoPath'] ?? null) ?: null;
    }

    /**
     * SNN's own receiving account.
     *
     * @return array{recipientName: string|null, handle: string|null, bankName: string|null, instructions: string|null, qrPath: string|null}
     */
    public function zelle(): array
    {
        $saved = $this->get(self::ZELLE);
        $value = fn (string $key, string $configKey): ?string => ($saved === null
            ? config("snn.zelle.{$configKey}")
            : ($saved[$key] ?? null)) ?: null;

        return [
            'recipientName' => $value('recipientName', 'recipient_name'),
            'handle' => $value('handle', 'handle'),
            'instructions' => $value('instructions', 'instructions'),
            'bankName' => ($saved['bankName'] ?? null) ?: null,
            'qrPath' => ($saved['qrPath'] ?? null) ?: null,
        ];
    }

    /**
     * A new QR image replaces the saved one; otherwise it is kept unless the
     * admin removes it.
     *
     * @param  array{recipient_name?: string|null, handle?: string|null, bank_name?: string|null, instructions?: string|null, remove_qr?: bool|string|null}  $data
     */
    public function updateZelle(array $data, User $admin, ?UploadedFile $qr = null): void
    {
        $oldPath = $this->zelle()['qrPath'];
        $path = match (true) {
            $qr !== null => $qr->store('settings/zelle', self::ZELLE_DISK),
            (bool) ($data['remove_qr'] ?? false) => null,
            default => $oldPath,
        };

        $this->put(self::ZELLE, [
            'recipientName' => $data['recipient_name'] ?? null,
            'handle' => $data['handle'] ?? null,
            'bankName' => $data['bank_name'] ?? null,
            'instructions' => $data['instructions'] ?? null,
            'qrPath' => $path,
        ], $admin, 'Updated Zelle payment details');

        if ($oldPath !== null && $oldPath !== $path) {
            Storage::disk(self::ZELLE_DISK)->delete($oldPath);
        }
    }

    /** Link to SNN's QR image, or null when none is saved. */
    public function zelleQrUrl(string $routeName): ?string
    {
        $path = $this->zelle()['qrPath'];

        return $path === null ? null : route($routeName, ['v' => substr(md5($path), 0, 8)], false);
    }

    public function zelleQrResponse(): StreamedResponse
    {
        $path = $this->zelle()['qrPath'];

        abort_if($path === null || ! Storage::disk(self::ZELLE_DISK)->exists($path), 404);

        return Storage::disk(self::ZELLE_DISK)->response($path, null, ['Cache-Control' => 'private, no-store']);
    }

    /** The annual membership fee charged on fees issued from now on. */
    public function membershipFeeCents(): int
    {
        return (int) ($this->get(self::MEMBERSHIP_FEE)['amountCents'] ?? JoiningFeeObligation::AMOUNT_CENTS);
    }

    /**
     * Change the annual fee and keep what it was before. Fees already issued
     * keep their amount.
     *
     * @return bool false when the amount is unchanged
     */
    public function updateMembershipFee(int $amountCents, User $admin, ?string $note = null): bool
    {
        return DB::transaction(function () use ($amountCents, $admin, $note): bool {
            Setting::query()->where('key', self::MEMBERSHIP_FEE)->lockForUpdate()->first();
            $old = $this->membershipFeeCents();

            if ($old === $amountCents) {
                return false;
            }

            MembershipFeeChange::create([
                'old_amount_cents' => $old,
                'new_amount_cents' => $amountCents,
                'changed_by' => $admin->id,
                'note' => $note,
            ]);

            $this->put(self::MEMBERSHIP_FEE, ['amountCents' => $amountCents], $admin, 'Changed the annual membership fee');

            return true;
        });
    }

    /**
     * SMTP settings saved from the panel, or null when the server's own
     * (.env) mail configuration is in use.
     *
     * @return array{host: string, port: int, encryption: string, username: string|null, password: string|null, fromAddress: string, fromName: string}|null
     */
    public function smtp(): ?array
    {
        $saved = $this->get(self::SMTP);

        if ($saved === null) {
            return null;
        }

        $saved['password'] = filled($saved['password'] ?? null)
            ? Crypt::decryptString($saved['password'])
            : null;

        return $saved;
    }

    /**
     * What the Email settings form shows. The password never leaves the server.
     *
     * @return array{custom: bool, host: string, port: int, encryption: string, username: string, hasPassword: bool, fromAddress: string, fromName: string}
     */
    public function smtpForForm(): array
    {
        $saved = $this->get(self::SMTP);

        return [
            'custom' => $saved !== null,
            'host' => (string) ($saved['host'] ?? ''),
            'port' => (int) ($saved['port'] ?? 465),
            'encryption' => (string) ($saved['encryption'] ?? 'ssl'),
            'username' => (string) ($saved['username'] ?? ''),
            'hasPassword' => filled($saved['password'] ?? null),
            'fromAddress' => (string) ($saved['fromAddress'] ?? config('mail.from.address')),
            'fromName' => (string) ($saved['fromName'] ?? config('mail.from.name')),
        ];
    }

    /**
     * A blank password keeps the one already saved.
     *
     * @param  array{host: string, port: int|string, encryption: string, username?: string|null, password?: string|null, from_address: string, from_name: string}  $data
     */
    public function updateSmtp(array $data, User $admin): void
    {
        $this->put(self::SMTP, [
            'host' => $data['host'],
            'port' => (int) $data['port'],
            'encryption' => $data['encryption'],
            'username' => $data['username'] ?? null,
            'password' => filled($data['password'] ?? null)
                ? Crypt::encryptString($data['password'])
                : ($this->get(self::SMTP)['password'] ?? null),
            'fromAddress' => $data['from_address'],
            'fromName' => $data['from_name'],
        ], $admin, 'Updated email (SMTP) settings');
    }

    public function clearSmtp(User $admin): void
    {
        Setting::query()->where('key', self::SMTP)->delete();

        $this->log($admin, 'Reverted email settings to the server default');
    }

    /**
     * SMS settings in force: what was saved in the panel, otherwise the
     * server's own (.env / config) values.
     *
     * @return array{custom: bool, driver: string, sid: string, token: string, from: string, messagingServiceSid: string, events: array<string, bool>}
     */
    public function smsEffective(): array
    {
        $saved = $this->get(self::SMS);
        $events = [];

        foreach ((array) config('sms.events') as $event => $enabled) {
            $events[$event] = (bool) ($saved['events'][$event] ?? $enabled);
        }

        return [
            'custom' => $saved !== null,
            'driver' => (string) ($saved['driver'] ?? config('sms.driver')),
            'sid' => (string) ($saved['sid'] ?? config('sms.twilio.sid')),
            'token' => filled($saved['token'] ?? null)
                ? Crypt::decryptString($saved['token'])
                : (string) ($saved === null ? config('sms.twilio.token') : ''),
            'from' => (string) ($saved['from'] ?? config('sms.twilio.from')),
            'messagingServiceSid' => (string) ($saved['messagingServiceSid'] ?? config('sms.twilio.messaging_service_sid')),
            'events' => $events,
        ];
    }

    /**
     * What the SMS settings form shows. The auth token never leaves the server.
     *
     * @return array{custom: bool, driver: string, accountSid: string, hasToken: bool, fromNumber: string, messagingServiceSid: string, events: array<string, bool>}
     */
    public function smsForForm(): array
    {
        $effective = $this->smsEffective();

        return [
            'custom' => $effective['custom'],
            'driver' => $effective['driver'],
            'accountSid' => $effective['sid'],
            'hasToken' => $effective['token'] !== '',
            'fromNumber' => $effective['from'],
            'messagingServiceSid' => $effective['messagingServiceSid'],
            'events' => $effective['events'],
        ];
    }

    /**
     * A blank token keeps the one already saved.
     *
     * @param  array{driver: string, account_sid?: string|null, auth_token?: string|null, from_number?: string|null, messaging_service_sid?: string|null, events?: array<string, bool>}  $data
     */
    public function updateSms(array $data, User $admin): void
    {
        $this->put(self::SMS, [
            'driver' => $data['driver'],
            'sid' => $data['account_sid'] ?? null,
            'token' => filled($data['auth_token'] ?? null)
                ? Crypt::encryptString($data['auth_token'])
                : ($this->get(self::SMS)['token'] ?? null),
            'from' => $data['from_number'] ?? null,
            'messagingServiceSid' => $data['messaging_service_sid'] ?? null,
            'events' => collect((array) config('sms.events'))
                ->map(fn ($default, string $event): bool => (bool) ($data['events'][$event] ?? false))
                ->all(),
        ], $admin, 'Updated SMS settings');
    }

    public function clearSms(User $admin): void
    {
        Setting::query()->where('key', self::SMS)->delete();

        $this->log($admin, 'Reverted SMS settings to the server default');
    }

    /**
     * @return array<string, mixed>|null
     */
    private function get(string $key): ?array
    {
        return Setting::query()->where('key', $key)->first()?->value;
    }

    /**
     * @param  array<string, mixed>  $value
     */
    private function put(string $key, array $value, User $admin, string $action): void
    {
        Setting::query()->updateOrCreate(['key' => $key], ['value' => $value]);

        $this->log($admin, $action);
    }

    private function log(User $admin, string $action): void
    {
        AdminActivity::query()->create([
            'admin_id' => $admin->id,
            'action' => $action,
            'target' => 'Settings',
        ]);
    }
}
