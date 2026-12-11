/** Confirmed membership geography (v3.0): DC, MD, VA only. */
export const DMV_STATES = [
    'District of Columbia',
    'Maryland',
    'Virginia',
] as const;

export type DmvState = (typeof DMV_STATES)[number];

export function isDmvState(value: string): value is DmvState {
    return (DMV_STATES as readonly string[]).includes(value);
}
