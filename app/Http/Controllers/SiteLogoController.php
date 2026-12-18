<?php

namespace App\Http\Controllers;

use App\Services\SettingsService;
use Symfony\Component\HttpFoundation\StreamedResponse;

/** The logo an admin uploaded in Settings → General, served to everyone. */
class SiteLogoController extends Controller
{
    public function __invoke(SettingsService $settings): StreamedResponse
    {
        return $settings->logoResponse();
    }
}
