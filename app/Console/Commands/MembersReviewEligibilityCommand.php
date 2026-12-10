<?php

namespace App\Console\Commands;

use App\Services\MembershipEligibilityService;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;

#[Signature('members:review-eligibility {--dry-run : List due members without changing data}')]
#[Description('Review probationary members whose probation has ended; auto-mark only when contributions are tracked as complete')]
class MembersReviewEligibilityCommand extends Command
{
    public function handle(MembershipEligibilityService $eligibility): int
    {
        $due = $eligibility->probationEndedForReview();
        $dryRun = (bool) $this->option('dry-run');

        if ($due === []) {
            $this->info('No probationary members with an ended probation period.');

            return self::SUCCESS;
        }

        $rows = [];
        $autoEligible = 0;

        foreach ($due as $profile) {
            $contributions = $eligibility->requiredContributionsComplete($profile);
            $canAuto = $contributions === true;

            if ($canAuto) {
                $autoEligible++;
            }

            $rows[] = [
                $profile->id,
                $profile->user->name,
                $profile->membership_number ?? '—',
                $profile->probation_end_date?->toDateString() ?? '—',
                match ($contributions) {
                    true => 'auto-eligible',
                    false => 'contributions incomplete',
                    null => 'manual confirmation required',
                },
            ];
        }

        $this->table(
            ['ID', 'Name', 'Membership #', 'Probation ended', 'Eligibility'],
            $rows,
        );

        $this->info(sprintf(
            '%d probation-ended member(s); %d would be auto-eligible.',
            count($due),
            $autoEligible,
        ));

        if ($dryRun) {
            $this->comment('Dry run: no membership statuses were changed.');

            return self::SUCCESS;
        }

        // While requiredContributionsComplete() returns null, never auto-mark.
        if ($autoEligible === 0) {
            $this->comment('No members were marked eligible (contribution check did not return true).');

            return self::SUCCESS;
        }

        $marked = 0;

        foreach ($due as $profile) {
            if ($eligibility->requiredContributionsComplete($profile) !== true) {
                continue;
            }

            if ($eligibility->markEligible($profile, null, true)) {
                $marked++;
            }
        }

        $this->info("Marked {$marked} member(s) eligible.");

        return self::SUCCESS;
    }
}
