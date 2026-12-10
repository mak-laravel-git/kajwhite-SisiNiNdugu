import { Form, Head } from '@inertiajs/react';
import { CheckCircle2, Lock, Mail } from 'lucide-react';
import { Input } from '@/components/snn/input';
import TextLink from '@/components/text-link';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { register } from '@/routes';
import { store } from '@/routes/login';
import { request } from '@/routes/password';

type Props = {
    status?: string;
    canResetPassword: boolean;
    canRegister: boolean;
};

export default function Login({
    status,
    canResetPassword,
    canRegister,
}: Props) {
    return (
        <>
            <Head title="Log in" />

            {status && (
                <Alert className="mb-6">
                    <CheckCircle2 />
                    <AlertDescription>{status}</AlertDescription>
                </Alert>
            )}

            <Form
                {...store.form()}
                resetOnSuccess={['password']}
                className="flex flex-col gap-6"
            >
                {({ processing, errors }) => (
                    <>
                        <div className="grid gap-5">
                            <Input
                                id="email"
                                label="Email address"
                                type="email"
                                name="email"
                                required
                                autoFocus
                                tabIndex={1}
                                autoComplete="email"
                                placeholder="email@example.com"
                                leftIcon={<Mail className="h-4 w-4" />}
                                error={errors.email}
                            />

                            <div className="space-y-1.5">
                                <Input
                                    id="password"
                                    label="Password"
                                    type="password"
                                    name="password"
                                    required
                                    tabIndex={2}
                                    autoComplete="current-password"
                                    placeholder="Password"
                                    leftIcon={<Lock className="h-4 w-4" />}
                                    error={errors.password}
                                />
                                {canResetPassword && (
                                    <div className="text-right">
                                        <TextLink
                                            href={request()}
                                            className="text-sm text-brand"
                                            tabIndex={5}
                                        >
                                            Forgot password?
                                        </TextLink>
                                    </div>
                                )}
                            </div>

                            <div className="flex items-center space-x-3">
                                <Checkbox
                                    id="remember"
                                    name="remember"
                                    tabIndex={3}
                                />
                                <Label
                                    htmlFor="remember"
                                    className="text-sm font-normal text-ink/70"
                                >
                                    Remember me
                                </Label>
                            </div>

                            <Button
                                type="submit"
                                className="w-full"
                                tabIndex={4}
                                disabled={processing}
                                data-test="login-button"
                            >
                                {processing && <Spinner />}
                                Log in
                            </Button>
                        </div>

                        {canRegister && (
                            <div className="border-t border-sage pt-5 text-center text-sm text-ink/60">
                                New to Sisi Ni Ndugu?{' '}
                                <TextLink
                                    href={register()}
                                    className="font-medium text-brand"
                                    tabIndex={6}
                                >
                                    Become a member
                                </TextLink>
                            </div>
                        )}
                    </>
                )}
            </Form>
        </>
    );
}

Login.layout = {
    title: 'Welcome back',
    description: 'Sign in to your Sisi Ni Ndugu account',
};
