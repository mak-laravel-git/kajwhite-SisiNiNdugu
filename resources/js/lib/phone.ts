/**
 * Same rule as App\Support\PhoneNumber: a US number (10 digits, optional 1/+1)
 * or an international number written with + and 8-15 digits.
 */
export function isValidPhone(value: string): boolean {
    const text = value.trim();

    if (!/^\+?[0-9\s().-]+$/.test(text)) {
        return false;
    }

    const digits = text.replace(/\D/g, '');
    const international = text.startsWith('+');

    if (!international || digits.startsWith('1')) {
        const national =
            digits.length === 11 && digits.startsWith('1')
                ? digits.slice(1)
                : digits;

        if (
            national.length === 10 &&
            national[0] >= '2' &&
            national[3] >= '2'
        ) {
            return true;
        }

        if (!international) {
            return false;
        }
    }

    return digits.length >= 8 && digits.length <= 15;
}

export const PHONE_ERROR =
    'Enter a valid phone number, for example +1 202-555-1234.';
export const PHONE_PLACEHOLDER = '+1 202-555-1234';
