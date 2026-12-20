import type { FormDataConvertible, VisitOptions } from '@inertiajs/core';
import { toast } from 'sonner';

/**
 * Profile-photo constraints. Keep in sync with
 * App\Concerns\ImageUploadRules (a Pest test enforces this).
 */
export const AVATAR_ACCEPT = 'image/jpeg,image/png,image/webp,image/gif';
export const AVATAR_MAX_MB = 2;
export const AVATAR_HINT = 'PNG, JPG, WEBP or GIF';

/** The slice of an Inertia form this helper needs (works for plain and precognitive forms). */
interface MultipartForm<TForm> {
    transform: (
        callback: (data: TForm) => Record<string, FormDataConvertible>,
    ) => unknown;
    post: (url: string, options?: Partial<VisitOptions>) => unknown;
}

type SpoofedMethod = 'post' | 'put' | 'patch' | 'delete';

interface SubmitMultipartOptions extends Partial<VisitOptions> {
    /** HTTP verb the route expects. Default `post`. */
    method?: SpoofedMethod;
    /** Toast shown when validation fails. */
    errorMessage?: string;
}

/**
 * Submit an Inertia form that contains `File` values.
 *
 * Why this exists: PHP only fills `$_FILES` for real POST requests, so PUT /
 * PATCH / DELETE uploads must be sent as POST with a `_method` field. Doing
 * that by hand in every form is how files silently went missing, so every form
 * with an upload goes through here. Files stay in the form data as-is — there is
 * no parallel state to fall out of sync.
 *
 * On a failed save it also tells the user (toast) and scrolls to the first
 * invalid field, so an error in a field that is off-screen is never silent.
 */
export function submitMultipart<TForm extends object>(
    form: MultipartForm<TForm>,
    url: string,
    {
        method = 'post',
        errorMessage = 'Could not save your changes. Please check the highlighted fields.',
        onError,
        onFinish,
        ...visit
    }: SubmitMultipartOptions = {},
): void {
    form.transform((data) => {
        const payload: Record<string, FormDataConvertible> = {};

        Object.entries(data as Record<string, unknown>).forEach(
            ([key, value]) => {
                if (value !== null && value !== undefined) {
                    payload[key] = value as FormDataConvertible;
                }
            },
        );

        if (method !== 'post') {
            payload._method = method;
        }

        return payload;
    });

    form.post(url, {
        forceFormData: true,
        preserveScroll: true,
        ...visit,
        onError: (errors) => {
            toast.error(errorMessage);
            window.setTimeout(() => {
                document
                    .querySelector<HTMLElement>('[aria-invalid="true"]')
                    ?.scrollIntoView({ block: 'center', behavior: 'smooth' });
            }, 50);
            onError?.(errors);
        },
        onFinish: (visitInstance) => {
            form.transform(
                (data) => data as Record<string, FormDataConvertible>,
            );
            onFinish?.(visitInstance);
        },
    });
}

/**
 * Bereavement-claim evidence constraints. Keep in sync with
 * App\Concerns\ClaimDocumentRules (a Pest test enforces this).
 */
export const CLAIM_DOCUMENT_ACCEPT = '.pdf,.jpg,.jpeg,.png,.webp';
export const CLAIM_DOCUMENT_MAX_MB = 5;
export const CLAIM_DOCUMENT_MAX_FILES = 5;
export const CLAIM_DOCUMENT_HINT = 'PDF, JPG, PNG or WEBP';

/** Empty drop zone and chosen-file card share one height, so the form does not jump. */
export const FIXED_HEIGHT_UPLOAD = {
    dropzone: 'h-40 py-0',
    card: 'h-40',
    cardMedia:
        'aspect-auto h-28 [&>img]:object-contain [&>video]:object-contain',
};

/** Keep in sync with App\Enums\ClaimDocumentTypeEnum. */
export const CLAIM_DOCUMENT_TYPES = [
    { value: 'death_certificate', label: 'Death certificate' },
    { value: 'deceased_id', label: "Deceased person's ID" },
    { value: 'relationship_proof', label: 'Proof of family relationship' },
] as const;
