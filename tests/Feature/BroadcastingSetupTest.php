<?php

use Illuminate\Broadcasting\Broadcasters\PusherBroadcaster;
use Illuminate\Support\Facades\Broadcast;

test('reverb broadcasting connection resolves without local reverb package', function () {
    config()->set('broadcasting.default', 'reverb');
    config()->set('broadcasting.connections.reverb', [
        'driver' => 'reverb',
        'key' => 'test-key',
        'secret' => 'test-secret',
        'app_id' => 'test-app',
        'options' => [
            'host' => 'ws.example.test',
            'port' => 443,
            'scheme' => 'https',
            'useTLS' => true,
        ],
    ]);

    expect(Broadcast::connection())->toBeInstanceOf(PusherBroadcaster::class);
});

test('channels route file is registered', function () {
    expect(file_exists(base_path('routes/channels.php')))->toBeTrue();
});
