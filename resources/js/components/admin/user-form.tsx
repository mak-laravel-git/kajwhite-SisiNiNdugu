import type { UrlMethodPair } from '@inertiajs/core';
import { useForm } from '@inertiajs/react';
import { Loader2, Lock, UserPlus } from 'lucide-react';
import { motion } from 'motion/react';
import FileUpload from '@/components/file-upload';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    AVATAR_ACCEPT,
    AVATAR_HINT,
    AVATAR_MAX_MB,
    submitMultipart,
} from '@/lib/uploads';
import { avatarUrl } from '@/types/admin';

interface UserFormDefaults {
    name: string;
    email: string;
}

interface UserFormProps {
    action: UrlMethodPair;
    isEdit?: boolean;
    currentAvatar?: string | null;
    /** The target is the only remaining super-admin. */
    isLastSuperAdmin?: boolean;
    defaults?: UserFormDefaults;
    onCancel?: () => void;
}

export function UserForm({
    action,
    isEdit = false,
    currentAvatar = null,
    isLastSuperAdmin = false,
    defaults,
    onCancel,
}: UserFormProps) {
    const form = useForm(action, {
        name: defaults?.name ?? '',
        email: defaults?.email ?? '',
        password: '',
        password_confirmation: '',
        avatar: null as File | null,
        remove_avatar: false as boolean,
    });

    const existingAvatar =
        isEdit && currentAvatar && !form.data.avatar && !form.data.remove_avatar
            ? [
                  {
                      id: 'current',
                      path: currentAvatar,
                      url: avatarUrl(currentAvatar) ?? '',
                      mime_type: 'image/*',
                  },
              ]
            : [];

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        submitMultipart(form, action.url, {
            method: isEdit ? 'put' : 'post',
            onSuccess: () => {
                if (!isEdit) {
                    form.reset();
                }
            },
        });
    };

    return (
        <motion.form
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            onSubmit={handleSubmit}
            className="space-y-6"
        >
            {isLastSuperAdmin && (
                <Alert>
                    <Lock className="h-4 w-4" />
                    <AlertTitle>Last super administrator</AlertTitle>
                    <AlertDescription>
                        This is the only account with the super-admin role. Role
                        assignment is managed outside this form.
                    </AlertDescription>
                </Alert>
            )}

            {!isEdit && (
                <Alert>
                    <UserPlus className="h-4 w-4" />
                    <AlertTitle>Administrator account</AlertTitle>
                    <AlertDescription>
                        New accounts created here are assigned the admin role
                        automatically.
                    </AlertDescription>
                </Alert>
            )}

            <div className="mx-auto grid w-full max-w-md gap-2">
                <Label className="text-center">Profile photo</Label>
                <FileUpload
                    accept={AVATAR_ACCEPT}
                    maxSize={AVATAR_MAX_MB}
                    value={form.data.avatar}
                    onChange={(file) =>
                        form.setData((data) => ({
                            ...data,
                            avatar: (file as File | null) ?? null,
                            remove_avatar: false,
                        }))
                    }
                    existingFiles={existingAvatar}
                    onRemoveExisting={() => {
                        form.setData((data) => ({
                            ...data,
                            avatar: null,
                            remove_avatar: true,
                        }));
                    }}
                    placeholder="Drag & drop an avatar, or click to browse"
                    hint={AVATAR_HINT}
                    error={form.errors.avatar}
                    classNames={{ wrapper: 'w-full' }}
                />
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
                <div className="grid gap-2">
                    <Label htmlFor="name">Full name</Label>
                    <Input
                        id="name"
                        value={form.data.name}
                        onChange={(e) => form.setData('name', e.target.value)}
                        onBlur={() => form.validate('name')}
                        aria-invalid={form.invalid('name')}
                        placeholder="Jane Doe"
                        autoComplete="name"
                    />
                    <InputError message={form.errors.name} />
                </div>

                <div className="grid gap-2">
                    <Label htmlFor="email">Email address</Label>
                    <Input
                        id="email"
                        type="email"
                        value={form.data.email}
                        onChange={(e) => form.setData('email', e.target.value)}
                        onBlur={() => form.validate('email')}
                        aria-invalid={form.invalid('email')}
                        placeholder="jane@example.com"
                        autoComplete="email"
                    />
                    <InputError message={form.errors.email} />
                </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
                <div className="grid gap-2">
                    <Label htmlFor="password">
                        Password
                        {isEdit && (
                            <span className="ml-1 text-xs font-normal text-muted-foreground">
                                (leave blank to keep current)
                            </span>
                        )}
                    </Label>
                    <PasswordInput
                        id="password"
                        value={form.data.password}
                        onChange={(e) =>
                            form.setData('password', e.target.value)
                        }
                        onBlur={() => form.validate('password')}
                        aria-invalid={form.invalid('password')}
                        placeholder="••••••••"
                        autoComplete="new-password"
                    />
                    <InputError message={form.errors.password} />
                </div>

                <div className="grid gap-2">
                    <Label htmlFor="password_confirmation">
                        Confirm password
                    </Label>
                    <PasswordInput
                        id="password_confirmation"
                        value={form.data.password_confirmation}
                        onChange={(e) =>
                            form.setData(
                                'password_confirmation',
                                e.target.value,
                            )
                        }
                        aria-invalid={Boolean(
                            form.errors.password_confirmation,
                        )}
                        placeholder="••••••••"
                        autoComplete="new-password"
                    />
                    <InputError message={form.errors.password_confirmation} />
                </div>
            </div>

            <div className="flex items-center gap-3 border-t pt-5">
                <Button type="submit" disabled={form.processing}>
                    {form.processing ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                        <UserPlus className="h-4 w-4" />
                    )}
                    {isEdit ? 'Save changes' : 'Create administrator'}
                </Button>
                {onCancel && (
                    <Button
                        type="button"
                        variant="outline"
                        onClick={onCancel}
                        disabled={form.processing}
                    >
                        Cancel
                    </Button>
                )}
                {form.validating && (
                    <Badge variant="secondary" className="gap-1.5">
                        <Loader2 className="h-3 w-3 animate-spin" /> Validating…
                    </Badge>
                )}
            </div>
        </motion.form>
    );
}
