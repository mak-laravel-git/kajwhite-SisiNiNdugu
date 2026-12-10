import { useForm, usePage } from '@inertiajs/react';
import { REGEXP_ONLY_DIGITS } from 'input-otp';
import { Save, X } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import {
    cancelEmailChange,
    resendEmailChangeCode,
    update,
    verifyEmailChange,
} from '@/actions/App/Http/Controllers/Member/ProfileController';
import FileUpload from '@/components/file-upload';
import InputError from '@/components/input-error';
import { Button } from '@/components/snn/button';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/snn/card';
import { Input, Select } from '@/components/snn/input';
import { MemberPage } from '@/components/snn/page';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    InputOTP,
    InputOTPGroup,
    InputOTPSlot,
} from '@/components/ui/input-otp';
import { OTP_MAX_LENGTH } from '@/hooks/use-two-factor-auth';
import { avatarUrl } from '@/types/admin';

interface ProfileData {
    name: string;
    email: string;
    phone: string;
    country: string;
    state: string;
    city: string;
    avatar: string | null;
    pendingEmail: string | null;
}

export default function ProfilePage() {
    const { profile } = usePage<{ profile: ProfileData }>().props;
    const [editing, setEditing] = useState(false);
    const [otpOpen, setOtpOpen] = useState(Boolean(profile.pendingEmail));
    // Keep the real File outside useForm — Inertia setData cloneDeep breaks File/Blob.
    const [avatarFile, setAvatarFile] = useState<File | null>(null);
    const avatarFileRef = useRef<File | null>(null);
    avatarFileRef.current = avatarFile;

    const form = useForm({
        name: profile.name,
        email: profile.email,
        phone: profile.phone,
        country: profile.country || 'USA',
        state: profile.state,
        city: profile.city,
        avatar: null as File | null,
        remove_avatar: false,
    });

    const otpForm = useForm({ code: '' });
    const resendForm = useForm({});
    const cancelForm = useForm({});

    useEffect(() => {
        if (profile.pendingEmail) {
            setOtpOpen(true);
        } else {
            setOtpOpen(false);
            otpForm.setData('code', '');
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [profile.pendingEmail]);

    useEffect(() => {
        if (editing) {
            return;
        }

        setAvatarFile(null);
        form.setData({
            name: profile.name,
            email: profile.email,
            phone: profile.phone,
            country: profile.country || 'USA',
            state: profile.state,
            city: profile.city,
            avatar: null,
            remove_avatar: false,
        });
        // form.setData is stable for this Inertia form instance.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        editing,
        profile.name,
        profile.email,
        profile.phone,
        profile.country,
        profile.state,
        profile.city,
    ]);

    const existingAvatar =
        profile.avatar && !avatarFile && !form.data.remove_avatar
            ? [
                  {
                      id: 'current',
                      path: profile.avatar,
                      url: avatarUrl(profile.avatar) ?? '',
                      mime_type: 'image/*',
                  },
              ]
            : [];

    const displayAvatar = avatarUrl(
        form.data.remove_avatar ? null : profile.avatar,
    );

    const resetForm = () => {
        setAvatarFile(null);
        form.setData({
            name: profile.name,
            email: profile.email,
            phone: profile.phone,
            country: profile.country || 'USA',
            state: profile.state,
            city: profile.city,
            avatar: null,
            remove_avatar: false,
        });
        form.clearErrors();
        setEditing(false);
    };

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault();
        const emailChanged =
            form.data.email.trim().toLowerCase() !==
            profile.email.trim().toLowerCase();

        // HTTP POST + _method spoof so PHP populates $_FILES (PATCH multipart does not).
        form.transform((data) => {
            const payload: Record<string, unknown> = {
                ...data,
                _method: 'patch',
                remove_avatar: data.remove_avatar ? true : false,
            };

            if (avatarFileRef.current instanceof File) {
                payload.avatar = avatarFileRef.current;
            } else {
                delete payload.avatar;
            }

            return payload;
        });
        form.post(update.url(), {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                setEditing(false);
                setAvatarFile(null);
                form.setData((data) => ({
                    ...data,
                    avatar: null,
                    remove_avatar: false,
                }));

                if (emailChanged) {
                    setOtpOpen(true);
                }
            },
            onFinish: () => {
                form.transform((data) => data);
            },
        });
    };

    const handleVerify = (e: React.FormEvent) => {
        e.preventDefault();
        otpForm.post(verifyEmailChange.url(), {
            preserveScroll: true,
            onSuccess: () => {
                otpForm.setData('code', '');
                setOtpOpen(false);
            },
        });
    };

    const handleResend = () => {
        resendForm.post(resendEmailChangeCode.url(), { preserveScroll: true });
    };

    const handleCancelEmailChange = () => {
        cancelForm.delete(cancelEmailChange.url(), {
            preserveScroll: true,
            onSuccess: () => {
                otpForm.setData('code', '');
                setOtpOpen(false);
            },
        });
    };

    return (
        <MemberPage
            title="My Profile"
            description="View and update your personal information"
            actions={
                editing ? (
                    <>
                        <Button
                            variant="outline"
                            size="sm"
                            type="button"
                            onClick={resetForm}
                            leftIcon={<X className="h-4 w-4" />}
                            disabled={form.processing}
                        >
                            Cancel
                        </Button>
                        <Button
                            size="sm"
                            type="submit"
                            form="member-profile-form"
                            leftIcon={<Save className="h-4 w-4" />}
                            disabled={form.processing}
                        >
                            Save Changes
                        </Button>
                    </>
                ) : (
                    <Button
                        size="sm"
                        variant="outline"
                        type="button"
                        onClick={() => setEditing(true)}
                    >
                        Edit Profile
                    </Button>
                )
            }
        >
            {profile.pendingEmail && (
                <Card className="mb-6 border-brand/20 bg-sage/40">
                    <CardContent className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <p className="text-sm font-medium text-brand">
                                Confirm your new email
                            </p>
                            <p className="text-xs text-ink/60">
                                We sent a 6-digit code to{' '}
                                <span className="font-medium text-ink">
                                    {profile.pendingEmail}
                                </span>
                                . Your login email stays{' '}
                                <span className="font-medium text-ink">
                                    {profile.email}
                                </span>{' '}
                                until you verify.
                            </p>
                        </div>
                        <Button
                            size="sm"
                            type="button"
                            onClick={() => setOtpOpen(true)}
                        >
                            Enter code
                        </Button>
                    </CardContent>
                </Card>
            )}

            <form id="member-profile-form" onSubmit={handleSave}>
                <div className="grid gap-6 lg:grid-cols-3">
                    <Card>
                        <CardContent className="space-y-4 text-center">
                            <div className="relative mx-auto h-24 w-24">
                                {displayAvatar &&
                                !avatarFile &&
                                !form.data.remove_avatar ? (
                                    <img
                                        src={displayAvatar}
                                        alt={profile.name}
                                        className="h-24 w-24 rounded-full object-cover"
                                    />
                                ) : (
                                    <div className="flex h-24 w-24 items-center justify-center rounded-full bg-brand text-3xl font-bold text-white">
                                        {(form.data.name || profile.name || '?')
                                            .charAt(0)
                                            .toUpperCase()}
                                    </div>
                                )}
                            </div>
                            <div>
                                <p className="font-semibold text-brand">
                                    {form.data.name || profile.name}
                                </p>
                                <p className="text-xs text-ink/50">
                                    {profile.email}
                                </p>
                            </div>
                            {editing && (
                                <div className="text-left">
                                    <p className="mb-2 text-sm font-medium text-ink">
                                        Profile photo
                                    </p>
                                    <FileUpload
                                        accept="image/*"
                                        maxSize={2}
                                        value={avatarFile}
                                        onChange={(file) => {
                                            const next =
                                                (file as File | null) ?? null;
                                            setAvatarFile(next);
                                            form.setData((data) => ({
                                                ...data,
                                                avatar: next,
                                                remove_avatar: false,
                                            }));
                                        }}
                                        existingFiles={existingAvatar}
                                        onRemoveExisting={() => {
                                            setAvatarFile(null);
                                            form.setData((data) => ({
                                                ...data,
                                                avatar: null,
                                                remove_avatar: true,
                                            }));
                                        }}
                                        placeholder="Drag & drop a photo, or click to browse"
                                        hint="PNG, JPG or WEBP"
                                        error={form.errors.avatar}
                                        classNames={{ wrapper: 'w-full' }}
                                    />
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <Card className="lg:col-span-2">
                        <CardHeader>
                            <CardTitle>Personal Information</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <Input
                                label="Full Name"
                                value={form.data.name}
                                readOnly={!editing}
                                onChange={(e) =>
                                    form.setData('name', e.target.value)
                                }
                                error={form.errors.name}
                            />
                            <div className="grid gap-4 sm:grid-cols-2">
                                <Input
                                    label="Email"
                                    type="email"
                                    value={form.data.email}
                                    readOnly={!editing}
                                    onChange={(e) =>
                                        form.setData('email', e.target.value)
                                    }
                                    error={form.errors.email}
                                />
                                <Input
                                    label="Phone"
                                    value={form.data.phone}
                                    readOnly={!editing}
                                    onChange={(e) =>
                                        form.setData('phone', e.target.value)
                                    }
                                    error={form.errors.phone}
                                />
                            </div>
                            <div className="grid gap-4 sm:grid-cols-3">
                                <Select
                                    label="Country"
                                    value={form.data.country}
                                    disabled={!editing}
                                    onChange={(e) =>
                                        form.setData('country', e.target.value)
                                    }
                                    error={form.errors.country}
                                >
                                    <option value="USA">USA</option>
                                </Select>
                                <Input
                                    label="State"
                                    value={form.data.state}
                                    readOnly={!editing}
                                    onChange={(e) =>
                                        form.setData('state', e.target.value)
                                    }
                                    error={form.errors.state}
                                />
                                <Input
                                    label="City"
                                    value={form.data.city}
                                    readOnly={!editing}
                                    onChange={(e) =>
                                        form.setData('city', e.target.value)
                                    }
                                    error={form.errors.city}
                                />
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </form>

            <Dialog open={otpOpen} onOpenChange={setOtpOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Verify new email</DialogTitle>
                        <DialogDescription>
                            Enter the 6-digit code sent to{' '}
                            <span className="font-medium text-foreground">
                                {profile.pendingEmail}
                            </span>
                            .
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleVerify} className="space-y-4">
                        <div className="flex flex-col items-center gap-3 py-2">
                            <InputOTP
                                maxLength={OTP_MAX_LENGTH}
                                value={otpForm.data.code}
                                onChange={(value) =>
                                    otpForm.setData('code', value)
                                }
                                disabled={otpForm.processing}
                                pattern={REGEXP_ONLY_DIGITS}
                                autoFocus
                            >
                                <InputOTPGroup>
                                    {Array.from(
                                        { length: OTP_MAX_LENGTH },
                                        (_, index) => (
                                            <InputOTPSlot
                                                key={index}
                                                index={index}
                                            />
                                        ),
                                    )}
                                </InputOTPGroup>
                            </InputOTP>
                            <InputError
                                message={
                                    otpForm.errors.code ??
                                    (resendForm.errors as { email?: string })
                                        .email
                                }
                            />
                        </div>
                        <DialogFooter className="flex-col gap-2 sm:flex-row sm:justify-between">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={handleCancelEmailChange}
                                disabled={cancelForm.processing}
                            >
                                Cancel change
                            </Button>
                            <div className="flex gap-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={handleResend}
                                    disabled={resendForm.processing}
                                >
                                    Resend code
                                </Button>
                                <Button
                                    type="submit"
                                    size="sm"
                                    disabled={
                                        otpForm.processing ||
                                        otpForm.data.code.length !==
                                            OTP_MAX_LENGTH
                                    }
                                >
                                    Verify
                                </Button>
                            </div>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </MemberPage>
    );
}
