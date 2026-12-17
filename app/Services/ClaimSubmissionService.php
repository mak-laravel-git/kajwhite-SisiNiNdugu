<?php

namespace App\Services;

use App\Enums\ClaimDocumentSourceEnum;
use App\Enums\ClaimDocumentTypeEnum;
use App\Enums\ClaimRelationshipEnum;
use App\Enums\ClaimStatusEnum;
use App\Enums\EligibilityStatusEnum;
use App\Enums\MembershipStatusEnum;
use App\Models\AdminActivity;
use App\Models\Claim;
use App\Models\ClaimDocument;
use App\Models\ClaimEvent;
use App\Models\MemberProfile;
use App\Models\User;
use App\Notifications\AdminAlertNotification;
use App\Notifications\ClaimStatusNotification;
use App\Support\AdminNotifier;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Throwable;

class ClaimSubmissionService
{
    public function __construct(private ClaimPaymentDetailService $paymentDetails = new ClaimPaymentDetailService) {}

    /**
     * Why this member cannot file a claim, or null when they can. Bereavement
     * support starts once the probationary period is over (status "eligible").
     */
    public function blockedReason(?MemberProfile $profile): ?string
    {
        return match (true) {
            $profile === null => 'Complete your membership registration before filing a claim.',
            $profile->membership_status === MembershipStatusEnum::APPROVED
                && $profile->eligibility_status === EligibilityStatusEnum::ELIGIBLE => $profile->campaignObligations()->pastDue()->exists()
                    ? 'Clear your overdue contribution before filing a claim.'
                    : null,
            $profile->eligibility_status === EligibilityStatusEnum::PROBATIONARY => 'Bereavement support opens once your probationary period ends and your membership becomes eligible.',
            $profile->membership_status === MembershipStatusEnum::SUSPENDED => 'Clear your outstanding contribution to restore eligibility before filing a claim.',
            default => 'Only eligible members can file a bereavement claim.',
        };
    }

    /**
     * File a claim as the member themselves.
     *
     * @param  array{deceasedName: string, relationship: string, dateOfDeath: string, description: string, nextOfKinName: string, nextOfKinContact: string}  $data
     * @param  array<string, UploadedFile|null>  $documents  keyed by ClaimDocumentTypeEnum value
     *
     * @throws ValidationException
     */
    public function submitForMember(MemberProfile $profile, User $member, array $data, array $documents): Claim
    {
        $reason = $this->blockedReason($profile);

        if ($reason !== null) {
            throw ValidationException::withMessages(['claim' => $reason]);
        }

        $claim = $this->create($profile, $member, $data, $documents, 'Claim submitted');

        $member->notify(ClaimStatusNotification::for($claim, ClaimStatusNotification::SUBMITTED));
        $this->alertAdmins(AdminAlertNotification::CLAIM_SUBMITTED, $claim, $member);

        return $claim;
    }

    /**
     * File a claim on a member's behalf (no eligibility gate; the admin
     * verifies the circumstances during review).
     *
     * @param  array{deceasedName: string, relationship: string, dateOfDeath: string, description: string, nextOfKinName: string, nextOfKinContact: string}  $data
     * @param  array<string, UploadedFile|null>  $documents  keyed by ClaimDocumentTypeEnum value
     *
     * @throws ValidationException
     */
    public function submitForAdmin(MemberProfile $profile, User $admin, array $data, array $documents): Claim
    {
        $claim = $this->create($profile, $admin, $data, $documents, 'Claim created by SNN admin');

        AdminActivity::create([
            'admin_id' => $admin->id,
            'action' => 'Created bereavement claim',
            'target' => "{$claim->reference} ({$profile->user->name})",
        ]);

        $profile->user->notify(ClaimStatusNotification::for($claim, ClaimStatusNotification::SUBMITTED));

        return $claim;
    }

    /**
     * Answer an information request: attach the note and any extra evidence
     * and send the claim back to review. Returns false when the claim is not
     * waiting for information.
     *
     * @param  array<string, UploadedFile|null>  $documents
     */
    public function addInformation(Claim $claim, User $member, string $note, array $documents): bool
    {
        $stored = [];

        try {
            $added = DB::transaction(function () use ($claim, $member, $note, $documents, &$stored): bool {
                $locked = Claim::query()->whereKey($claim->getKey())->lockForUpdate()->firstOrFail();

                if (! $locked->status->acceptsInformation()) {
                    return false;
                }

                $locked->update(['status' => ClaimStatusEnum::UNDER_REVIEW]);
                $replyEvent = $locked->events()->create([
                    'actor_id' => $member->id,
                    'event' => ClaimEvent::EVENT_ADDITIONAL_INFORMATION,
                    'note' => $note,
                ]);
                $this->storeKeyedDocuments(
                    $locked,
                    $member,
                    $documents,
                    $stored,
                    ClaimDocumentSourceEnum::InformationReply,
                    $replyEvent->id,
                );

                return true;
            });
        } catch (Throwable $e) {
            Storage::disk(ClaimDocument::DISK)->delete($stored);

            throw $e;
        }

        if ($added) {
            $this->alertAdmins(AdminAlertNotification::CLAIM_INFORMATION, $claim, $member);
        }

        return $added;
    }

    /**
     * @param  array<string, mixed>  $data
     * @param  array<string, UploadedFile|null>  $documents
     */
    private function create(MemberProfile $profile, User $actor, array $data, array $documents, string $event): Claim
    {
        $stored = [];

        try {
            return DB::transaction(function () use ($profile, $actor, $data, $documents, $event, &$stored): Claim {
                MemberProfile::query()->whereKey($profile->getKey())->lockForUpdate()->firstOrFail();

                $this->assertNotDuplicate($profile, $data['deceasedName'], $data['dateOfDeath']);

                $claim = $profile->claims()->create([
                    'created_by' => $actor->id,
                    'deceased_name' => $data['deceasedName'],
                    'relationship' => ClaimRelationshipEnum::from($data['relationship']),
                    'date_of_death' => $data['dateOfDeath'],
                    'description' => $data['description'],
                    'next_of_kin_name' => $data['nextOfKinName'],
                    'next_of_kin_phone' => $data['nextOfKinContact'],
                    'status' => ClaimStatusEnum::SUBMITTED,
                    'submitted_at' => now(),
                ]);

                $claim->update(['reference' => Claim::referenceFor($claim->id)]);
                $this->storeKeyedDocuments(
                    $claim,
                    $actor,
                    $documents,
                    $stored,
                    ClaimDocumentSourceEnum::Initial,
                );
                $claim->events()->create(['actor_id' => $actor->id, 'event' => $event]);

                // Last step: nothing after it can roll back and orphan the QR file.
                if (filled($data['zelleContact'] ?? null)) {
                    $this->paymentDetails->save($claim, $data, $data['zelleQr'] ?? null);
                }

                return $claim;
            });
        } catch (Throwable $e) {
            Storage::disk(ClaimDocument::DISK)->delete($stored);

            throw $e;
        }
    }

    private function alertAdmins(string $event, Claim $claim, User $member): void
    {
        AdminNotifier::send(new AdminAlertNotification($event, $member->name, route('admin.claims.show', $claim, false)));
    }

    /**
     * One live claim per member, deceased person and date of death.
     *
     * @throws ValidationException
     */
    private function assertNotDuplicate(MemberProfile $profile, string $deceasedName, string $dateOfDeath): void
    {
        $exists = $profile->claims()
            ->where('status', '!=', ClaimStatusEnum::REJECTED->value)
            ->whereDate('date_of_death', $dateOfDeath)
            ->whereRaw('lower(deceased_name) = ?', [mb_strtolower(trim($deceasedName))])
            ->exists();

        if ($exists) {
            throw ValidationException::withMessages([
                'deceasedName' => 'A claim for this person and date of death already exists.',
            ]);
        }
    }

    /**
     * @param  array<string, UploadedFile|null>  $documents
     * @param  list<string>  $stored
     */
    private function storeKeyedDocuments(
        Claim $claim,
        User $actor,
        array $documents,
        array &$stored,
        ClaimDocumentSourceEnum $source,
        ?int $claimEventId = null,
    ): void {
        foreach ($documents as $type => $file) {
            if (! $file instanceof UploadedFile) {
                continue;
            }

            $enum = ClaimDocumentTypeEnum::tryFrom((string) $type);

            if ($enum === null) {
                continue;
            }

            $this->persistDocument($claim, $actor, $file, $enum, $source, $claimEventId, $stored);
        }
    }

    /**
     * @param  list<string>  $stored
     */
    private function persistDocument(
        Claim $claim,
        User $actor,
        UploadedFile $file,
        ClaimDocumentTypeEnum $type,
        ClaimDocumentSourceEnum $source,
        ?int $claimEventId,
        array &$stored,
    ): void {
        $path = $file->store("claims/{$claim->id}", ClaimDocument::DISK);
        $stored[] = $path;

        $claim->documents()->create([
            'type' => $type,
            'source' => $source,
            'claim_event_id' => $claimEventId,
            'original_name' => $file->getClientOriginalName(),
            'path' => $path,
            'mime_type' => (string) $file->getMimeType(),
            'size' => $file->getSize(),
            'uploaded_by' => $actor->id,
        ]);
    }
}
