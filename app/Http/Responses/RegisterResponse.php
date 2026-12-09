<?php

namespace App\Http\Responses;

use App\Support\PortalRedirector;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Laravel\Fortify\Contracts\RegisterResponse as RegisterResponseContract;

class RegisterResponse implements RegisterResponseContract
{
    /**
     * Send the newly registered user to the dashboard of their portal.
     *
     * @param  Request  $request
     */
    public function toResponse($request)
    {
        return $request->wantsJson()
            ? new JsonResponse('', 201)
            : PortalRedirector::redirectAfterAuth($request, $request->user());
    }
}
