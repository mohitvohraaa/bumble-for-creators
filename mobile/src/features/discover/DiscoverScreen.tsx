/**
 * Discover tab: swipe through creators, best match first.
 *
 * Swipe right (or tap Connect) to like, left (or Skip) to pass, Undo brings
 * back the last one you skipped. Tap a heart on any photo or prompt to like
 * that part with a note (Hinge). If they already liked you, it's a match and
 * you're offered the collab space straight away.
 *
 * The chips at the top narrow the deck: everyone, only nearby, or one of
 * the roles you're looking for.
 */
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';

import { SAMPLE_CREATORS } from '@/data/sample-creators';
import { RADIUS_OPTIONS_KM, ROLES, type RoleId } from '@/domain/taxonomy';
import type { Creator } from '@/domain/types';
import { firstName } from '@/features/creator/format';
import type { Match } from '@/matching/score';
import { useActivity } from '@/state/activity';
import { pendingRequests } from '@/state/activity-logic';
import { useMe, useProfile } from '@/state/profile';
import { Button, Chip, ChipGroup, ChipRow, colors, EmptyState, Icon, IconButton, PressableScale, radius, Screen, Sheet, space, TAB_BAR_CLEARANCE, TabHeader, Text, ToggleRow, type IconName } from '@/ui';

import { CreatorSwipeCard } from './CreatorSwipeCard';
import { LikeSheet } from './LikeSheet';
import { MatchModal } from './MatchModal';
import { SwipeDeck, type Swipe, type SwipeDirection } from './SwipeDeck';
import { useDeck } from './useDeck';

type Filter = 'all' | 'nearby' | RoleId;
type LikeTarget = { creator: Creator; section: string };

export function DiscoverScreen() {
  const me = useMe();
  const activity = useActivity();
  const [filter, setFilter] = useState<Filter>('all');
  const deck = useDeck().filter((m) => (filter === 'all' ? true : filter === 'nearby' ? !m.remote : m.creator.roles.includes(filter)));
  const requestCount = pendingRequests(activity.state, SAMPLE_CREATORS).length;

  const [likeTarget, setLikeTarget] = useState<LikeTarget | null>(null);
  const [matchWith, setMatchWith] = useState<Creator | null>(null);
  const [lastSkipped, setLastSkipped] = useState<string | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const swipeTop = useRef<Swipe | null>(null);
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
      setLastSkipped(creator.id);
      return;
    }
    const mine = draft.current?.creatorId === creator.id ? draft.current : null;
    draft.current = null;
    const matched = activity.like(creator, mine ? { section: mine.section, note: mine.note || undefined } : {});
    if (matched) setMatchWith(creator);
    else setToast(`Request sent to ${firstName(creator.name)}`);
  };

  const undo = () => {
    if (!lastSkipped) return;
    activity.undoPass(lastSkipped);
    setLastSkipped(null);
    setFilter('all');
  };

  return (
    <Screen>
      <TabHeader
        title="Discover"
        right={
          <View>
            <IconButton icon="bell" label={`${requestCount} people want to work with you`} onPress={() => router.push({ pathname: '/rooms', params: { tab: 'requests' } })} />
            {requestCount > 0 && (
              <View pointerEvents="none" style={{ position: 'absolute', top: -3, right: -3, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: colors.pass, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}>
                <Text variant="micro" color={colors.onAccent}>
                  {requestCount}
                </Text>
              </View>
            )}
          </View>
        }
      />

      <View style={{ flexDirection: 'row', alignItems: 'center', paddingRight: space.lg }}>
        <View style={{ flex: 1 }}>
          <ChipRow>
            <Chip label="All" icon="grid" selected={filter === 'all'} onPress={() => setFilter('all')} />
            <Chip label="Nearby" icon="near" selected={filter === 'nearby'} onPress={() => setFilter('nearby')} />
            {me.lookingFor.map((r) => (
              <Chip key={r} label={ROLES[r].short} selected={filter === r} onPress={() => setFilter(r)} />
            ))}
          </ChipRow>
        </View>
        <IconButton icon="filter" label="Filters" onPress={() => setFiltersOpen(true)} />
      </View>

      <View style={{ flex: 1, paddingHorizontal: space.md, paddingTop: space.md, paddingBottom: TAB_BAR_CLEARANCE }}>
        <SwipeDeck
          items={deck}
          keyOf={(m) => m.creator.id}
          onSwipe={onSwipe}
          swipeRef={swipeTop}
          renderCard={(match, controls) => <CreatorSwipeCard match={match} controls={controls} onLike={(section) => setLikeTarget({ creator: match.creator, section })} />}
          empty={
            <EmptyState
              icon="sparkle"
              title={filter === 'all' ? 'You’ve seen everyone nearby' : 'No one left in this filter'}
              body={filter === 'all' ? 'New creators join every week. Meanwhile, look again at people you skipped, or widen your filters.' : 'Try another chip, or look at everyone.'}
              action={
                <View style={{ gap: space.sm, alignSelf: 'stretch' }}>
                  {filter === 'all' ? (
                    <Button label="See skipped creators again" icon="refresh" onPress={activity.resetPasses} />
                  ) : (
                    <Button label="Show everyone" icon="grid" onPress={() => setFilter('all')} />
                  )}
                  <Button label="Widen filters" variant="secondary" icon="filter" onPress={() => setFiltersOpen(true)} />
                </View>
              }
            />
          }
        />
        {deck.length > 0 && (
          <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end', gap: space.xl, paddingTop: space.md }}>
            <Action kind="undo" disabled={!lastSkipped} onPress={undo} />
            <Action kind="skip" onPress={() => swipeTop.current?.('left')} />
            <Action kind="connect" onPress={() => swipeTop.current?.('right')} />
          </View>
        )}
        {toast && (
          <View pointerEvents="none" style={{ position: 'absolute', bottom: TAB_BAR_CLEARANCE + 104, alignSelf: 'center', backgroundColor: colors.surfaceRaised, borderRadius: radius.pill, paddingHorizontal: space.lg, paddingVertical: space.sm }}>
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
          swipeTop.current?.('right');
          setLikeTarget(null);
        }}
      />
      <MatchModal
        creator={matchWith}
        onClose={() => setMatchWith(null)}
        onOpen={() => {
          const id = matchWith?.id;
          setMatchWith(null);
          if (id) router.push(`/chat/${id}`);
        }}
      />
      <FiltersSheet visible={filtersOpen} onClose={() => setFiltersOpen(false)} />
    </Screen>
  );
}

const ACTIONS: Record<'undo' | 'skip' | 'connect', { icon: IconName; label: string; size: number; color: string; background: string; border?: string }> = {
  undo: { icon: 'undo', label: 'Undo', size: 52, color: colors.undo, background: colors.surface, border: colors.undo },
  skip: { icon: 'close', label: 'Skip', size: 52, color: colors.ink, background: colors.surfaceAlt },
  connect: { icon: 'connect', label: 'Connect', size: 62, color: colors.onAccent, background: colors.like },
};

/** Inthecircle's round buttons under the card, each with its name. */
function Action({ kind, onPress, disabled }: { kind: keyof typeof ACTIONS; onPress: () => void; disabled?: boolean }) {
  const a = ACTIONS[kind];
  return (
    <PressableScale accessibilityRole="button" accessibilityLabel={a.label} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} scaleTo={0.88} style={{ alignItems: 'center', gap: 6, opacity: disabled ? 0.35 : 1 }}>
      <View style={{ width: a.size, height: a.size, borderRadius: a.size / 2, backgroundColor: a.background, borderWidth: a.border ? 1.5 : 0, borderColor: a.border, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={a.icon} size={a.size * 0.42} color={a.color} />
      </View>
      <Text variant="micro" color={kind === 'skip' ? colors.inkMuted : a.color === colors.onAccent ? colors.like : a.color}>
        {a.label}
      </Text>
    </PressableScale>
  );
}

/** Quick filters; the same settings live on the Profile tab. */
function FiltersSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const me = useMe();
  const { update } = useProfile();
  const prefs = me.preferences;
  return (
    <Sheet visible={visible} onClose={onClose} title="Filters" footer={<Button label="Apply filters" onPress={onClose} />}>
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
