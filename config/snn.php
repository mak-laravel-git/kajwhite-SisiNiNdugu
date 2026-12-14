<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Membership timing (master context defaults: 90 / 90)
    |--------------------------------------------------------------------------
    */

    'probation_days' => (int) env('SNN_PROBATION_DAYS', 90),

    'reapplication_wait_days' => (int) env('SNN_REAPPLICATION_WAIT_DAYS', 90),

    /*
    |--------------------------------------------------------------------------
    | Campaign contribution deadline after announcement
    |--------------------------------------------------------------------------
    */

    'campaign_deadline_days' => (int) env('SNN_CAMPAIGN_DEADLINE_DAYS', 7),

    /*
    |--------------------------------------------------------------------------
    | Official contact address: replies to website inquiries come back here
    |--------------------------------------------------------------------------
    */

    'contact_email' => env('SNN_CONTACT_EMAIL', 'ssnindugu@gmail.com'),

    /*
    |--------------------------------------------------------------------------
    | Public organization details (defaults until saved in Admin > Settings)
    |--------------------------------------------------------------------------
    */

    'organization_name' => env('SNN_ORGANIZATION_NAME', 'Sisi Ni Ndugu'),

    'contact_phones' => ['+1 301-281-7158', '+1 240-795-9070'],

    /*
    |--------------------------------------------------------------------------
    | Days after campaign due_at before suspending unpaid members
    |--------------------------------------------------------------------------
    */

    'suspension_grace_days' => (int) env('SNN_SUSPENSION_GRACE_DAYS', 7),

    /*
    |--------------------------------------------------------------------------
    | Administrative fee per verified campaign contribution (cents)
    |--------------------------------------------------------------------------
    |
    | Paid by the fund recipient (prefer deduct from collected funds), not an
    | extra charge to contributing members. Master default: $1.00.
    |
    */

    'administrative_fee_cents' => (int) env('SNN_ADMINISTRATIVE_FEE_CENTS', 100),

    /*
    |--------------------------------------------------------------------------
    | Authorized Zelle destination (OPEN until client confirms)
    |--------------------------------------------------------------------------
    |
    | Do not invent bank details. Leave blank to show a pending message on
    | the joining-fee page until official recipient information is configured.
    |
    */

    'zelle' => [
        'recipient_name' => env('SNN_ZELLE_RECIPIENT_NAME'),
        'handle' => env('SNN_ZELLE_HANDLE'),
        'instructions' => env('SNN_ZELLE_INSTRUCTIONS'),
    ],

];
