<?php

use App\Enums\EligibilityStatusEnum;
use App\Enums\JoiningFeeStatusEnum;
use App\Enums\MembershipStatusEnum;
use App\Enums\RoleEnum;
use App\Models\AdminActivity;
use App\Models\MemberImportBatch;
use App\Models\MemberImportRow;
use App\Models\MemberProfile;
use App\Models\User;
use App\Notifications\AccountActivationNotification;
use App\Notifications\MemberAccountCreatedNotification;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Maatwebsite\Excel\Concerns\FromArray;
use Maatwebsite\Excel\Facades\Excel;

const IMPORT_HEADER = "Timestamp,Membership #,First Name,Last Name,Address: City & State,Phone Number,Email,Next of Kin,Spouse Full Name,Children's Name,Father's Full Name,Mother's Full Name,Brother Name,Sister Name,Total Contribution to date\n";

beforeEach(function () {
    $this->seed([PermissionSeeder::class, RoleSeeder::class]);
    Storage::fake('local');
    Notification::fake();

    $this->admin = User::factory()->create();
    $this->admin->assignRole(RoleEnum::ADMIN->value);
});

function importFile(string $rows, string $name = 'members.csv'): UploadedFile
{
    return UploadedFile::fake()->createWithContent($name, IMPORT_HEADER.$rows);
}

function previewImport(string $rows): MemberImportBatch
{
    test()->actingAs(test()->admin)->post(route('admin.members.import.store'), ['file' => importFile($rows)])->assertRedirect();

    return MemberImportBatch::query()->latest('id')->firstOrFail();
}

const IMPORT_ROWS = <<<'CSV'
12/01/2025 10:00:00,1,Asha,Mwita,"Silver Spring, MD",2025550101,asha@example.test,Joseph Mwita,Joseph Mwita,"Neema, Baraka",Peter Mwita,N/A,,Tatu Mwita,"$1,250.50"
12/02/2025 11:00:00,2,Baraka,Komba,Washington DC,2025550102,baraka@example.test,,,,,,,,0
12/03/2025 11:00:00,3,Neema,Sumari,Arlington VA 22201,,,,,,,,,,
12/04/2025 11:00:00,abc,Tatu,Hassan,"Alexandria, Virginia",2025550104,tatu@example.test,,,,,,,,
12/05/2025 11:00:00,1,Dup,Number,"Rockville, MD",2025550105,dup.number@example.test,,,,,,,,
12/06/2025 11:00:00,6,Dup,Email,"Rockville, MD",2025550106,ASHA@example.test,,,,,,,,
CSV;

test('the preview classifies every row and creates nobody', function () {
    $batch = previewImport(IMPORT_ROWS);

    expect(MemberProfile::count())->toBe(0)
        ->and($batch->total_rows)->toBe(6)
        ->and($batch->rows()->orderBy('row_number')->pluck('status', 'row_number')->all())->toBe([
            2 => 'ready', 3 => 'ready', 4 => 'invalid', 5 => 'invalid', 6 => 'duplicate', 7 => 'duplicate',
        ])
        ->and($batch->rows()->where('row_number', 4)->value('errors'))->toBe(['Email is missing.'])
        ->and($batch->rows()->where('row_number', 5)->value('errors'))->toBe(['Membership number must be a whole number.']);

    $this->get(route('admin.members.import.show', $batch))
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/members/import-show')
            ->where('counts.ready', 2)
            ->where('counts.duplicate', 2)
            ->where('counts.invalid', 2)
            ->has('items', 6));

    $this->get(route('admin.members.import.show', [$batch, 'status' => 'duplicate']))
        ->assertInertia(fn (Assert $page) => $page->has('items', 2));
});

test('confirming imports the ready rows as existing members and sends no email', function () {
    $batch = previewImport(IMPORT_ROWS);

    $this->post(route('admin.members.import.confirm', $batch))->assertRedirect();

    expect(MemberProfile::count())->toBe(2);

    $asha = MemberProfile::query()->where('membership_number', 1)->with(['user', 'nextOfKin', 'familyMembers', 'joiningFeeObligation'])->firstOrFail();

    expect($asha->user->name)->toBe('Asha Mwita')
        ->and($asha->user->email)->toBe('asha@example.test')
        ->and($asha->membership_status)->toBe(MembershipStatusEnum::APPROVED)
        ->and($asha->eligibility_status)->toBe(EligibilityStatusEnum::ELIGIBLE)
        ->and($asha->approved_at->toDateString())->toBe('2025-12-01')
        ->and($asha->city)->toBe('Silver Spring')
        ->and($asha->state)->toBe('Maryland')
        ->and($asha->historical_contribution_cents)->toBe(125050)
        ->and($asha->import_batch_id)->toBe($batch->id)
        ->and($asha->joiningFeeObligation->status)->toBe(JoiningFeeStatusEnum::EXEMPT)
        ->and($asha->nextOfKin->name)->toBe('Joseph Mwita')
        ->and($asha->nextOfKin->relationship)->toBeNull()
        ->and($asha->familyMembers->pluck('name')->sort()->values()->all())->toBe(['Baraka', 'Joseph Mwita', 'Neema', 'Peter Mwita', 'Tatu Mwita'])
        ->and($asha->user->hasRole(RoleEnum::USER->value))->toBeTrue();

    $baraka = MemberProfile::query()->where('membership_number', 2)->firstOrFail();
    expect($baraka->state)->toBe('District of Columbia')
        ->and($baraka->city)->toBe('Washington')
        ->and($baraka->historical_contribution_cents)->toBe(0)
        ->and($baraka->nextOfKin)->toBeNull();

    expect($batch->refresh()->status)->toBe(MemberImportBatch::STATUS_IMPORTED)
        ->and(AdminActivity::query()->where('action', 'Imported 2 existing members')->count())->toBe(1);

    Notification::assertNothingSent();
});

test('importing again never creates a member twice', function () {
    $batch = previewImport(IMPORT_ROWS);

    $this->post(route('admin.members.import.confirm', $batch));
    $this->post(route('admin.members.import.confirm', $batch));

    expect(MemberProfile::count())->toBe(2)
        ->and(User::query()->where('email', 'asha@example.test')->count())->toBe(1);

    $again = previewImport(IMPORT_ROWS);

    expect($again->rows()->where('status', 'ready')->count())->toBe(0)
        ->and($again->rows()->where('status', 'duplicate')->count())->toBe(4);
});

test('activation emails go out only when asked, and only once per member', function () {
    $batch = previewImport(IMPORT_ROWS);
    $this->post(route('admin.members.import.confirm', $batch));

    $this->post(route('admin.members.import.activation', $batch))->assertRedirect();

    Notification::assertSentTo(User::query()->where('email', 'asha@example.test')->first(), AccountActivationNotification::class);
    Notification::assertSentTimes(AccountActivationNotification::class, 2);
    Notification::assertNotSentTo(User::query()->first(), MemberAccountCreatedNotification::class);

    $this->post(route('admin.members.import.activation', $batch));

    Notification::assertSentTimes(AccountActivationNotification::class, 2);
    expect(MemberImportRow::query()->whereNull('activation_sent_at')->where('status', 'imported')->count())->toBe(0);
});

test('a file without the required columns is rejected', function () {
    $file = UploadedFile::fake()->createWithContent('bad.csv', "Name,Phone\nAsha,123\n");

    $this->actingAs($this->admin)
        ->post(route('admin.members.import.store'), ['file' => $file])
        ->assertSessionHasErrors('file');

    expect(MemberImportBatch::count())->toBe(0)
        ->and(Storage::disk('local')->allFiles('member-imports'))->toBeEmpty();
});

test('only spreadsheet files up to 2 MB are accepted', function () {
    $this->actingAs($this->admin)
        ->post(route('admin.members.import.store'), ['file' => UploadedFile::fake()->create('members.pdf', 10, 'application/pdf')])
        ->assertSessionHasErrors('file');

    $this->post(route('admin.members.import.store'), ['file' => UploadedFile::fake()->create('members.csv', 3000, 'text/csv')])
        ->assertSessionHasErrors('file');
});

test('an excel workbook is read like a csv', function () {
    $path = Storage::disk('local')->path('source.xlsx');
    @mkdir(dirname($path), recursive: true);
    Excel::store(new class implements FromArray
    {
        public function array(): array
        {
            return [
                ['Timestamp', 'Membership #', 'First Name', 'Last Name', 'Address: City & State', 'Phone Number', 'Email'],
                ['2025-12-01', 7, 'Ruth', 'Mushi', 'Bethesda, MD', 2025550107, 'ruth@example.test'],
            ];
        }
    }, 'source.xlsx', 'local');

    $file = new UploadedFile($path, 'source.xlsx', null, null, true);

    $this->actingAs($this->admin)->post(route('admin.members.import.store'), ['file' => $file])->assertRedirect();

    $row = MemberImportBatch::query()->firstOrFail()->rows()->firstOrFail();

    expect($row->status)->toBe('ready')
        ->and($row->membership_number)->toBe(7)
        ->and($row->payload['state'])->toBe('Maryland')
        ->and($row->payload['phone'])->toBe('2025550107');
});

test('the errors download lists only rows that were not imported', function () {
    $batch = previewImport(IMPORT_ROWS);

    $csv = $this->get(route('admin.members.import.errors', $batch))->streamedContent();

    expect($csv)->toContain('Email is missing.')
        ->toContain('appears earlier')
        ->not->toContain('Asha Mwita');

    $template = $this->get(route('admin.members.import.template'));

    $template->assertOk();
    expect(str_getcsv(trim($template->streamedContent())))->toBe(str_getcsv(trim(IMPORT_HEADER)));
});

test('members and guests cannot reach the import', function () {
    $batch = MemberImportBatch::factory()->create();
    $member = User::factory()->create();
    $member->assignRole(RoleEnum::USER->value);

    $this->get(route('admin.members.import'))->assertRedirect(route('login'));

    $this->actingAs($member)->get(route('admin.members.import'))->assertForbidden();
    $this->post(route('admin.members.import.confirm', $batch))->assertForbidden();
    $this->actingAs($this->admin)->get('/admin/data-import')->assertNotFound();
});
