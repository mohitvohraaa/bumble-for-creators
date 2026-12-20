/**
 * The building blocks of a creator profile. The swipe card and the full
 * profile screen are both assembled from these, so a change here shows up
 * everywhere.
 *
 * Sections that can be liked (Hinge-style) take an optional `onLike`.
 * The label passed to it is what appears in the chat: "Liked your photo".
 */
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { AVAILABILITY, PROMPTS, SKILLS } from '@/domain/taxonomy';
import type { Creator, PromptAnswer } from '@/domain/types';
import type { Match, Signal } from '@/matching/score';
import { useMe } from '@/state/profile';
import { Card, Chip, colors, Icon, IconButton, space, Text, type IconName } from '@/ui';

import { compactCount, describe, VERIFICATION_LABELS } from './format';
import { PhotoBlock, ReelTile, VoicePlayer } from './media';

export type OnLike = (section: string) => void;

/** A white disc with a heart: like this one thing. */
function LikeButton({ onPress, label }: { onPress: () => void; label: string }) {
  return <IconButton icon="heart" label={`Like ${label}`} size={54} color={colors.accent} background={colors.bg} onPress={onPress} />;
}

const SIGNAL_ICONS: Record<Signal, IconName> = { role: 'star', distance: 'location', language: 'language', terms: 'repeat', reliability: 'shield' };

/** The engine's strongest reasons, plus the days you are both free. */
function WhyYouFit({ match }: { match: Match }) {
  const me = useMe();
  const days = match.creator.availability.filter((a) => me.availability.includes(a)).map((a) => AVAILABILITY[a].label.toLowerCase());
  const rows: { icon: IconName; text: string }[] = match.reasons.slice(0, 3).map((r) => ({ icon: SIGNAL_ICONS[r.signal], text: r.text }));
  if (days.length) rows.push({ icon: 'calendar', text: `Both free on ${days.slice(0, 2).join(' and ')}` });
  return (
    <Card tint style={{ gap: 13 }}>
      <Text variant="title">Why you two fit</Text>
      {rows.map((r) => (
        <View key={r.text} style={{ flexDirection: 'row', gap: 13, alignItems: 'center' }}>
          <Icon name={r.icon} size={24} color={colors.ink} />
          <Text style={{ flex: 1, fontSize: 18 }}>{r.text}</Text>
        </View>
      ))}
    </Card>
  );
}

/** A card about one thing: small label, big answer, optional heart. */
function Block({ label, children, onLike, likeLabel }: { label?: string; children: ReactNode; onLike?: OnLike; likeLabel?: string }) {
  const heart = onLike && likeLabel;
  return (
    <Card style={{ paddingHorizontal: 22, gap: space.sm, paddingBottom: heart ? 76 : 20 }}>
      {label && <Text color={colors.inkMuted}>{label}</Text>}
      {children}
      {heart && (
        <View style={{ position: 'absolute', right: 14, bottom: 14 }}>
          <LikeButton label={likeLabel} onPress={() => onLike(likeLabel)} />
        </View>
      )}
    </Card>
  );
}

function PromptBlock({ prompt, onLike }: { prompt: PromptAnswer; onLike?: OnLike }) {
  const label = PROMPTS[prompt.promptId].label;
  return (
    <Block label={label} onLike={onLike} likeLabel={`“${label}”`}>
      <Text variant="answer">{prompt.answer}</Text>
    </Block>
  );
}

function Facts({ creator }: { creator: Creator }) {
  const rows: { icon: IconName; label: string; text: string }[] = [
    { icon: 'connect', label: 'Wants to work with', text: describe.lookingFor(creator) },
    { icon: 'heart', label: 'Here for', text: describe.intention(creator) },
    { icon: 'calendar', label: 'Free on', text: describe.availability(creator) },
    { icon: 'language', label: 'Speaks', text: describe.languages(creator) },
    { icon: 'repeat', label: 'Works for', text: describe.terms(creator) },
    { icon: 'globe', label: 'Meets', text: creator.openToOnline ? 'In person or online' : 'In person' },
  ];
  return (
    <Card style={{ gap: space.lg, paddingHorizontal: 22 }}>
      {rows
        .filter((r) => r.text)
        .map((r) => (
          <View key={r.label} style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }} accessible accessibilityLabel={`${r.label}: ${r.text}`}>
            <Icon name={r.icon} color={colors.ink} />
            <View style={{ flex: 1 }}>
              <Text variant="caption" color={colors.inkMuted}>
                {r.label}
              </Text>
              <Text variant="bodyStrong">{r.text}</Text>
            </View>
          </View>
        ))}
    </Card>
  );
}

function Work({ creator, onLike }: { creator: Creator; onLike?: OnLike }) {
  const { skills, credits } = creator;
  if (skills.length === 0 && credits.length === 0) return null;
  return (
    <Block label={credits.length ? 'Past work' : 'Good with'} onLike={credits.length ? onLike : undefined} likeLabel="past work">
      {credits.map((c) => (
        <View key={c.title} style={{ marginBottom: space.xs }}>
          <Text variant="heading">{c.title}</Text>
          {c.detail ? <Text color={colors.inkMuted}>{c.detail}</Text> : null}
        </View>
      ))}
      {skills.length > 0 && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.xs }}>
          {skills.map((s) => (
            <Chip key={s} label={SKILLS[s].label} small />
          ))}
        </View>
      )}
    </Block>
  );
}

/** Reputation as facts, not star ratings. */
function About({ creator }: { creator: Creator }) {
  const items = [
    ...creator.platforms.map((p) => ({ value: compactCount(p.followers), label: `on ${p.kind === 'instagram' ? 'Instagram' : 'YouTube'}` })),
    ...(creator.completedCollabs > 0
      ? [
          { value: String(creator.completedCollabs), label: creator.completedCollabs === 1 ? 'collab done' : 'collabs done' },
          { value: `${Math.round(creator.responseRate * 100)}%`, label: 'replies' },
        ]
      : []),
  ];
  return (
    <Block label={creator.headline}>
      {creator.bio ? <Text style={{ fontSize: 18, lineHeight: 25 }}>{creator.bio}</Text> : null}
      {items.length > 0 && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: space.xl, rowGap: space.sm, marginTop: space.xs }}>
          {items.map((i) => (
            <View key={i.label}>
              <Text variant="title">{i.value}</Text>
              <Text variant="caption" color={colors.inkMuted}>
                {i.label}
              </Text>
            </View>
          ))}
        </View>
      )}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.xs }}>
        <Icon name="shield" size={20} color={colors.inkMuted} />
        <Text color={colors.inkMuted}>{VERIFICATION_LABELS[creator.verificationTier]}</Text>
      </View>
    </Block>
  );
}

/** Everything below the cover photo: reasons, a photo, an answer, the facts, then the rest in turns. */
export function ProfileSections({ creator, match, onLike, mediaEnabled = true }: { creator: Creator; match?: Match; onLike?: OnLike; mediaEnabled?: boolean }) {
  // The cover photo already shows the first answer, so the others come first here.
  const [first, ...others] = creator.prompts;
  const prompts = first ? [...others, first] : [];
  const [, second, ...photos] = creator.photos ?? [];
  const photo = (uri: string) => <PhotoBlock key={uri} uri={uri} corner={onLike && <LikeButton label="photo" onPress={() => onLike('photo')} />} />;
  return (
    <View style={{ gap: space.md }}>
      {match && <WhyYouFit match={match} />}
      {second && photo(second)}
      {prompts.slice(0, 1).map((p) => (
        <PromptBlock key={p.promptId} prompt={p} onLike={onLike} />
      ))}
      <About creator={creator} />
      {photos.slice(0, 1).map(photo)}
      <Facts creator={creator} />
      {creator.voice && (
        <Block label={PROMPTS[creator.voice.promptId].label} onLike={onLike} likeLabel="voice prompt">
          <VoicePlayer uri={creator.voice.uri} seconds={creator.voice.seconds} />
        </Block>
      )}
      <ReelTile creator={creator} enabled={mediaEnabled} corner={onLike && <LikeButton label="reel" onPress={() => onLike('reel')} />} />
      <Work creator={creator} onLike={onLike} />
      {prompts.slice(1).map((p) => (
        <PromptBlock key={p.promptId} prompt={p} onLike={onLike} />
      ))}
      {photos.slice(1).map(photo)}
    </View>
  );
}
