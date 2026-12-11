<?php

return [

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
