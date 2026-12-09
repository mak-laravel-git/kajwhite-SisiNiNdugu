import { Save } from 'lucide-react';
import React, { useState } from 'react';
import { Button } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { Input, Textarea } from '@/components/snn/input';
import { AdminPage } from '@/components/snn/page';
import { useToast } from '@/components/snn/toast';
import { useStore } from '@/lib/store';

export default function HomeContentPage() {
    const { data, dispatch } = useStore();
    const toast = useToast();
    const [form, setForm] = useState({
        homeHeroHeadline: data.websiteContent.homeHeroHeadline,
        homeHeroSubtext: data.websiteContent.homeHeroSubtext,
    });

    const handleSave = () => {
        dispatch({
            type: 'UPDATE_WEBSITE_CONTENT',
            content: { ...data.websiteContent, ...form },
        });
        toast.success(
            'Homepage content updated',
            'Changes are now live on the public homepage.',
        );
    };

    return (
        <AdminPage
            title="Homepage Content"
            breadcrumbs={[
                { label: 'Dashboard', href: '/admin/dashboard' },
                { label: 'Website Content', href: '/admin/website-content' },
                { label: 'Homepage' },
            ]}
        >
            <div className="max-w-2xl">
                <Card>
                    <CardHeader>
                        <CardTitle>Hero Section</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <Input
                            label="Hero Headline"
                            value={form.homeHeroHeadline}
                            onChange={(e) =>
                                setForm({
                                    ...form,
                                    homeHeroHeadline: e.target.value,
                                })
                            }
                        />
                        <Textarea
                            label="Hero Subtext"
                            rows={3}
                            value={form.homeHeroSubtext}
                            onChange={(e) =>
                                setForm({
                                    ...form,
                                    homeHeroSubtext: e.target.value,
                                })
                            }
                        />
                        <div className="flex justify-end border-t border-sage/70 pt-4">
                            <Button
                                onClick={handleSave}
                                leftIcon={<Save className="h-4 w-4" />}
                            >
                                Save Changes
                            </Button>
                        </div>
                    </CardContent>
                </Card>
                <Card className="mt-4 bg-sage/40">
                    <CardContent>
                        <p className="text-xs text-ink/70">
                            Visit{' '}
                            <a
                                href="/"
                                target="_blank"
                                className="text-brand hover:underline"
                            >
                                the homepage
                            </a>{' '}
                            to see your changes live.
                        </p>
                    </CardContent>
                </Card>
            </div>
        </AdminPage>
    );
}
