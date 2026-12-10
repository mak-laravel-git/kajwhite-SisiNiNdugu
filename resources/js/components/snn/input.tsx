import { Eye, EyeOff } from 'lucide-react';
import { Children, Fragment, isValidElement, useId, useState } from 'react';
import type {
    ChangeEvent,
    ComponentProps,
    ReactElement,
    ReactNode,
} from 'react';
import { Button } from '@/components/ui/button';
import { Input as ShadcnInput } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select as ShadcnSelect,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Textarea as ShadcnTextarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

function FieldShell({
    label,
    id,
    required,
    error,
    hint,
    children,
}: {
    label?: string;
    id: string;
    required?: boolean;
    error?: string;
    hint?: string;
    children: ReactNode;
}) {
    return (
        <div className="space-y-1.5">
            {label && (
                <Label htmlFor={id} className="text-sm font-medium text-ink">
                    {label}
                    {required && <span className="ml-0.5 text-error">*</span>}
                </Label>
            )}
            {children}
            {hint && !error && <p className="text-xs text-ink/60">{hint}</p>}
            {error && <p className="text-xs text-error">{error}</p>}
        </div>
    );
}

interface InputProps extends ComponentProps<'input'> {
    label?: string;
    error?: string;
    hint?: string;
    leftIcon?: ReactNode;
}

export function Input({
    label,
    error,
    hint,
    required,
    className,
    id,
    leftIcon,
    ...props
}: InputProps) {
    const autoId = useId();
    const inputId = id ?? autoId;
    const [passwordVisible, setPasswordVisible] = useState(false);
    const isPassword = props.type === 'password';

    return (
        <FieldShell
            label={label}
            id={inputId}
            required={required}
            error={error}
            hint={hint}
        >
            <div className="relative">
                {leftIcon && (
                    <div className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink/40">
                        {leftIcon}
                    </div>
                )}
                <ShadcnInput
                    id={inputId}
                    required={required}
                    aria-invalid={error ? true : undefined}
                    className={cn(
                        'h-10 bg-white px-3.5 text-ink placeholder:text-ink/40',
                        'disabled:opacity-100 disabled:text-ink',
                        'read-only:bg-sage/30 read-only:text-ink read-only:opacity-100',
                        leftIcon && 'pl-10',
                        isPassword && 'pr-10',
                        className,
                    )}
                    {...props}
                    type={isPassword && passwordVisible ? 'text' : props.type}
                />
                {isPassword && (
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => setPasswordVisible((v) => !v)}
                        className="absolute inset-y-0 right-0 h-full w-10 rounded-l-none text-ink/50 hover:bg-transparent hover:text-ink"
                        aria-label={
                            passwordVisible ? 'Hide password' : 'Show password'
                        }
                        tabIndex={-1}
                    >
                        {passwordVisible ? (
                            <EyeOff className="size-4" />
                        ) : (
                            <Eye className="size-4" />
                        )}
                    </Button>
                )}
            </div>
        </FieldShell>
    );
}

interface TextareaProps extends ComponentProps<'textarea'> {
    label?: string;
    error?: string;
    hint?: string;
}

export function Textarea({
    label,
    error,
    hint,
    required,
    className,
    id,
    ...props
}: TextareaProps) {
    const autoId = useId();
    const tid = id ?? autoId;

    return (
        <FieldShell
            label={label}
            id={tid}
            required={required}
            error={error}
            hint={hint}
        >
            <ShadcnTextarea
                id={tid}
                required={required}
                aria-invalid={error ? true : undefined}
                className={cn(
                    'min-h-[100px] bg-white px-3.5 py-2.5 text-ink placeholder:text-ink/40',
                    'disabled:opacity-100 disabled:text-ink',
                    'read-only:bg-sage/30 read-only:text-ink read-only:opacity-100',
                    className,
                )}
                {...props}
            />
        </FieldShell>
    );
}

const EMPTY = '__empty__';

interface OptionDef {
    value: string;
    label: ReactNode;
    disabled?: boolean;
}

function collectOptions(
    children: ReactNode,
    out: OptionDef[] = [],
): OptionDef[] {
    Children.forEach(children, (child) => {
        if (!isValidElement(child)) {
            return;
        }

        const el = child as ReactElement<{
            value?: string | number;
            children?: ReactNode;
            disabled?: boolean;
        }>;

        if (el.type === Fragment) {
            collectOptions(el.props.children, out);

            return;
        }

        if (el.type === 'option') {
            out.push({
                value: String(el.props.value ?? el.props.children ?? ''),
                label: el.props.children,
                disabled: el.props.disabled,
            });
        }
    });

    return out;
}

interface SelectProps {
    label?: string;
    error?: string;
    required?: boolean;
    className?: string;
    id?: string;
    name?: string;
    value?: string | number;
    defaultValue?: string | number;
    disabled?: boolean;
    placeholder?: string;
    onChange?: (e: ChangeEvent<HTMLSelectElement>) => void;
    children?: ReactNode;
}

/**
 * Prototype-compatible `<Select>`: accepts `<option>` children and a native-like
 * `onChange(e)` while rendering the shadcn (Radix) Select.
 */
export function Select({
    label,
    error,
    required,
    className,
    id,
    name,
    value,
    defaultValue,
    disabled,
    placeholder,
    onChange,
    children,
}: SelectProps) {
    const autoId = useId();
    const sid = id ?? autoId;
    const options = collectOptions(children);
    const enc = (v: string) => (v === '' ? EMPTY : v);
    const dec = (v: string) => (v === EMPTY ? '' : v);
    const placeholderOption = options.find((o) => o.value === '');

    return (
        <FieldShell label={label} id={sid} required={required} error={error}>
            <ShadcnSelect
                name={name}
                disabled={disabled}
                value={value !== undefined ? enc(String(value)) : undefined}
                defaultValue={
                    defaultValue !== undefined
                        ? enc(String(defaultValue))
                        : undefined
                }
                onValueChange={(v) =>
                    onChange?.({
                        target: { value: dec(v), name },
                        currentTarget: { value: dec(v), name },
                    } as unknown as ChangeEvent<HTMLSelectElement>)
                }
            >
                <SelectTrigger
                    id={sid}
                    aria-invalid={error ? true : undefined}
                    className={cn(
                        'h-10 w-full bg-white px-3.5 text-ink',
                        'disabled:opacity-100 disabled:text-ink',
                        className,
                    )}
                >
                    <SelectValue
                        placeholder={
                            placeholder ??
                            (placeholderOption
                                ? String(placeholderOption.label)
                                : 'Select…')
                        }
                    />
                </SelectTrigger>
                <SelectContent>
                    {options.map((o) => (
                        <SelectItem
                            key={o.value}
                            value={enc(o.value)}
                            disabled={o.disabled}
                        >
                            {o.label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </ShadcnSelect>
        </FieldShell>
    );
}
