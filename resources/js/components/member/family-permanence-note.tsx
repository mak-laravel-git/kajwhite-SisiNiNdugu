import { Info } from 'lucide-react';

/** Shown wherever a member enters family information. */
export function FamilyPermanenceNote() {
    return (
        <div className="flex gap-2 rounded-md border border-gold/40 bg-sage/40 p-3 text-sm text-ink/80">
            <Info
                className="mt-0.5 h-4 w-4 flex-shrink-0 text-gold-dark"
                aria-hidden
            />
            <p>
                Family members cannot be deleted once added. Every addition and
                change is recorded and visible to administrators. Please check
                names and relationships carefully.
            </p>
        </div>
    );
}
