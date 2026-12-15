<?php

namespace App\Services;

use App\Models\AdminActivity;
use App\Models\MemberImportBatch;
use App\Models\MemberImportRow;
use App\Models\MemberProfile;
use App\Models\User;
use App\Notifications\AccountActivationNotification;
use App\Support\MemberImportParser as Parse;
use Illuminate\Http\UploadedFile;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Maatwebsite\Excel\Facades\Excel;
use Throwable;

/**
 * Existing members from a spreadsheet: preview first (nothing is created), then
 * import the ready rows, then send activation links when the admin decides.
 */
class MemberImportService
{
    public const MAX_ROWS = 2000;

    /**
     * Spreadsheet field => header names it may appear under (see Parse::headerKey).
     *
     * @var array<string, list<string>>
     */
    private const COLUMNS = [
        'timestamp' => ['timestamp', 'date', 'dateadded', 'joined', 'joineddate'],
        'membership_number' => ['membership', 'membershipnumber', 'membershipno', 'membernumber', 'memberno', 'memberid'],
        'first_name' => ['firstname', 'first'],
        'last_name' => ['lastname', 'last', 'surname'],
        'full_name' => ['fullname', 'name'],
        'address' => ['addresscitystate', 'addresscityandstate', 'address', 'citystate', 'location', 'city'],
        'phone' => ['phonenumber', 'phone', 'mobile', 'telephone'],
        'email' => ['email', 'emailaddress'],
        'next_of_kin' => ['nextofkin', 'kin'],
        'spouse' => ['spousefullname', 'spouse', 'spousename'],
        'children' => ['childrensname', 'childrenname', 'children', 'child', 'childname'],
        'father' => ['fathersfullname', 'father', 'fathername'],
        'mother' => ['mothersfullname', 'mother', 'mothername'],
        'brothers' => ['brothername', 'brothersname', 'brother', 'brothers'],
        'sisters' => ['sistername', 'sistersname', 'sister', 'sisters'],
        'total' => ['totalcontributiontodate', 'totalcontribution', 'total', 'historicalcontribution'],
    ];

    /**
     * Header of the downloadable template, in the client's own column order.
     *
     * @var list<string>
     */
    public const TEMPLATE_HEADERS = [
        'Timestamp', 'Membership #', 'First Name', 'Last Name', 'Address: City & State', 'Phone Number',
        'Email', 'Next of Kin', 'Spouse Full Name', "Children's Name", "Father's Full Name",
        "Mother's Full Name", 'Brother Name', 'Sister Name', 'Total Contribution to date',
    ];

    public function __construct(private MemberRegistrationService $registration) {}

    /**
     * Read and classify the file. No member is created.
     *
     * @throws ValidationException when the file cannot be used at all
     */
    public function preview(UploadedFile $file, User $admin): MemberImportBatch
    {
        $storedPath = $file->storeAs(
            'member-imports',
            now()->format('Ymd-His').'-'.bin2hex(random_bytes(4)).'.'.strtolower($file->getClientOriginalExtension()),
            'local',
        );

        try {
            $sheet = Excel::toArray(new class {}, $storedPath, 'local')[0] ?? [];
        } catch (Throwable) {
            Storage::disk('local')->delete($storedPath);

            throw ValidationException::withMessages(['file' => 'The file could not be read. Upload a valid .xlsx, .xls or .csv file.']);
        }

        [$columns, $missing] = $this->detectColumns(array_shift($sheet) ?? []);

        $dataRows = array_filter($sheet, fn (array $row): bool => collect($row)->contains(fn ($cell): bool => Parse::text($cell) !== ''));

        if ($missing !== [] || $dataRows === [] || count($dataRows) > self::MAX_ROWS) {
            Storage::disk('local')->delete($storedPath);

            throw ValidationException::withMessages(['file' => match (true) {
                $missing !== [] => 'Missing required column(s): '.implode(', ', $missing).'. Download the template for the expected headers.',
                $dataRows === [] => 'The file has no member rows.',
                default => 'The file has more than '.self::MAX_ROWS.' rows. Split it and upload in parts.',
            }]);
        }

        return DB::transaction(function () use ($file, $storedPath, $admin, $columns, $dataRows): MemberImportBatch {
            $batch = MemberImportBatch::create([
                'file_name' => $file->getClientOriginalName(),
                'stored_path' => $storedPath,
                'uploaded_by' => $admin->id,
                'detected_columns' => $columns,
                'total_rows' => count($dataRows),
            ]);

            $this->classify($batch, $dataRows, $columns);

            return $batch;
        });
    }

    /**
     * Import every ready row, each in its own transaction, so one bad row never
     * blocks the rest and running it twice creates nobody twice.
     *
     * @return int members created by this run
     */
    public function confirm(MemberImportBatch $batch, User $admin): int
    {
        $created = 0;

        $batch->rows()->where('status', MemberImportRow::STATUS_READY)->orderBy('id')->each(function (MemberImportRow $row) use ($batch, $admin, &$created): void {
            $payload = $row->payload ?? [];

            if ($this->alreadyExists($row->membership_number, (string) $row->email)) {
                $row->update(['status' => MemberImportRow::STATUS_DUPLICATE, 'errors' => ['This member already exists.']]);

                return;
            }

            try {
                $user = $this->registration->createImportedMember($payload, $batch, $admin);
            } catch (Throwable $exception) {
                report($exception);
                $row->update(['status' => MemberImportRow::STATUS_INVALID, 'errors' => ['This row could not be imported.']]);

                return;
            }

            $row->update([
                'status' => MemberImportRow::STATUS_IMPORTED,
                'member_profile_id' => $user->memberProfile()->value('id'),
            ]);
            $created++;
        });

        $batch->update(['status' => MemberImportBatch::STATUS_IMPORTED, 'imported_at' => now()]);

        if ($created > 0) {
            AdminActivity::create([
                'admin_id' => $admin->id,
                'action' => "Imported {$created} existing members",
                'target' => $batch->file_name,
            ]);
        }

        return $created;
    }

    /**
     * Email a password-set link to imported members who have not had one yet.
     *
     * @return int emails queued
     */
    public function sendActivation(MemberImportBatch $batch, User $admin): int
    {
        $sent = 0;

        $batch->rows()
            ->where('status', MemberImportRow::STATUS_IMPORTED)
            ->whereNull('activation_sent_at')
            ->with('memberProfile.user')
            ->orderBy('id')
            ->each(function (MemberImportRow $row) use (&$sent): void {
                $user = $row->memberProfile?->user;

                if ($user === null) {
                    return;
                }

                $url = url(route('password.reset', [
                    'token' => Password::broker()->createToken($user),
                    'email' => $user->getEmailForPasswordReset(),
                ], false));

                $user->notify(new AccountActivationNotification($url));
                $row->update(['activation_sent_at' => now()]);
                $sent++;
            });

        if ($sent > 0) {
            AdminActivity::create([
                'admin_id' => $admin->id,
                'action' => "Sent {$sent} account activation emails",
                'target' => $batch->file_name,
            ]);
        }

        return $sent;
    }

    /**
     * @return array{total: int, ready: int, duplicate: int, invalid: int, imported: int, awaitingActivation: int}
     */
    public function counts(MemberImportBatch $batch): array
    {
        $byStatus = $batch->rows()->selectRaw('status, count(*) as total')->groupBy('status')->pluck('total', 'status');

        return [
            'total' => $batch->total_rows,
            'ready' => (int) ($byStatus[MemberImportRow::STATUS_READY] ?? 0),
            'duplicate' => (int) ($byStatus[MemberImportRow::STATUS_DUPLICATE] ?? 0),
            'invalid' => (int) ($byStatus[MemberImportRow::STATUS_INVALID] ?? 0),
            'imported' => (int) ($byStatus[MemberImportRow::STATUS_IMPORTED] ?? 0),
            'awaitingActivation' => $batch->rows()->where('status', MemberImportRow::STATUS_IMPORTED)->whereNull('activation_sent_at')->count(),
        ];
    }

    /**
     * @return LengthAwarePaginator<int, MemberImportRow>
     */
    public function paginateRows(MemberImportBatch $batch, string $status = 'all'): LengthAwarePaginator
    {
        return $batch->rows()
            ->when($status !== 'all', fn ($query) => $query->where('status', $status))
            ->orderBy('row_number')
            ->paginate(25)
            ->withQueryString();
    }

    /**
     * Rows that were not imported, for fixing and uploading again.
     *
     * @return list<array<int, string>>
     */
    public function errorRows(MemberImportBatch $batch): array
    {
        return $batch->rows()
            ->whereIn('status', [MemberImportRow::STATUS_DUPLICATE, MemberImportRow::STATUS_INVALID])
            ->orderBy('row_number')
            ->get()
            ->map(fn (MemberImportRow $row): array => [
                (string) $row->row_number,
                (string) ($row->membership_number ?? ''),
                (string) ($row->name ?? ''),
                (string) ($row->email ?? ''),
                $row->status,
                implode('; ', $row->errors ?? []),
            ])
            ->all();
    }

    /**
     * @param  list<mixed>  $header
     * @return array{0: array<string, int>, 1: list<string>} field => column index, and missing required fields
     */
    private function detectColumns(array $header): array
    {
        $columns = [];

        foreach ($header as $index => $cell) {
            $key = Parse::headerKey($cell);

            foreach (self::COLUMNS as $field => $names) {
                if (! isset($columns[$field]) && in_array($key, $names, true)) {
                    $columns[$field] = $index;
                }
            }
        }

        $missing = [];

        foreach (['membership_number' => 'Membership #', 'email' => 'Email'] as $field => $label) {
            if (! isset($columns[$field])) {
                $missing[] = $label;
            }
        }

        if (! isset($columns['full_name']) && ! isset($columns['first_name'])) {
            $missing[] = 'First Name';
        }

        return [$columns, $missing];
    }

    /**
     * @param  array<int, array<int, mixed>>  $dataRows  keyed by sheet position
     * @param  array<string, int>  $columns
     */
    private function classify(MemberImportBatch $batch, array $dataRows, array $columns): void
    {
        $normalised = [];

        foreach ($dataRows as $position => $cells) {
            $normalised[$position + 2] = $this->normalise($cells, $columns);
        }

        $numbers = array_filter(array_column($normalised, 'membership_number'));
        $emails = array_filter(array_map('strtolower', array_column($normalised, 'email')));
        $takenNumbers = MemberProfile::query()->whereIn('membership_number', $numbers)->pluck('membership_number')->all();
        $takenEmails = User::query()->whereIn(DB::raw('LOWER(email)'), $emails)->pluck('email')->map(strtolower(...))->all();
        $seenNumbers = [];
        $seenEmails = [];

        foreach ($normalised as $rowNumber => $data) {
            $errors = $data['errors'];
            $status = MemberImportRow::STATUS_READY;
            $email = strtolower((string) $data['email']);
            $number = $data['membership_number'];

            if ($errors !== []) {
                $status = MemberImportRow::STATUS_INVALID;
            } else {
                if (in_array($number, $takenNumbers, true)) {
                    $errors[] = "Membership #{$number} already exists.";
                } elseif (isset($seenNumbers[$number])) {
                    $errors[] = "Membership #{$number} appears earlier in this file (row {$seenNumbers[$number]}).";
                }

                if (in_array($email, $takenEmails, true)) {
                    $errors[] = 'This email already has an account.';
                } elseif (isset($seenEmails[$email])) {
                    $errors[] = "This email appears earlier in this file (row {$seenEmails[$email]}).";
                }

                $status = $errors === [] ? MemberImportRow::STATUS_READY : MemberImportRow::STATUS_DUPLICATE;
            }

            if ($status === MemberImportRow::STATUS_READY) {
                $seenNumbers[$number] = $rowNumber;
                $seenEmails[$email] = $rowNumber;
            }

            $batch->rows()->create([
                'row_number' => $rowNumber,
                'status' => $status,
                'membership_number' => $number,
                'name' => $data['payload']['name'] ?? null,
                'email' => $data['email'] !== '' ? $data['email'] : null,
                'errors' => $errors === [] ? null : $errors,
                'payload' => $data['payload'],
            ]);
        }
    }

    /**
     * @param  array<int, mixed>  $cells
     * @param  array<string, int>  $columns
     * @return array{membership_number: ?int, email: string, errors: list<string>, payload: array<string, mixed>}
     */
    private function normalise(array $cells, array $columns): array
    {
        $cell = fn (string $field): mixed => isset($columns[$field]) ? ($cells[$columns[$field]] ?? null) : null;
        $errors = [];
        $notes = [];

        $name = trim(implode(' ', array_filter([
            Parse::present($cell('first_name')),
            Parse::present($cell('last_name')),
            isset($columns['first_name']) ? null : Parse::present($cell('full_name')),
        ])));
        $email = strtolower(Parse::text($cell('email')));
        $number = Parse::membershipNumber($cell('membership_number'));

        if ($name === '') {
            $errors[] = 'Name is missing.';
        }

        if ($email === '') {
            $errors[] = 'Email is missing.';
        } elseif (filter_var($email, FILTER_VALIDATE_EMAIL) === false || strlen($email) > 255) {
            $errors[] = 'Email is not valid.';
        }

        if ($number === null) {
            $errors[] = Parse::text($cell('membership_number')) === ''
                ? 'Membership number is missing.'
                : 'Membership number must be a whole number.';
        }

        $address = Parse::address($cell('address'));

        if ($address['city'] !== null && $address['state'] === null) {
            $notes[] = 'Address kept as city; no Washington DC, Maryland or Virginia state found.';
        }

        $joinedAt = Parse::date($cell('timestamp'));

        if ($joinedAt === null) {
            $joinedAt = now()->startOfDay()->toImmutable();
            $notes[] = 'No usable date; the import date is used as the joining date.';
        }

        $total = Parse::cents($cell('total'));

        if ($total === null && Parse::present($cell('total')) !== null) {
            $notes[] = 'Total contribution could not be read and was left empty.';
        }

        $kinName = Parse::names($cell('next_of_kin'))[0] ?? null;
        $spouse = Parse::names($cell('spouse'))[0] ?? null;
        $father = Parse::names($cell('father'))[0] ?? null;
        $mother = Parse::names($cell('mother'))[0] ?? null;

        return [
            'membership_number' => $number,
            'email' => $email,
            'errors' => $errors,
            'payload' => [
                'name' => $name,
                'email' => $email,
                'membership_number' => $number,
                'joined_at' => $joinedAt->toDateString(),
                'phone' => Parse::present($cell('phone')),
                'city' => $address['city'],
                'state' => $address['state'],
                'next_of_kin' => $kinName !== null ? ['name' => $kinName] : [],
                'spouse' => $spouse,
                'father' => $father,
                'mother' => $mother,
                'children' => Parse::names($cell('children')),
                'brothers' => Parse::names($cell('brothers')),
                'sisters' => Parse::names($cell('sisters')),
                'historical_contribution_cents' => $total,
                'notes' => $notes,
            ],
        ];
    }

    private function alreadyExists(?int $number, string $email): bool
    {
        return ($number !== null && MemberProfile::query()->where('membership_number', $number)->exists())
            || User::query()->whereRaw('LOWER(email) = ?', [strtolower($email)])->exists();
    }
}
