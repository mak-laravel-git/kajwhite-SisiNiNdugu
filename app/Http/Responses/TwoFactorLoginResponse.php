<?php

namespace App\Http\Responses;

use App\Support\PortalRedirector;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Laravel\Fortify\Contracts\TwoFactorLoginResponse as TwoFactorLoginResponseContract;

class TwoFactorLoginResponse implements TwoFactorLoginResponseContract
{
    /**
     * Send the user to the dashboard of their portal after the 2FA challenge.
     *
     * @param  Request  $request
     */
    public function toResponse($request)
    {
        return $request->wantsJson()
            ? new JsonResponse('', 204)
            : PortalRedirector::redirectAfterAuth($request, $request->user());
    }
}
