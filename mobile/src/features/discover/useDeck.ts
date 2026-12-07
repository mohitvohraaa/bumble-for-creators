/**
 * Who is in your Discover deck, in what order.
 *
 * The order comes straight from the matching engine (src/matching): best
 * match first. This hook only removes people you've already swiped on and
 * applies your filters from the Profile tab.
 */
import { SAMPLE_CREATORS } from '@/data/sample-creators';
import { rankCandidates, type Match } from '@/matching/score';
import { useActivity } from '@/state/activity';
import { isDecided } from '@/state/activity-logic';
import { useMe } from '@/state/profile';

export function useDeck(): Match[] {
  const me = useMe();
  const { state } = useActivity();
  const pool = SAMPLE_CREATORS.filter(
    (c) =>
      !isDecided(state, c.id) &&
      !state.declined.includes(c.id) &&
      (!me.preferences.verifiedOnly || c.verificationTier >= 2),
  );
  return rankCandidates(me, pool, { includeRemote: me.preferences.includeOnline });
}
