<?php

namespace App\Services;

use App\Enums\EligibilityStatusEnum;
use App\Enums\MembershipStatusEnum;
use App\Models\MemberProfile;
use App\Models\User;
use App\Notifications\MemberEmailChangeCodeNotification;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class MemberProfileService
{
    private const OTP_TTL_SECONDS = 900;

    private const OTP_MAX_ATTEMPTS = 5;

    private const RESEND_COOLDOWN_SECONDS = 60;

    /**
     * Shape consumed by the member profile page. Always reflects the
     * authenticated user, even when a MemberProfile row has not been created yet
     * (e.g. a seeded demo account).
     *
     * @return array{
     *     name: string,
     *     email: string,
     *     phone: string,
     *     country: string,
     *     state: string,
     *     city: string,
     *     avatar: string|null,
     *     pendingEmail: string|null
     * }
     */
    public function forUser(User $user): array
    {
        $profile = $user->memberProfile;

        return [
            'name' => $user->name,
            'email' => $user->email,
            'phone' => $profile->phone ?? '',
            'country' => $profile->country ?? 'USA',
            'state' => $profile->state ?? '',
            'city' => $profile->city ?? '',
            'avatar' => $user->avatar,
            'pendingEmail' => $user->pending_email,
        ];
    }

    /**
     * Persist personal/contact fields and optionally start an email-change OTP flow.
     * Creates a pending MemberProfile when the account does not have one yet.
     *
     * @param  array{
     *     name: string,
     *     email: string,
     *     phone: string,
     *     country: string,
     *     state: string,
     *     city: string,
     *     remove_avatar?: bool
     * }  $data
     * @return array{emailChangeStarted: bool}
     */
    public function update(User $user, array $data, ?UploadedFile $avatar = null): array
    {
        $emailChanged = strcasecmp($data['email'], $user->email) !== 0;

        DB::transaction(function () use ($user, $data, $avatar): void {
            $user->name = $data['name'];

            if ($avatar !== null) {
                $this->deleteAvatar($user);
                $user->avatar = $avatar->store('avatars', 'public');
            } elseif (! empty($data['remove_avatar'])) {
                $this->deleteAvatar($user);
                $user->avatar = null;
            }

            $user->save();

            $profile = $user->memberProfile;

            if ($profile === null) {
                MemberProfile::create([
                    'user_id' => $user->id,
                    'phone' => $data['phone'],
                    'country' => $data['country'],
                    'state' => $data['state'],
                    'city' => $data['city'],
                    'membership_status' => MembershipStatusEnum::PENDING_APPROVAL,
                    'eligibility_status' => EligibilityStatusEnum::NONE,
                    'applied_at' => now(),
                    'accepted_privacy_at' => now(),
                    'accepted_terms_at' => now(),
                ]);

                return;
            }

            $profile->update([
                'phone' => $data['phone'],
                'country' => $data['country'],
                'state' => $data['state'],
                'city' => $data['city'],
            ]);
        });

        if ($emailChanged) {
            $this->startEmailChange($user->fresh(), $data['email']);

            return ['emailChangeStarted' => true];
        }

        return ['emailChangeStarted' => false];
    }

    /**
     * Update only the account avatar. Membership profile fields stay locked.
     */
    public function updateAvatar(User $user, ?UploadedFile $avatar = null, bool $remove = false): void
    {
        if ($avatar !== null) {
            $this->deleteAvatar($user);
            $user->avatar = $avatar->store('avatars', 'public');
            $user->save();

            return;
        }

        if ($remove) {
            $this->deleteAvatar($user);
            $user->avatar = null;
            $user->save();
        }
    }

    /**
     * Apply admin-approved profile field updates without the email OTP flow.
     *
     * @param  array{
     *     name?: string,
     *     email?: string,
     *     phone?: string,
     *     country?: string,
     *     state?: string,
     *     city?: string
     * }  $fields
     */
    public function applyAdminUpdate(User $user, array $fields): void
    {
        $profile = $user->memberProfile ?? abort(404);

        DB::transaction(function () use ($user, $profile, $fields): void {
            if (array_key_exists('name', $fields)) {
                $user->name = trim((string) $fields['name']);
            }

            if (array_key_exists('email', $fields)) {
                $email = trim((string) $fields['email']);

                if (strcasecmp($email, $user->email) !== 0) {
                    $user->email = $email;
                    $user->pending_email = null;
                    $user->email_verified_at = now();
                    Cache::forget($this->cacheKey($user));
                    Cache::forget($this->resendKey($user));
                }
            }

            $user->save();

            $profileUpdates = [];

            foreach (['phone', 'country', 'state', 'city'] as $field) {
                if (array_key_exists($field, $fields)) {
                    $profileUpdates[$field] = trim((string) $fields[$field]);
                }
            }

            if ($profileUpdates !== []) {
                $profile->update($profileUpdates);
            }
        });
    }

    public function verifyEmailChange(User $user, string $code): void
    {
        if (! $user->pending_email) {
            throw ValidationException::withMessages([
                'code' => __('No email change is pending.'),
            ]);
        }

        $payload = Cache::get($this->cacheKey($user));

        if (! is_array($payload) || ! isset($payload['hash'], $payload['attempts'])) {
            throw ValidationException::withMessages([
                'code' => __('Your verification code has expired. Please request a new one.'),
            ]);
        }

        if ((int) $payload['attempts'] >= self::OTP_MAX_ATTEMPTS) {
            Cache::forget($this->cacheKey($user));

            throw ValidationException::withMessages([
                'code' => __('Too many incorrect attempts. Please request a new code.'),
            ]);
        }

        if (! hash_equals($payload['hash'], hash('sha256', $code))) {
            $payload['attempts'] = (int) $payload['attempts'] + 1;
            Cache::put($this->cacheKey($user), $payload, self::OTP_TTL_SECONDS);

            throw ValidationException::withMessages([
                'code' => __('The verification code is incorrect.'),
            ]);
        }

        $user->forceFill([
            'email' => $user->pending_email,
            'pending_email' => null,
            'email_verified_at' => now(),
        ])->save();

        Cache::forget($this->cacheKey($user));
        Cache::forget($this->resendKey($user));
    }

    public function resendEmailChangeCode(User $user): void
    {
        if (! $user->pending_email) {
            throw ValidationException::withMessages([
                'email' => __('No email change is pending.'),
            ]);
        }

        if (Cache::has($this->resendKey($user))) {
            throw ValidationException::withMessages([
                'email' => __('Please wait before requesting another code.'),
            ]);
        }

        $this->dispatchOtp($user, $user->pending_email);
    }

    public function cancelEmailChange(User $user): void
    {
        $user->forceFill(['pending_email' => null])->save();
        Cache::forget($this->cacheKey($user));
        Cache::forget($this->resendKey($user));
    }

    private function startEmailChange(User $user, string $newEmail): void
    {
        $user->forceFill(['pending_email' => $newEmail])->save();
        $this->dispatchOtp($user, $newEmail);
    }

    private function dispatchOtp(User $user, string $email): void
    {
        $code = (string) random_int(100000, 999999);

        Cache::put($this->cacheKey($user), [
            'hash' => hash('sha256', $code),
            'attempts' => 0,
        ], self::OTP_TTL_SECONDS);

        Cache::put($this->resendKey($user), true, self::RESEND_COOLDOWN_SECONDS);

        Notification::route('mail', $email)
            ->notify(new MemberEmailChangeCodeNotification($code));
    }

    private function deleteAvatar(User $user): void
    {
        if ($user->avatar) {
            Storage::disk('public')->delete($user->avatar);
        }
    }

    private function cacheKey(User $user): string
    {
        return "member-email-change:{$user->id}";
    }

    private function resendKey(User $user): string
    {
        return "member-email-change-resend:{$user->id}";
    }
}
