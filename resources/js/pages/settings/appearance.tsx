import { Head, usePage } from '@inertiajs/react';
import AccountTabs from '@/components/account-tabs';
import AppearanceTabs from '@/components/appearance-tabs';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { AccountPage } from '@/components/snn/page';

export default function Appearance() {
    const isAdmin =
        usePage<{ portal?: string | null }>().props.portal === 'admin';

    return (
        <AccountPage
            title={isAdmin ? 'My Profile' : 'Appearance'}
            description="Choose how the site looks on this device"
        >
            <Head title="Appearance settings" />

            <AccountTabs />

            <Card className="max-w-2xl">
                <CardHeader>
                    <CardTitle>Theme</CardTitle>
                </CardHeader>
                <CardContent>
                    <AppearanceTabs />
                </CardContent>
            </Card>
        </AccountPage>
    );
}
