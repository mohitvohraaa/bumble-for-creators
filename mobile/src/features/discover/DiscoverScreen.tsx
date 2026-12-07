/**
 * Discover tab: swipe through creators, best match first.
 *
 * Swipe right (or tap Collab) to like, left to pass. Tap a heart on any
 * section to like that part with a note. If they already liked you, it's
 * a match and you go straight to the chat (Bumble-style).
 */
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';

import { SAMPLE_CREATORS } from '@/data/sample-creators';
import { RADIUS_OPTIONS_KM } from '@/domain/taxonomy';
import type { Creator } from '@/domain/types';
import { firstName, townName } from '@/features/creator/format';
import type { Match } from '@/matching/score';
import { useActivity } from '@/state/activity';
import { pendingRequests } from '@/state/activity-logic';
import { useMe, useProfile } from '@/state/profile';
import { Button, Chip, ChipGroup, colors, EmptyState, IconButton, radius, Screen, Sheet, space, TAB_BAR_CLEARANCE, TabHeader, Text, ToggleRow } from '@/ui';

import { CreatorSwipeCard } from './CreatorSwipeCard';
import { LikeSheet } from './LikeSheet';
import { SwipeDeck, type SwipeDirection } from './SwipeDeck';
import { useDeck } from './useDeck';

type LikeTarget = { creator: Creator; section: string; swipe: (dir: SwipeDirection) => void };

export function DiscoverScreen() {
  const me = useMe();
  const activity = useActivity();
  const deck = useDeck();
  const requestCount = pendingRequests(activity.state, SAMPLE_CREATORS).length;

  const [likeTarget, setLikeTarget] = useState<LikeTarget | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  // A note written in the LikeSheet, waiting for the card to finish flying off.
  const draft = useRef<{ creatorId: string; section: string; note: string } | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 1800);
    return () => clearTimeout(t);
  }, [toast]);

  const onSwipe = (match: Match, dir: SwipeDirection) => {
    const { creator } = match;
    if (dir === 'left') {
      activity.pass(creator.id);
      return;
    }
    const mine = draft.current?.creatorId === creator.id ? draft.current : null;
    draft.current = null;
    const matched = activity.like(creator, mine ? { section: mine.section, note: mine.note || undefined } : {});
    if (matched) router.push(`/chat/${creator.id}`);
    else setToast(`Like sent to ${firstName(creator.name)}`);
  };

  return (
    <Screen>
      <TabHeader
        title="Discover"
        subtitle={`${deck.length} creator${deck.length === 1 ? '' : 's'} near ${townName(me.townId)}`}
        right={
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <IconButton icon="filter" label="Filters" onPress={() => setFiltersOpen(true)} />
            <View>
              <IconButton icon="bell" label={`${requestCount} people want to work with you`} onPress={() => router.push({ pathname: '/rooms', params: { tab: 'requests' } })} />
              {requestCount > 0 && (
                <View pointerEvents="none" style={{ position: 'absolute', top: -4, right: -4, minWidth: 20, height: 20, borderRadius: 10, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 }}>
                  <Text variant="micro" color={colors.onAccent}>
                    {requestCount}
                  </Text>
                </View>
              )}
            </View>
          </View>
        }
      />

      <View style={{ flex: 1, paddingHorizontal: space.md, paddingTop: 38, paddingBottom: TAB_BAR_CLEARANCE }}>
        <SwipeDeck
          items={deck}
          keyOf={(m) => m.creator.id}
          onSwipe={onSwipe}
          renderCard={(match, controls) => (
            <CreatorSwipeCard match={match} controls={controls} onLike={(section) => setLikeTarget({ creator: match.creator, section, swipe: controls.swipe })} />
          )}
          empty={
            <EmptyState
              icon="sparkle"
              title="You’ve seen everyone nearby"
              body="New creators join every week. Meanwhile, look again at people you passed, or widen your filters."
              action={
                <View style={{ gap: space.sm, alignSelf: 'stretch' }}>
                  <Button label="See passed creators again" icon="refresh" onPress={activity.resetPasses} />
                  <Button label="Widen filters" variant="secondary" icon="filter" onPress={() => setFiltersOpen(true)} />
                </View>
              }
            />
          }
        />
        {toast && (
          <View pointerEvents="none" style={{ position: 'absolute', top: space.md, alignSelf: 'center', backgroundColor: colors.surfaceRaised, borderRadius: radius.pill, paddingHorizontal: space.lg, paddingVertical: space.sm }}>
            <Text variant="caption">{toast}</Text>
          </View>
        )}
      </View>

      <LikeSheet
        target={likeTarget}
        onClose={() => setLikeTarget(null)}
        onSend={(note) => {
          if (!likeTarget) return;
          draft.current = { creatorId: likeTarget.creator.id, section: likeTarget.section, note };
          likeTarget.swipe('right');
          setLikeTarget(null);
        }}
      />
      <FiltersSheet visible={filtersOpen} onClose={() => setFiltersOpen(false)} />
    </Screen>
  );
}

/** Quick filters; the same settings live on the Profile tab. */
function FiltersSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const me = useMe();
  const { update } = useProfile();
  const prefs = me.preferences;
  return (
    <Sheet visible={visible} onClose={onClose} title="Filters" footer={<Button label="Done" onPress={onClose} />}>
      <ChipGroup label="How far">
        {RADIUS_OPTIONS_KM.map((km) => (
          <Chip key={km} label={`${km} km`} selected={me.radiusKm === km} onPress={() => update({ radiusKm: km })} />
        ))}
      </ChipGroup>
      <View>
        <ToggleRow icon="verified" label="Verified creators only" hint="Social linked or selfie verified" value={prefs.verifiedOnly} onChange={(v) => update({ preferences: { ...prefs, verifiedOnly: v } })} />
        <ToggleRow
          icon="globe"
          label="Include online collabs"
          hint={me.openToOnline ? 'Creators further away who also work online' : 'Turn on “open to online” in your profile first'}
          value={prefs.includeOnline}
          onChange={(v) => update({ preferences: { ...prefs, includeOnline: v } })}
        />
      </View>
    </Sheet>
  );
}
