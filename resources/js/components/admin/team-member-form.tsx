import { useForm } from '@inertiajs/react';
import type { InertiaFormProps } from '@inertiajs/react';
import React from 'react';
import FileUpload from '@/components/file-upload';
import { Input, Select, Textarea } from '@/components/snn/input';
import type { AdminTeamMember, TeamSectionOption } from '@/lib/types';

/** Keep in sync with App\Models\TeamMember::PHOTO_MAX_KB and its form request. */
const PHOTO_ACCEPT = '.jpg,.jpeg,.png,.webp';
const PHOTO_MAX_MB = 5;

type TeamMemberFormData = {
    section: string;
    name: string;
    role: string;
    headline: string;
    bio: string;
    quote: string;
    focusAreas: string;
    sortOrder: string;
    isPublished: boolean;
    photo: File | null;
    removePhoto: boolean;
};

export function useTeamMemberForm(member?: AdminTeamMember) {
    return useForm<TeamMemberFormData>({
        section: member?.section ?? 'community_support',
        name: member?.name ?? '',
        role: member?.role ?? '',
        headline: member?.headline ?? '',
        bio: member?.bio ?? '',
        quote: member?.quote ?? '',
        focusAreas: member?.focusAreas ?? '',
        sortOrder: String(member?.sortOrder ?? 0),
        isPublished: member?.isPublished ?? true,
        photo: null,
        removePhoto: false,
    });
}

export function TeamMemberFields({
    form,
    sections,
    currentPhotoUrl = null,
    initials = '',
}: {
    form: InertiaFormProps<TeamMemberFormData>;
    sections: TeamSectionOption[];
    currentPhotoUrl?: string | null;
    initials?: string;
}) {
    const { data, errors, setData } = form;

    return (
        <>
            <div className="space-y-2">
                <p className="text-sm font-medium text-ink">Photo (optional)</p>
                {currentPhotoUrl && !data.photo && (
                    <div className="flex items-center gap-4">
                        {data.removePhoto ? (
                            <div className="flex h-20 w-20 flex-shrink-0 items-center justify-center rounded-full bg-brand text-xl font-bold text-white">
                                {initials || data.name.charAt(0).toUpperCase()}
                            </div>
                        ) : (
                            <img
                                src={currentPhotoUrl}
                                alt=""
                                className="h-20 w-20 flex-shrink-0 rounded-full object-cover"
                            />
                        )}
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
                    </div>
                )}
                <FileUpload
                    accept={PHOTO_ACCEPT}
                    maxSize={PHOTO_MAX_MB}
                    maxFiles={1}
                    classNames={{ card: 'max-w-xs' }}
                    value={data.photo}
                    onChange={(next) =>
                        form.setData((current) => ({
                            ...current,
                            photo: Array.isArray(next)
                                ? (next[0] ?? null)
                                : next,
                            removePhoto: false,
                        }))
                    }
                    placeholder={
                        currentPhotoUrl
                            ? 'Upload a new photo to replace it'
                            : 'Upload a photo'
                    }
                    hint="JPG, PNG or WEBP, up to 5 MB. Initials are shown until a photo is added."
                    error={errors.photo}
                />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
                <Select
                    label="Section"
                    required
                    value={data.section}
                    onChange={(e) => setData('section', e.target.value)}
                    error={errors.section}
                >
                    {sections.map((s) => (
                        <option key={s.value} value={s.value}>
                            {s.label}
                        </option>
                    ))}
                </Select>
                <Input
                    label="Display order"
                    type="number"
                    min={0}
                    max={9999}
                    value={data.sortOrder}
                    onChange={(e) => setData('sortOrder', e.target.value)}
                    error={errors.sortOrder}
                    hint="Smaller numbers show first."
                />
            </div>
            <Input
                label="Full name"
                required
                maxLength={150}
                value={data.name}
                onChange={(e) => setData('name', e.target.value)}
                error={errors.name}
            />
            <div className="grid gap-4 sm:grid-cols-2">
                <Input
                    label="Role (optional)"
                    maxLength={150}
                    value={data.role}
                    onChange={(e) => setData('role', e.target.value)}
                    error={errors.role}
                />
                <Input
                    label="Headline (optional)"
                    maxLength={200}
                    value={data.headline}
                    onChange={(e) => setData('headline', e.target.value)}
                    error={errors.headline}
                />
            </div>
            <Textarea
                label="Biography (optional)"
                rows={8}
                maxLength={10000}
                value={data.bio}
                onChange={(e) => setData('bio', e.target.value)}
                error={errors.bio}
                hint="Separate paragraphs with a blank line. Without a biography the member shows as a name card only, with no profile page."
            />
            <Textarea
                label="Quote (optional)"
                rows={2}
                maxLength={500}
                value={data.quote}
                onChange={(e) => setData('quote', e.target.value)}
                error={errors.quote}
            />
            <Textarea
                label="Focus areas (optional)"
                rows={3}
                maxLength={1000}
                value={data.focusAreas}
                onChange={(e) => setData('focusAreas', e.target.value)}
                error={errors.focusAreas}
                hint="One per line."
            />
            <label className="flex items-center gap-2 text-sm text-ink/80">
                <input
                    type="checkbox"
                    checked={data.isPublished}
                    onChange={(e) => setData('isPublished', e.target.checked)}
                />
                Show on the public About Us page
            </label>
        </>
    );
}
