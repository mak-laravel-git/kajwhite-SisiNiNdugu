import { Save } from 'lucide-react';
import React, { useState } from 'react';
import { Button } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { Textarea } from '@/components/snn/input';
import { AdminPage } from '@/components/snn/page';
import { useToast } from '@/components/snn/toast';
import { useStore } from '@/lib/store';

export default function MembershipContentPage() {
    const { data, dispatch } = useStore();
    const toast = useToast();
    const [overview, setOverview] = useState(
        data.websiteContent.membershipOverview,
    );

    const handleSave = () => {
        dispatch({
            type: 'UPDATE_WEBSITE_CONTENT',
            content: { ...data.websiteContent, membershipOverview: overview },
        });
        toast.success('Membership content updated');
    };

    return (
        <AdminPage
            title="Membership Content"
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Website Content', href: '/admin/website-content' },
                { label: 'Membership' },
            ]}
        >
            <div className="max-w-2xl">
                <Card>
                    <CardHeader>
                        <CardTitle>Membership Overview</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Textarea
                            rows={6}
                            value={overview}
                            onChange={(e) => setOverview(e.target.value)}
                        />
                    </CardContent>
                </Card>
                <div className="mt-4 flex justify-end">
                    <Button
                        onClick={handleSave}
                        leftIcon={<Save className="h-4 w-4" />}
                    >
                        Save Changes
                    </Button>
                </div>
            </div>
        </AdminPage>
    );
}
