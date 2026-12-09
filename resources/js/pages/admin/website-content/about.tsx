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

export default function AboutContentPage() {
    const { data, dispatch } = useStore();
    const toast = useToast();
    const [aboutText, setAboutText] = useState(data.websiteContent.aboutText);
    const [missionText, setMissionText] = useState(
        data.websiteContent.missionText,
    );
    const [visionText, setVisionText] = useState(
        data.websiteContent.visionText,
    );

    const handleSave = () => {
        dispatch({
            type: 'UPDATE_WEBSITE_CONTENT',
            content: {
                ...data.websiteContent,
                aboutText,
                missionText,
                visionText,
            },
        });
        toast.success(
            'About content updated',
            'Changes are now live on the About page.',
        );
    };

    return (
        <AdminPage
            title="About Us Content"
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Website Content', href: '/admin/website-content' },
                { label: 'About' },
            ]}
        >
            <div className="max-w-2xl space-y-4">
                <Card>
                    <CardHeader>
                        <CardTitle>About Text</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Textarea
                            rows={5}
                            value={aboutText}
                            onChange={(e) => setAboutText(e.target.value)}
                        />
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle>Mission</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Textarea
                            rows={3}
                            value={missionText}
                            onChange={(e) => setMissionText(e.target.value)}
                        />
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle>Vision</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Textarea
                            rows={3}
                            value={visionText}
                            onChange={(e) => setVisionText(e.target.value)}
                        />
                    </CardContent>
                </Card>
                <div className="flex justify-end">
                    <Button
                        onClick={handleSave}
                        leftIcon={<Save className="h-4 w-4" />}
                    >
                        Save All Changes
                    </Button>
                </div>
            </div>
        </AdminPage>
    );
}
