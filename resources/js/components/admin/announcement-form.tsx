import { useForm } from '@inertiajs/react';
import type { InertiaFormProps } from '@inertiajs/react';
import React, { useEffect, useMemo } from 'react';
import { AnnouncementPhoto } from '@/components/public/announcement-photo';
import { Input, Select, Textarea } from '@/components/snn/input';
import type { AdminAnnouncement } from '@/lib/types';

/** Keep in sync with App\Models\Announcement::PHOTO_MAX_KB and its form request. */
const PHOTO_ACCEPT = 'image/jpeg,image/png,image/webp';

type AnnouncementFormData = {
    title: string;
    deceasedName: string;
    dateOfDeath: string;
    description: string;
    campaignId: string;
    photo: File | null;
    removePhoto: boolean;
};

export type CampaignOption = { id: string; title: string };

export function useAnnouncementForm(announcement?: AdminAnnouncement) {
    return useForm<AnnouncementFormData>({
        title: announcement?.title ?? '',
        deceasedName: announcement?.deceasedName ?? '',
        dateOfDeath: announcement?.dateOfDeath ?? '',
        description: announcement?.description ?? '',
        campaignId: announcement?.campaignId ?? '',
        photo: null,
        removePhoto: false,
    });
}

export function AnnouncementFields({
    form,
    campaigns,
    currentPhotoUrl = null,
}: {
    form: InertiaFormProps<AnnouncementFormData>;
    campaigns: CampaignOption[];
    currentPhotoUrl?: string | null;
}) {
    const { data, errors, setData } = form;
    const picked = useMemo(
        () => (data.photo ? URL.createObjectURL(data.photo) : null),
        [data.photo],
    );

    useEffect(
        () => () => {
            if (picked) {
                URL.revokeObjectURL(picked);
            }
        },
        [picked],
    );

    const photoUrl = picked ?? (data.removePhoto ? null : currentPhotoUrl);

    return (
        <>
            <Input
                label="Title"
                required
                maxLength={150}
                value={data.title}
                onChange={(e) => setData('title', e.target.value)}
                error={errors.title}
                placeholder="e.g. In Loving Memory of Name"
            />
            <Input
                label="Deceased Person's Name"
                required
                maxLength={150}
                value={data.deceasedName}
                onChange={(e) => setData('deceasedName', e.target.value)}
                error={errors.deceasedName}
            />
            <Input
                label="Date of Death (optional)"
                type="date"
                max={new Date().toISOString().slice(0, 10)}
                value={data.dateOfDeath}
                onChange={(e) => setData('dateOfDeath', e.target.value)}
                error={errors.dateOfDeath}
            />
            <Textarea
                label="Description"
                required
                rows={6}
                maxLength={5000}
                value={data.description}
                onChange={(e) => setData('description', e.target.value)}
                error={errors.description}
                hint="Shown on the public website once published."
                placeholder="Respectful announcement text..."
            />
            <div className="flex items-end gap-4">
                {photoUrl && (
                    <AnnouncementPhoto
                        name={data.deceasedName}
                        photoUrl={photoUrl}
                        className="h-20 w-20 rounded-lg"
                    />
                )}
                <div className="min-w-0 flex-1">
                    <Input
                        label="Photo (optional)"
                        type="file"
                        accept={PHOTO_ACCEPT}
                        onChange={(e) =>
                            form.setData((current) => ({
                                ...current,
                                photo: e.target.files?.[0] ?? null,
                                removePhoto: false,
                            }))
                        }
                        error={errors.photo}
                        hint="JPG, PNG or WEBP, up to 5 MB."
                    />
                </div>
            </div>
            {currentPhotoUrl && !data.photo && (
                <label className="flex items-center gap-2 text-sm text-ink/80">
                    <input
                        type="checkbox"
                        checked={data.removePhoto}
                        onChange={(e) =>
                            setData('removePhoto', e.target.checked)
                        }
                    />
                    Remove the current photo
                </label>
            )}
            <Select
                label="Related Campaign (optional)"
                value={data.campaignId}
                onChange={(e) => setData('campaignId', e.target.value)}
                error={errors.campaignId}
            >
                <option value="">No related campaign</option>
                {campaigns.map((c) => (
                    <option key={c.id} value={c.id}>
                        {c.title}
                    </option>
                ))}
            </Select>
        </>
    );
}
