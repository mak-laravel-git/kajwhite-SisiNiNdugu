<?php

use App\Enums\RoleEnum;
use App\Models\JoiningFeeSubmission;
use App\Models\MemberProfile;
use App\Models\User;
use App\Services\JoiningFeeService;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);
    Storage::fake(JoiningFeeSubmission::DISK);
});

function proofDownloadAdmin(): User
{
    $admin = User::factory()->create();
    $admin->assignRole(RoleEnum::ADMIN->value);

    return $admin;
}

function profileWithSubmittedProof(): array
{
    $profile = MemberProfile::factory()->create();
    $profile->user->assignRole(RoleEnum::USER->value);
    unpaidJoiningFee($profile);

    app(JoiningFeeService::class)->submit(
        $profile,
        'ZELLE-PROOF-001',
        now()->subDay()->toDateString(),
        UploadedFile::fake()->create('zelle-receipt.pdf', 100, 'application/pdf'),
    );

    $submission = $profile->joiningFeeObligation->fresh()->latestActiveSubmission();

    return [$profile, $submission];
}

test('an admin can download a submitted joining fee proof', function () {
    [$profile, $submission] = profileWithSubmittedProof();

    $response = $this->actingAs(proofDownloadAdmin())
        ->get(route('admin.applications.joining-fee-proof', [$profile, $submission]));

    $response->assertOk();
    expect($response->headers->get('content-disposition'))->toContain('zelle-receipt.pdf');
});

test('download returns 404 when the proof file is missing on disk', function () {
    [$profile, $submission] = profileWithSubmittedProof();

    Storage::disk(JoiningFeeSubmission::DISK)->delete($submission->proof_path);

    $this->actingAs(proofDownloadAdmin())
        ->get(route('admin.applications.joining-fee-proof', [$profile, $submission]))
        ->assertNotFound();
});

test('a proof cannot be downloaded through another application', function () {
    [$profile, $submission] = profileWithSubmittedProof();
    $other = MemberProfile::factory()->create();
    unpaidJoiningFee($other);

    $this->actingAs(proofDownloadAdmin())
        ->get(route('admin.applications.joining-fee-proof', [$other, $submission]))
        ->assertNotFound();
});

test('guests are redirected and members are forbidden from proof download', function () {
    [$profile, $submission] = profileWithSubmittedProof();
    $url = route('admin.applications.joining-fee-proof', [$profile, $submission]);

    $this->get($url)->assertRedirect(route('login'));

    $this->actingAs($profile->user)->get($url)->assertForbidden();
});
