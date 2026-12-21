import { Head, useForm, usePage } from '@inertiajs/react';
import {
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Heart,
    Info,
    Lock,
    Mail,
    Phone,
    Plus,
    Send,
    ShieldCheck,
    Trash2,
    User,
} from 'lucide-react';
import { Fragment, useState } from 'react';
import { FamilyPermanenceNote } from '@/components/member/family-permanence-note';
import { Button } from '@/components/snn/button';
import { Card, CardContent } from '@/components/snn/card';
import Image from '@/components/snn/image';
import { Input, Select } from '@/components/snn/input';
import Link from '@/components/snn/link';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { useOrganization } from '@/hooks/use-organization';
import { DMV_STATES, isDmvState } from '@/lib/dmv-states';
import { PHONE_ERROR, PHONE_PLACEHOLDER, isValidPhone } from '@/lib/phone';

import { login } from '@/routes';
import { store } from '@/routes/register';

const REGISTER_DRAFT_KEY = 'snn.register.draft.v1';

type NameListField = 'children' | 'brothers' | 'sisters';

type RegisterForm = {
    name: string;
    email: string;
    phone: string;
    country: string;
    state: string;
    city: string;
    password: string;
    password_confirmation: string;
    next_of_kin: { name: string; relationship: string; phone: string };
    spouse: string;
    father: string;
    mother: string;
    children: string[];
    brothers: string[];
    sisters: string[];
    accept_privacy: boolean;
    accept_terms: boolean;
};

const STEPS = [
    { title: 'Personal Information', desc: 'Tell us about yourself' },
    {
        title: 'Next of Kin',
        desc: 'Who should receive support on your behalf',
    },
    { title: 'Family Information', desc: 'Covered family members' },
    { title: 'Membership Policy', desc: 'Review membership terms' },
    { title: 'Review & Submit', desc: 'Confirm your application' },
];

const NAME_LISTS: { field: NameListField; label: string; singular: string }[] =
    [
        { field: 'children', label: 'Children', singular: 'Child' },
        { field: 'brothers', label: 'Brothers', singular: 'Brother' },
        { field: 'sisters', label: 'Sisters', singular: 'Sister' },
    ];

const policyPoints = (annualFee: number) => [
    <>
        Membership is open only to residents of{' '}
        <strong>Washington DC, Maryland, and Virginia</strong>
    </>,
    <>
        <strong>${annualFee} annual membership fee</strong> paid before approval
        and renewed every year
    </>,
    <>
        <strong>90-day probationary period</strong> starts from the approval
        date, and starts again after any late payment
    </>,
    <>
        <strong>Mandatory campaign contributions</strong> when losses occur
    </>,
    <>
        <strong>7-day contribution deadline</strong> per campaign
    </>,
    <>
        Missing contributions may result in <strong>membership removal</strong>
    </>,
    <>
        Removed members must wait <strong>90 days</strong> before reapplying
    </>,
    <>
        Membership number assigned only after fee verification and{' '}
        <strong>administrative approval</strong>
    </>,
];

type RegisterDraft = {
    step: number;
    data: Omit<RegisterForm, 'password' | 'password_confirmation'>;
};

function readRegisterDraft(): RegisterDraft | null {
    try {
        const raw = localStorage.getItem(REGISTER_DRAFT_KEY);

        if (!raw) {
            return null;
        }

        const parsed = JSON.parse(raw) as RegisterDraft;

        if (
            typeof parsed?.step !== 'number' ||
            !parsed.data ||
            typeof parsed.data !== 'object'
        ) {
            return null;
        }

        return parsed;
    } catch {
        return null;
    }
}

function writeRegisterDraft(step: number, data: RegisterForm): void {
    const { password: _p, password_confirmation: _c, ...safe } = data;
    void _p;
    void _c;

    localStorage.setItem(
        REGISTER_DRAFT_KEY,
        JSON.stringify({ step, data: safe } satisfies RegisterDraft),
    );
}

function clearRegisterDraft(): void {
    localStorage.removeItem(REGISTER_DRAFT_KEY);
}

/** Which wizard step owns a given server-side validation error key. */
function stepForField(field: string): number {
    if (field.startsWith('next_of_kin')) {
        return 1;
    }

    if (
        ['spouse', 'father', 'mother', 'children', 'brothers', 'sisters'].some(
            (name) => field === name || field.startsWith(`${name}.`),
        )
    ) {
        return 2;
    }

    if (field === 'accept_privacy' || field === 'accept_terms') {
        return 3;
    }

    return 0;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Props = {
    passwordRules?: string;
};

const EMPTY_REGISTER_FORM: RegisterForm = {
    name: '',
    email: '',
    phone: '',
    country: 'USA',
    state: '',
    city: '',
    password: '',
    password_confirmation: '',
    next_of_kin: { name: '', relationship: '', phone: '' },
    spouse: '',
    father: '',
    mother: '',
    children: [],
    brothers: [],
    sisters: [],
    accept_privacy: false,
    accept_terms: false,
};

function initialRegisterState(): { step: number; form: RegisterForm } {
    const draft = readRegisterDraft();

    if (!draft) {
        return { step: 0, form: EMPTY_REGISTER_FORM };
    }

    return {
        step: Math.max(0, Math.min(draft.step, STEPS.length - 1)),
        form: {
            ...EMPTY_REGISTER_FORM,
            ...draft.data,
            password: '',
            password_confirmation: '',
        },
    };
}

export default function Register({ passwordRules: _passwordRules }: Props) {
    const organization = useOrganization();
    void _passwordRules;
    const { annualFee } = usePage().props.snnPolicy;
    const initial = initialRegisterState();
    const [step, setStep] = useState(initial.step);
    const [stepErrors, setStepErrors] = useState<Record<string, string>>({});
    const form = useForm<RegisterForm>(initial.form);
    const { data, setData, errors, processing } = form;

    const fieldError = (key: string): string | undefined =>
        stepErrors[key] ?? (errors as Record<string, string>)[key];

    const validateStep = (target: number): boolean => {
        const found: Record<string, string> = {};

        if (target === 0) {
            if (!data.name.trim()) {
                found.name = 'Full name is required';
            }

            if (!data.email.trim()) {
                found.email = 'Email is required';
            } else if (!EMAIL_PATTERN.test(data.email)) {
                found.email = 'Please enter a valid email';
            }

            if (!data.phone.trim()) {
                found.phone = 'Phone is required';
            } else if (!isValidPhone(data.phone)) {
                found.phone = PHONE_ERROR;
            }

            if (!data.state.trim()) {
                found.state = 'State is required';
            } else if (!isDmvState(data.state)) {
                found.state = 'Membership is only open to DC, MD, and VA';
            }

            if (!data.city.trim()) {
                found.city = 'City is required';
            }

            if (!data.password) {
                found.password = 'Password is required';
            } else if (data.password.length < 8) {
                found.password = 'Password must be at least 8 characters';
            }

            if (data.password !== data.password_confirmation) {
                found.password_confirmation = 'Passwords do not match';
            }
        } else if (target === 1) {
            if (!data.next_of_kin.name.trim()) {
                found['next_of_kin.name'] = 'Next of kin name is required';
            }

            if (!data.next_of_kin.relationship) {
                found['next_of_kin.relationship'] = 'Relationship is required';
            }

            if (!data.next_of_kin.phone.trim()) {
                found['next_of_kin.phone'] = 'Contact number is required';
            } else if (!isValidPhone(data.next_of_kin.phone)) {
                found['next_of_kin.phone'] = PHONE_ERROR;
            }
        } else if (target === 3) {
            if (!data.accept_privacy) {
                found.accept_privacy = 'Please accept the Privacy Policy';
            }

            if (!data.accept_terms) {
                found.accept_terms = 'Please accept the Terms & Conditions';
            }
        }

        setStepErrors(found);

        return Object.keys(found).length === 0;
    };

    const goTo = (target: number) => {
        setStep(Math.max(0, Math.min(target, STEPS.length - 1)));
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const next = () => {
        if (validateStep(step)) {
            const nextStep = Math.min(step + 1, STEPS.length - 1);
            writeRegisterDraft(nextStep, data);
            goTo(nextStep);
        }
    };

    const back = () => {
        setStepErrors({});
        goTo(step - 1);
    };

    const submit = () => {
        setStepErrors({});
        form.post(store.url(), {
            onError: (serverErrors) => {
                const keys = Object.keys(serverErrors);

                if (keys.length > 0) {
                    goTo(Math.min(...keys.map(stepForField)));
                }
            },
            onSuccess: () => {
                clearRegisterDraft();
                form.reset('password', 'password_confirmation');
            },
        });
    };

    const setKin = (key: keyof RegisterForm['next_of_kin'], value: string) =>
        setData('next_of_kin', { ...data.next_of_kin, [key]: value });

    const setListItem = (field: NameListField, index: number, value: string) =>
        setData(
            field,
            data[field].map((item, i) => (i === index ? value : item)),
        );

    const listSummary = (names: string[]) =>
        names.filter((n) => n.trim()).join(', ') || '—';

    const reviewSections: {
        title: string;
        step: number;
        rows: [string, string][];
    }[] = [
        {
            title: 'Personal Information',
            step: 0,
            rows: [
                ['Name', data.name],
                ['Email', data.email],
                ['Phone', data.phone],
                ['Location', `${data.city}, ${data.state}, ${data.country}`],
            ],
        },
        {
            title: 'Next of Kin',
            step: 1,
            rows: [
                ['Name', data.next_of_kin.name],
                ['Relationship', data.next_of_kin.relationship],
                ['Contact', data.next_of_kin.phone],
            ],
        },
        {
            title: 'Family Information',
            step: 2,
            rows: [
                ['Spouse', data.spouse || '—'],
                ['Father', data.father || '—'],
                ['Mother', data.mother || '—'],
                ['Children', listSummary(data.children)],
                ['Brothers', listSummary(data.brothers)],
                ['Sisters', listSummary(data.sisters)],
            ],
        },
    ];

    return (
        <div className="min-h-screen bg-ivory">
            <Head title="Become a Member" />
            <header className="border-b border-sage/70 bg-card">
                <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6 lg:px-8">
                    <Link href="/" className="flex items-center gap-2">
                        <Image
                            src={organization.logoUrl}
                            alt={organization.name}
                            width={84}
                            height={56}
                            className="box-content h-14 w-auto rounded-lg p-0.5 dark:bg-white"
                        />
                    </Link>
                    <Link
                        href={login.url()}
                        className="text-sm text-brand hover:underline"
                    >
                        Already a member? Sign in
                    </Link>
                </div>
            </header>

            <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
                <div className="mb-8 text-center">
                    <h1 className="text-3xl font-bold text-brand">
                        Become a Member
                    </h1>
                    <p className="mt-2 text-ink/60">
                        Join the Sisi Ni Ndugu community — together, we are
                        family.
                    </p>
                </div>

                <ol
                    className="mb-8 flex items-center justify-between"
                    aria-label="Registration progress"
                >
                    {STEPS.map((s, i) => (
                        <Fragment key={s.title}>
                            <li
                                className="flex flex-shrink-0 flex-col items-center"
                                aria-current={i === step ? 'step' : undefined}
                            >
                                <div
                                    className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold transition-colors ${
                                        i < step
                                            ? 'bg-success text-white'
                                            : i === step
                                              ? 'bg-brand text-white'
                                              : 'bg-sage text-ink/50'
                                    }`}
                                >
                                    {i < step ? (
                                        <CheckCircle2 className="h-5 w-5" />
                                    ) : (
                                        i + 1
                                    )}
                                </div>
                                <p
                                    className={`mt-1 hidden max-w-[80px] text-center text-[10px] sm:block ${
                                        i === step
                                            ? 'font-medium text-brand'
                                            : 'text-ink/50'
                                    }`}
                                >
                                    {s.title}
                                </p>
                            </li>
                            {i < STEPS.length - 1 && (
                                <div
                                    className={`mx-1 h-0.5 flex-1 ${i < step ? 'bg-success' : 'bg-sage'}`}
                                />
                            )}
                        </Fragment>
                    ))}
                </ol>

                <Card>
                    <CardContent className="p-6 md:p-8">
                        <div className="mb-2">
                            <h2 className="text-lg font-semibold text-brand">
                                {STEPS[step].title}
                            </h2>
                            <p className="text-sm text-ink/60">
                                {STEPS[step].desc}
                            </p>
                        </div>

                        {step === 0 && (
                            <div className="mt-6 space-y-4">
                                <Input
                                    label="Full Name"
                                    required
                                    autoComplete="name"
                                    value={data.name}
                                    onChange={(e) =>
                                        setData('name', e.target.value)
                                    }
                                    error={fieldError('name')}
                                    leftIcon={<User className="h-4 w-4" />}
                                />
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <Input
                                        label="Email"
                                        type="email"
                                        required
                                        autoComplete="email"
                                        value={data.email}
                                        onChange={(e) =>
                                            setData('email', e.target.value)
                                        }
                                        error={fieldError('email')}
                                        leftIcon={<Mail className="h-4 w-4" />}
                                    />
                                    <Input
                                        label="Phone"
                                        placeholder={PHONE_PLACEHOLDER}
                                        required
                                        autoComplete="tel"
                                        value={data.phone}
                                        onChange={(e) =>
                                            setData('phone', e.target.value)
                                        }
                                        error={fieldError('phone')}
                                        leftIcon={<Phone className="h-4 w-4" />}
                                    />
                                </div>
                                <div className="grid gap-4 sm:grid-cols-3">
                                    <Select
                                        label="Country"
                                        required
                                        value={data.country}
                                        onChange={(e) =>
                                            setData('country', e.target.value)
                                        }
                                        error={fieldError('country')}
                                    >
                                        <option value="USA">USA</option>
                                    </Select>
                                    <Select
                                        label="State"
                                        required
                                        value={data.state}
                                        onChange={(e) =>
                                            setData('state', e.target.value)
                                        }
                                        error={fieldError('state')}
                                    >
                                        <option value="">Select state</option>
                                        {DMV_STATES.map((state) => (
                                            <option key={state} value={state}>
                                                {state}
                                            </option>
                                        ))}
                                    </Select>
                                    <Input
                                        label="City"
                                        required
                                        value={data.city}
                                        onChange={(e) =>
                                            setData('city', e.target.value)
                                        }
                                        error={fieldError('city')}
                                        placeholder="Silver Spring"
                                    />
                                </div>
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <Input
                                        label="Password"
                                        type="password"
                                        required
                                        autoComplete="new-password"
                                        value={data.password}
                                        onChange={(e) =>
                                            setData('password', e.target.value)
                                        }
                                        error={fieldError('password')}
                                        leftIcon={<Lock className="h-4 w-4" />}
                                        hint="Minimum 8 characters"
                                    />
                                    <Input
                                        label="Confirm Password"
                                        type="password"
                                        required
                                        autoComplete="new-password"
                                        value={data.password_confirmation}
                                        onChange={(e) =>
                                            setData(
                                                'password_confirmation',
                                                e.target.value,
                                            )
                                        }
                                        error={fieldError(
                                            'password_confirmation',
                                        )}
                                        leftIcon={<Lock className="h-4 w-4" />}
                                    />
                                </div>
                                <Alert>
                                    <Info />
                                    <AlertDescription>
                                        Membership is only open to residents of
                                        Washington DC, Maryland, and Virginia.
                                    </AlertDescription>
                                </Alert>
                            </div>
                        )}

                        {step === 1 && (
                            <div className="mt-6 space-y-4">
                                <Alert>
                                    <Heart />
                                    <AlertDescription>
                                        Your next of kin will receive
                                        bereavement funds on your behalf in the
                                        event of your passing. Please provide
                                        accurate contact information.
                                    </AlertDescription>
                                </Alert>
                                <Input
                                    label="Next of Kin Full Name"
                                    required
                                    value={data.next_of_kin.name}
                                    onChange={(e) =>
                                        setKin('name', e.target.value)
                                    }
                                    error={fieldError('next_of_kin.name')}
                                />
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <Select
                                        label="Relationship"
                                        required
                                        value={data.next_of_kin.relationship}
                                        onChange={(e) =>
                                            setKin(
                                                'relationship',
                                                e.target.value,
                                            )
                                        }
                                        error={fieldError(
                                            'next_of_kin.relationship',
                                        )}
                                    >
                                        <option value="">
                                            Select relationship...
                                        </option>
                                        {[
                                            'Spouse',
                                            'Child',
                                            'Brother',
                                            'Sister',
                                            'Mother',
                                            'Father',
                                            'Other',
                                        ].map((r) => (
                                            <option key={r} value={r}>
                                                {r}
                                            </option>
                                        ))}
                                    </Select>
                                    <Input
                                        label="Contact Number"
                                        placeholder={PHONE_PLACEHOLDER}
                                        required
                                        autoComplete="tel"
                                        value={data.next_of_kin.phone}
                                        onChange={(e) =>
                                            setKin('phone', e.target.value)
                                        }
                                        error={fieldError('next_of_kin.phone')}
                                        leftIcon={<Phone className="h-4 w-4" />}
                                    />
                                </div>
                            </div>
                        )}

                        {step === 2 && (
                            <div className="mt-6 space-y-5">
                                <p className="text-sm text-ink/60">
                                    List your covered family members. Only
                                    include family members you have. You can add
                                    multiple children, brothers, and sisters.
                                </p>
                                <FamilyPermanenceNote />
                                <Input
                                    label="Spouse's Name"
                                    value={data.spouse}
                                    onChange={(e) =>
                                        setData('spouse', e.target.value)
                                    }
                                    error={fieldError('spouse')}
                                    placeholder="If applicable"
                                />
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <Input
                                        label="Father's Name"
                                        value={data.father}
                                        onChange={(e) =>
                                            setData('father', e.target.value)
                                        }
                                        error={fieldError('father')}
                                        placeholder="If applicable"
                                    />
                                    <Input
                                        label="Mother's Name"
                                        value={data.mother}
                                        onChange={(e) =>
                                            setData('mother', e.target.value)
                                        }
                                        error={fieldError('mother')}
                                        placeholder="If applicable"
                                    />
                                </div>
                                {NAME_LISTS.map(
                                    ({ field, label, singular }) => (
                                        <div key={field}>
                                            <div className="mb-2 flex items-center justify-between">
                                                <Label className="text-sm font-medium text-ink">
                                                    {label}
                                                </Label>
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="sm"
                                                    leftIcon={
                                                        <Plus className="h-3.5 w-3.5" />
                                                    }
                                                    onClick={() =>
                                                        setData(field, [
                                                            ...data[field],
                                                            '',
                                                        ])
                                                    }
                                                >
                                                    Add
                                                </Button>
                                            </div>
                                            <div className="space-y-2">
                                                {data[field].length === 0 && (
                                                    <p className="text-xs text-ink/40 italic">
                                                        No {label.toLowerCase()}{' '}
                                                        added
                                                    </p>
                                                )}
                                                {data[field].map(
                                                    (item, index) => (
                                                        <div
                                                            key={`${field}-${index}`}
                                                            className="flex gap-2"
                                                        >
                                                            <div className="flex-1">
                                                                <Input
                                                                    value={item}
                                                                    onChange={(
                                                                        e,
                                                                    ) =>
                                                                        setListItem(
                                                                            field,
                                                                            index,
                                                                            e
                                                                                .target
                                                                                .value,
                                                                        )
                                                                    }
                                                                    error={fieldError(
                                                                        `${field}.${index}`,
                                                                    )}
                                                                    placeholder={`${singular} name`}
                                                                    aria-label={`${singular} ${index + 1} name`}
                                                                />
                                                            </div>
                                                            <Button
                                                                type="button"
                                                                variant="ghost"
                                                                size="sm"
                                                                onClick={() =>
                                                                    setData(
                                                                        field,
                                                                        data[
                                                                            field
                                                                        ].filter(
                                                                            (
                                                                                _,
                                                                                i,
                                                                            ) =>
                                                                                i !==
                                                                                index,
                                                                        ),
                                                                    )
                                                                }
                                                                className="text-error hover:bg-error-soft"
                                                                aria-label={`Remove ${singular.toLowerCase()} ${index + 1}`}
                                                            >
                                                                <Trash2 className="h-4 w-4" />
                                                            </Button>
                                                        </div>
                                                    ),
                                                )}
                                            </div>
                                        </div>
                                    ),
                                )}
                            </div>
                        )}

                        {step === 3 && (
                            <div className="mt-6 space-y-4">
                                <div className="space-y-3 rounded-md bg-sage/40 p-4">
                                    <h3 className="text-sm font-semibold text-brand">
                                        Membership Terms
                                    </h3>
                                    <ul className="space-y-2 text-sm text-ink/70">
                                        {policyPoints(annualFee).map(
                                            (point, i) => (
                                                <li
                                                    key={i}
                                                    className="flex items-start gap-2"
                                                >
                                                    <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-success" />
                                                    <span>{point}</span>
                                                </li>
                                            ),
                                        )}
                                    </ul>
                                </div>
                                {[
                                    {
                                        id: 'accept_privacy' as const,
                                        href: '/privacy-policy',
                                        text: 'Privacy Policy',
                                    },
                                    {
                                        id: 'accept_terms' as const,
                                        href: '/terms-and-conditions',
                                        text: 'Terms & Conditions',
                                    },
                                ].map((item) => (
                                    <div key={item.id}>
                                        <div className="flex items-start gap-3">
                                            <Checkbox
                                                id={item.id}
                                                checked={data[item.id]}
                                                onCheckedChange={(checked) =>
                                                    setData(
                                                        item.id,
                                                        checked === true,
                                                    )
                                                }
                                                className="mt-0.5"
                                            />
                                            <Label
                                                htmlFor={item.id}
                                                className="text-sm font-normal text-ink/70"
                                            >
                                                I have read and agree to the{' '}
                                                <Link
                                                    href={item.href}
                                                    target="_blank"
                                                    className="text-brand hover:underline"
                                                >
                                                    {item.text}
                                                </Link>
                                                .
                                            </Label>
                                        </div>
                                        {fieldError(item.id) && (
                                            <p className="mt-1 text-xs text-error">
                                                {fieldError(item.id)}
                                            </p>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}

                        {step === 4 && (
                            <div className="mt-6 space-y-5">
                                {reviewSections.map((section) => (
                                    <div
                                        key={section.title}
                                        className="rounded-md bg-sage/40 p-4"
                                    >
                                        <div className="mb-3 flex items-center justify-between">
                                            <h3 className="text-sm font-semibold text-brand">
                                                {section.title}
                                            </h3>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                onClick={() =>
                                                    goTo(section.step)
                                                }
                                            >
                                                Edit
                                            </Button>
                                        </div>
                                        <dl className="grid gap-2 text-sm sm:grid-cols-2">
                                            {section.rows.map(
                                                ([term, value]) => (
                                                    <div key={term}>
                                                        <dt className="text-xs text-ink/50">
                                                            {term}
                                                        </dt>
                                                        <dd className="break-words text-ink">
                                                            {value}
                                                        </dd>
                                                    </div>
                                                ),
                                            )}
                                        </dl>
                                    </div>
                                ))}
                                <Alert>
                                    <ShieldCheck />
                                    <AlertDescription>
                                        After submission, your application will
                                        be reviewed by administrators. You'll
                                        have access to your pending dashboard
                                        immediately, but your membership number
                                        will be assigned only after approval.
                                    </AlertDescription>
                                </Alert>
                            </div>
                        )}

                        <div className="mt-8 flex items-center justify-between">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={back}
                                disabled={step === 0 || processing}
                                leftIcon={<ChevronLeft className="h-4 w-4" />}
                            >
                                Back
                            </Button>
                            {step < STEPS.length - 1 ? (
                                <Button
                                    type="button"
                                    onClick={next}
                                    rightIcon={
                                        <ChevronRight className="h-4 w-4" />
                                    }
                                >
                                    Continue
                                </Button>
                            ) : (
                                <Button
                                    type="button"
                                    onClick={submit}
                                    disabled={processing}
                                    leftIcon={<Send className="h-4 w-4" />}
                                    data-test="register-user-button"
                                >
                                    {processing
                                        ? 'Submitting...'
                                        : 'Submit Application'}
                                </Button>
                            )}
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
