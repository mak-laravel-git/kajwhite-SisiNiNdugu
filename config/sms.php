<?php

return [

    /*
    |--------------------------------------------------------------------------
    | SMS driver
    |--------------------------------------------------------------------------
    |
    | "log" records every text in the sms_logs table without sending it.
    | "twilio" sends it for real. Switch by changing SMS_DRIVER in .env.
    |
    */

    'driver' => env('SMS_DRIVER', 'log'),

    'twilio' => [
        'sid' => env('TWILIO_SID'),
        'token' => env('TWILIO_AUTH_TOKEN'),
        'from' => env('TWILIO_FROM'),
        'messaging_service_sid' => env('TWILIO_MESSAGING_SERVICE_SID'),
    ],

    /*
    | Added to every text so members know how to unsubscribe. Twilio handles
    | the STOP reply itself.
    */
    'footer' => 'Reply STOP to opt out.',

    /*
    | Switch one kind of text off without touching code.
    */
    'events' => [
        'campaign_published' => true,
        'death_announcement' => true,
        'contribution_due_soon' => true,
        'contribution_overdue' => true,
        'annual_fee_final_warning' => true,
        'account_suspended' => true,
        'account_removed' => true,
        'payment_verified' => true,
        'payment_rejected' => true,
    ],

];
