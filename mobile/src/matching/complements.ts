/**
 * Complementary-role matrix: how much a creator with role A gains from
 * working with someone with role B (0 to 1).
 *
 * This is data, not code: product people can tune these numbers, and later
 * we can learn them from which collaborations actually get completed.
 */
import type { RoleId } from '../domain/taxonomy';

type Matrix = Partial<Record<RoleId, Partial<Record<RoleId, number>>>>;

export const COMPLEMENTS: Matrix = {
  host: { videographer: 0.9, editor: 0.8, photographer: 0.6, food: 0.5, musician: 0.4, fashion: 0.4, educator: 0.4, dancer: 0.3, fitness: 0.3 },
  videographer: { host: 0.9, dancer: 0.8, musician: 0.8, fashion: 0.7, food: 0.7, fitness: 0.7, editor: 0.6, educator: 0.5, photographer: 0.4 },
  photographer: { fashion: 0.9, food: 0.7, dancer: 0.6, fitness: 0.6, host: 0.5, musician: 0.5, editor: 0.4, videographer: 0.4 },
  editor: { videographer: 0.8, host: 0.7, musician: 0.5, educator: 0.5, dancer: 0.4, food: 0.4, fashion: 0.4, fitness: 0.4, photographer: 0.3 },
  musician: { dancer: 0.9, videographer: 0.8, photographer: 0.5, editor: 0.5, host: 0.4 },
  dancer: { musician: 0.9, videographer: 0.8, photographer: 0.6, fashion: 0.5, fitness: 0.5 },
  educator: { videographer: 0.7, editor: 0.7, host: 0.5 },
  food: { videographer: 0.8, photographer: 0.8, host: 0.6, editor: 0.5 },
  fashion: { photographer: 0.9, videographer: 0.8, dancer: 0.5, editor: 0.4 },
  fitness: { videographer: 0.8, photographer: 0.7, dancer: 0.5, food: 0.4, editor: 0.4 },
};

/** Two creators with the same role can still collaborate, just less often. */
export const SAME_ROLE = 0.25;
/** Any pair not listed in the matrix. */
export const UNLISTED = 0.15;

export function complementStrength(mine: RoleId, theirs: RoleId): number {
  if (mine === theirs) return SAME_ROLE;
  return COMPLEMENTS[mine]?.[theirs] ?? UNLISTED;
}

/** Best roles to suggest during onboarding for someone with these roles. */
export function suggestPartnerRoles(roles: RoleId[], limit = 3): RoleId[] {
  const totals = new Map<RoleId, number>();
  for (const mine of roles) {
    for (const [theirs, strength] of Object.entries(COMPLEMENTS[mine] ?? {}) as [RoleId, number][]) {
      if (roles.includes(theirs)) continue;
      totals.set(theirs, Math.max(totals.get(theirs) ?? 0, strength));
    }
  }
  return [...totals.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([role]) => role);
}
