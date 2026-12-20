import React from 'react';
import FileUpload from '@/components/file-upload';
import { Input, Textarea } from '@/components/snn/input';
import { FIXED_HEIGHT_UPLOAD } from '@/lib/uploads';

export type ZelleFormData = {
    zelleHolderName: string;
    zelleContact: string;
    zelleBankName: string;
    zelleRelationship: string;
    zelleNote: string;
    zelleQr: File | null;
};

export const emptyZelleForm = (): ZelleFormData => ({
    zelleHolderName: '',
    zelleContact: '',
    zelleBankName: '',
    zelleRelationship: '',
    zelleNote: '',
    zelleQr: null,
});

type Props = {
    data: ZelleFormData;
    onChange: <K extends keyof ZelleFormData>(
        key: K,
        value: ZelleFormData[K],
    ) => void;
    errors: Partial<Record<keyof ZelleFormData, string>>;
    required?: boolean;
    /** Render the QR upload elsewhere (see ZelleQrUpload). */
    hideQr?: boolean;
};

/** Optional Zelle QR code upload; usable on its own inside another grid. */
export function ZelleQrUpload({
    data,
    onChange,
    errors,
}: Pick<Props, 'data' | 'onChange' | 'errors'>) {
    return (
        <div>
            <p className="mb-1.5 text-sm font-medium text-ink">
                Zelle QR code (optional)
            </p>
            <FileUpload
                accept=".jpg,.jpeg,.png,.webp"
                maxSize={5}
                maxFiles={1}
                classNames={FIXED_HEIGHT_UPLOAD}
                value={data.zelleQr}
                onChange={(next) =>
                    onChange(
                        'zelleQr',
                        Array.isArray(next) ? (next[0] ?? null) : next,
                    )
                }
                placeholder="Upload the Zelle QR code"
                hint="JPG, PNG or WEBP"
                error={errors.zelleQr}
            />
        </div>
    );
}

/** Where members send the family's support. Zelle needs no account number. */
export function ZelleFields({
    data,
    onChange,
    errors,
    required,
    hideQr,
}: Props) {
    return (
        <div className="space-y-4">
            <div>
                <p className="text-sm font-medium text-ink">
                    Family Zelle details
                </p>
                <p className="text-xs text-ink/60">
                    Only SNN admins, and members who still owe this support
                    (after an admin verifies the details), can see them.
                </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
                <Input
                    label="Name on the Zelle account"
                    required={required}
                    value={data.zelleHolderName}
                    onChange={(e) =>
                        onChange('zelleHolderName', e.target.value)
                    }
                    error={errors.zelleHolderName}
                />
                <Input
                    label="Zelle email or US phone"
                    required={required}
                    value={data.zelleContact}
                    onChange={(e) => onChange('zelleContact', e.target.value)}
                    error={errors.zelleContact}
                />
                <Input
                    label="Bank name"
                    required={required}
                    value={data.zelleBankName}
                    onChange={(e) => onChange('zelleBankName', e.target.value)}
                    error={errors.zelleBankName}
                />
                <Input
                    label="Account holder's relationship to the deceased"
                    required={required}
                    value={data.zelleRelationship}
                    onChange={(e) =>
                        onChange('zelleRelationship', e.target.value)
                    }
                    error={errors.zelleRelationship}
                />
            </div>
            <Textarea
                label="Note for payers (optional)"
                rows={2}
                value={data.zelleNote}
                onChange={(e) => onChange('zelleNote', e.target.value)}
                error={errors.zelleNote}
            />
            {!hideQr && (
                <ZelleQrUpload
                    data={data}
                    onChange={onChange}
                    errors={errors}
                />
            )}
        </div>
    );
}
