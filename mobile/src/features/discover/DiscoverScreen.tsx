/**
 * Discover tab: swipe through creators, best match first.
 *
 * Swipe right (or tap Connect) to like, left (or X) to pass, Undo brings
 * back the last one you skipped. Tap a heart on any photo or answer to like
 * that part with a note (Hinge). If they already liked you, it's a match.
 */
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';

import { errorMessage } from '@/api/messages';
import type { Creator } from '@/domain/types';
import { firstName } from '@/features/creator/format';
import { coverPhoto } from '@/features/creator/media';
import type { Match } from '@/matching/score';
import { useActivity } from '@/state/activity';
import { useDiscover } from '@/state/discover';
import { Avatar, Button, colors, EmptyState, IconButton, Logo, radius, Screen, space, TabHeader, Text } from '@/ui';

import { CreatorSwipeCard } from './CreatorSwipeCard';
import { FiltersModal } from './FiltersModal';
import { LikeSheet } from './LikeSheet';
import { MatchModal } from './MatchModal';
import { SwipeDeck, type Swipe, type SwipeDirection } from './SwipeDeck';

type LikeTarget = { creator: Creator; section: string };

export function DiscoverScreen() {
  const activity = useActivity();
  const discover = useDiscover();
  const { deck, roles, setRoles } = discover;

  const [likeTarget, setLikeTarget] = useState<LikeTarget | null>(null);
  const [matchWith, setMatchWith] = useState<Creator | null>(null);
  const [lastSkipped, setLastSkipped] = useState<string | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  /** Whose profile is scrolled open: their name replaces the logo. */
  const [reading, setReading] = useState<Creator | null>(null);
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
    setReading(null);
    if (dir === 'left') {
      activity.pass(creator.id);
      setLastSkipped(creator.id);
      return;
    }
    const mine = draft.current?.creatorId === creator.id ? draft.current : null;
    draft.current = null;
    const matched = activity.like(creator, mine ? { section: mine.section, note: mine.note || undefined } : {});
    if (matched) setMatchWith(creator);
    else setToast(`${firstName(creator.name)} will see that you like them`);
  };

  const undo = () => {
    if (!lastSkipped) return;
    activity.undoPass(lastSkipped);
    setLastSkipped(null);
    setRoles([]);
  };

  return (
    <Screen>
      <TabHeader
        title={
          reading ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Avatar name={reading.name} photo={coverPhoto(reading)} size={42} />
              <Text variant="title" numberOfLines={1} style={{ flex: 1 }}>
                {firstName(reading.name)}
              </Text>
            </View>
          ) : (
            <Logo size={26} />
          )
        }
        right={
          <>
            <IconButton icon="undo" label="Bring back the last one" disabled={!lastSkipped} onPress={undo} />
            <IconButton icon="filter" label="Filters" onPress={() => setFiltersOpen(true)} />
          </>
        }
      />

      <View style={{ flex: 1, paddingHorizontal: space.md, paddingBottom: space.md }}>
        <SwipeDeck
          items={deck}
          keyOf={(m) => m.creator.id}
          onSwipe={onSwipe}
          swipeRef={swipeTop}
          renderCard={(match, controls) => (
            <CreatorSwipeCard match={match} controls={controls} onLike={(section) => setLikeTarget({ creator: match.creator, section })} onSwipe={(dir) => swipeTop.current?.(dir)} onReading={(on) => setReading(on ? match.creator : null)} />
          )}
          empty={
            !discover.loaded ? (
              <EmptyState icon="people" title="Finding people near you" body="One moment." />
            ) : discover.error ? (
              <EmptyState icon="refresh" title="Couldn’t load people" body={errorMessage(discover.error)} action={<Button label="Try again" onPress={discover.refresh} />} />
            ) : roles.length > 0 ? (
              <EmptyState icon="filter" title="Nobody left with these filters" body="Look at everyone, or search further away." action={<Button label="Show everyone" onPress={() => setRoles([])} />} />
            ) : (
              <EmptyState
                icon="people"
                title="You’ve seen everyone nearby"
                body="New people join every week. Until then, search further away or look again at people you skipped."
                action={
                  <View style={{ gap: space.sm, alignSelf: 'stretch' }}>
                    <Button label="Search further away" onPress={() => setFiltersOpen(true)} />
                    <Button label="See skipped people again" variant="tint" onPress={activity.resetPasses} />
                  </View>
                }
              />
            )
          }
        />
        {toast && (
          <View pointerEvents="none" accessibilityLiveRegion="polite" style={{ position: 'absolute', top: space.lg, alignSelf: 'center', backgroundColor: colors.ink, borderRadius: radius.pill, paddingHorizontal: 18, paddingVertical: 10 }}>
            <Text variant="bodyStrong" color={colors.onAccent}>
              {toast}
            </Text>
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
        onChat={(id) => {
          setMatchWith(null);
          router.push(`/chat/${id}`);
        }}
      />
      <FiltersModal visible={filtersOpen} onClose={() => setFiltersOpen(false)} />
    </Screen>
  );
}
