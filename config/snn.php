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
