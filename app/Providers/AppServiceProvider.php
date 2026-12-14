<?php

namespace App\Providers;

use App\Enums\RoleEnum;
use App\Notifications\TestEmailNotification;
use App\Support\FallbackSmtpTransport;
use App\Support\MailConfigurator;
use Carbon\CarbonImmutable;
use Illuminate\Notifications\Events\NotificationSending;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;
use Symfony\Component\Mime\Address;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->singleton(MailConfigurator::class);
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureDefaults();
        $this->configureSpatiePermissions();
        $this->configureMail();
    }

    /**
     * Use the SMTP settings saved in the admin panel for every mail notification.
     */
    protected function configureMail(): void
    {
        Mail::extend('smtp-with-fallback', fn (array $config): FallbackSmtpTransport => new FallbackSmtpTransport(
            Mail::createSymfonyTransport(['transport' => 'smtp'] + $config),
            Mail::mailer('server_default')->getSymfonyTransport(),
            new Address($config['fallback_from']['address'], (string) $config['fallback_from']['name']),
        ));

        Event::listen(function (NotificationSending $event): void {
            if ($event->channel === 'mail') {
                // A test email must show what is wrong with the saved settings.
                $this->app->make(MailConfigurator::class)
                    ->apply(allowFallback: ! $event->notification instanceof TestEmailNotification);
            }
        });
    }

    /**
     * Configure default behaviors for production-ready applications.
     */
    protected function configureDefaults(): void
    {
        Date::use(CarbonImmutable::class);

        DB::prohibitDestructiveCommands(
            app()->isProduction(),
        );

        Password::defaults(
            fn (): ?Password => app()->isProduction()
                ? Password::min(12)
                    ->mixedCase()
                    ->letters()
                    ->numbers()
                    ->symbols()
                    ->uncompromised()
                : null,
        );
    }

    /**
     * Configure permissions.
     */
    protected function configureSpatiePermissions(): void
    {
        Gate::before(function ($user, $ability) {
            return $user->hasRole(RoleEnum::SUPER_ADMIN->value) ? true : null;
        });
    }
}
