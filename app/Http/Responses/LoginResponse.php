<?php

namespace App\Http\Responses;

use App\Support\PortalRedirector;
use Illuminate\Http\Request;
use Laravel\Fortify\Contracts\LoginResponse as LoginResponseContract;

class LoginResponse implements LoginResponseContract
{
    /**
     * Send the user to the dashboard of their portal after logging in.
     *
     * @param  Request  $request
     */
    public function toResponse($request)
    {
        return $request->wantsJson()
            ? response()->json(['two_factor' => false])
            : PortalRedirector::redirectAfterAuth($request, $request->user());
    }
}
