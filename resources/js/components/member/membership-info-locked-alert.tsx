import { Info } from 'lucide-react';
import React from 'react';
import { ButtonLink } from '@/components/snn/button';
import { Alert, AlertDescription } from '@/components/ui/alert';

export function MembershipInfoLockedAlert({
    hasPendingChangeRequest = false,
}: {
    hasPendingChangeRequest?: boolean;
}) {
    return (
        <Alert className="mb-6">
            <Info />
            <AlertDescription className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <span>
                    {hasPendingChangeRequest
                        ? 'You already have a pending change request. An administrator will review it shortly.'
                        : 'This information was submitted with your membership application. Request changes for an administrator to review and update.'}
                </span>
                <ButtonLink
                    href={
                        hasPendingChangeRequest
                            ? '/member/change-requests'
                            : '/member/change-requests/create'
                    }
                    size="sm"
                    variant="outline"
                    className="shrink-0"
                >
                    {hasPendingChangeRequest
                        ? 'View request'
                        : 'Request a change'}
                </ButtonLink>
            </AlertDescription>
        </Alert>
    );
}
