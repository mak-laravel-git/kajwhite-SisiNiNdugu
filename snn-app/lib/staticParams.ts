// Helper for static export — provides known IDs for dynamic route pre-generation
import { INITIAL_DATA } from "./mockData";

export function getAllIds() {
  return {
    campaigns: INITIAL_DATA.campaigns.map((c) => ({ id: c.id })),
    announcements: INITIAL_DATA.announcements.map((a) => ({ id: a.id })),
    applications: INITIAL_DATA.members.map((m) => ({ id: m.id })),
    members: INITIAL_DATA.members.map((m) => ({ id: m.id })),
    claims: INITIAL_DATA.claims.map((c) => ({ id: c.id })),
    contributions: INITIAL_DATA.contributions.map((c) => ({ id: c.id })),
    joiningFees: INITIAL_DATA.joiningFees.map((j) => ({ id: j.id })),
    distributions: INITIAL_DATA.distributions.map((d) => ({ id: d.id })),
    receipts: INITIAL_DATA.receipts.map((r) => ({ id: r.id })),
    testimonials: INITIAL_DATA.testimonials.map((t) => ({ id: t.id })),
    contactMessages: INITIAL_DATA.contactMessages.map((m) => ({ id: m.id })),
  };
}
