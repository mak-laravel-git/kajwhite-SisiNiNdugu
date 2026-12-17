<?php

namespace App\Services;

use App\Models\AdminActivity;
use App\Models\JoiningFeeObligation;
use App\Models\MembershipFeeChange;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;

/**
 * Settings an admin can change from the panel. Values are read from the
 * database every time (no caching) so long-running queue workers pick up
 * changes without a restart.
 */
class SettingsService
{
    private const ORGANIZATION = 'organization';

    private const ZELLE = 'zelle';

    private const SMTP = 'smtp';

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
     * @param  array{name: string, email: string, phones: array<int, string|null>}  $data
     */
    public function updateOrganization(array $data, User $admin): void
    {
        $this->put(self::ORGANIZATION, [
            'name' => $data['name'],
            'email' => $data['email'],
            'phones' => array_values(array_filter($data['phones'])),
        ], $admin, 'Updated organization settings');
    }

    /**
     * @return array{recipientName: string|null, handle: string|null, instructions: string|null}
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
        ];
    }

    /**
     * @param  array{recipient_name?: string|null, handle?: string|null, instructions?: string|null}  $data
     */
    public function updateZelle(array $data, User $admin): void
    {
        $this->put(self::ZELLE, [
            'recipientName' => $data['recipient_name'] ?? null,
            'handle' => $data['handle'] ?? null,
            'instructions' => $data['instructions'] ?? null,
        ], $admin, 'Updated Zelle payment details');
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
