/**
 * The building blocks of a creator profile. The swipe card and the full
 * profile screen are both assembled from these, so a change here shows up
 * everywhere.
 *
 * Sections that can be liked (Hinge-style) take an optional `onLike`.
 * The label passed to it is what appears in the chat: "Liked your prompt".
 */
import { View } from 'react-native';

import { PROMPTS, SKILLS } from '@/domain/taxonomy';
import type { Creator, PromptAnswer } from '@/domain/types';
import type { Match } from '@/matching/score';
import { Chip, colors, Divider, Icon, IconButton, ListRow, radius, SectionLabel, space, Text, type IconName } from '@/ui';

import { compactCount, describe, VERIFICATION_LABELS } from './format';
import { VoicePlayer } from './media';

export type OnLike = (section: string) => void;

/** Small round heart used on any likeable section. */
export function LikeButton({ onPress, label }: { onPress: () => void; label: string }) {
  return <IconButton icon="heart" label={`Like ${label}`} size={40} color={colors.accent} background={colors.surfaceRaised} border={colors.line} onPress={onPress} />;
}

function Block({ children, onLike, likeLabel }: { children: React.ReactNode; onLike?: OnLike; likeLabel?: string }) {
  return (
    <View style={{ backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, padding: space.lg, gap: space.md }}>
      {children}
      {onLike && likeLabel && (
        <View style={{ position: 'absolute', right: space.md, bottom: space.md }}>
          <LikeButton label={likeLabel} onPress={() => onLike(likeLabel)} />
        </View>
      )}
    </View>
  );
}

/** "Why you match": the engine's reasons, strongest first. */
export function MatchReasons({ match }: { match: Match }) {
  return (
    <Block>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <SectionLabel>Why you match</SectionLabel>
        <Text variant="caption" color={colors.accent} style={{ fontWeight: '700' }}>
          {match.score}% match
        </Text>
      </View>
      {match.reasons.slice(0, 4).map((r) => (
        <View key={r} style={{ flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' }}>
          <Icon name="check" size={16} color={colors.like} />
          <Text style={{ flex: 1 }}>{r}</Text>
        </View>
      ))}
    </Block>
  );
}

export function PromptCard({ prompt, onLike }: { prompt: PromptAnswer; onLike?: OnLike }) {
  const label = PROMPTS[prompt.promptId].label;
  return (
    <Block onLike={onLike} likeLabel={`“${label}”`}>
      <Text variant="caption" color={colors.inkMuted}>
        {label}
      </Text>
      <Text variant="quote" style={{ paddingRight: onLike ? 44 : 0 }}>
        {prompt.answer}
      </Text>
    </Block>
  );
}

export function VoicePromptCard({ voice, onLike }: { voice: NonNullable<Creator['voice']>; onLike?: OnLike }) {
  return (
    <Block onLike={onLike} likeLabel="voice prompt">
      <Text variant="caption" color={colors.inkMuted}>
        {PROMPTS[voice.promptId].label}
      </Text>
      <View style={{ paddingRight: onLike ? 48 : 0 }}>
        <VoicePlayer uri={voice.uri} seconds={voice.seconds} />
      </View>
    </Block>
  );
}

/** Hinge-style basics: one fact per row. */
export function BasicsList({ creator, band }: { creator: Creator; band?: string }) {
  const rows: { icon: IconName; label: string; value: string }[] = [
    { icon: 'sparkle', label: 'Here for', value: describe.intention(creator) },
    { icon: 'people', label: 'Looking for', value: describe.lookingFor(creator) },
    { icon: 'clock', label: 'Free on', value: describe.availability(creator) },
    { icon: 'language', label: 'Speaks', value: describe.languages(creator) },
    { icon: 'rupee', label: 'Works on', value: describe.terms(creator) },
    { icon: creator.openToOnline ? 'globe' : 'location', label: 'Collabs', value: `${creator.openToOnline ? 'In person or online' : 'In person only'}${band ? ` · ${band}` : ''}` },
  ];
  return (
    <Block>
      <SectionLabel>Basics</SectionLabel>
      <View>
        {rows
          .filter((r) => r.value)
          .map((r, i) => (
            <View key={r.label}>
              {i > 0 && <Divider />}
              <ListRow icon={r.icon} label={r.label} value={r.value} />
            </View>
          ))}
      </View>
    </Block>
  );
}

/** Vampr-style skills and credits. */
export function SkillsAndCredits({ creator, onLike }: { creator: Creator; onLike?: OnLike }) {
  if (creator.skills.length === 0 && creator.credits.length === 0) return null;
  return (
    <Block onLike={creator.credits.length ? onLike : undefined} likeLabel="credits">
      {creator.skills.length > 0 && (
        <>
          <SectionLabel>Skills and tools</SectionLabel>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {creator.skills.map((s) => (
              <Chip key={s} label={SKILLS[s].label} small />
            ))}
          </View>
        </>
      )}
      {creator.credits.length > 0 && (
        <>
          <SectionLabel style={{ marginTop: space.sm }}>Credits</SectionLabel>
          {creator.credits.map((c) => (
            <View key={c.title} style={{ flexDirection: 'row', gap: space.md, alignItems: 'center', paddingRight: onLike ? 48 : 0 }}>
              <View style={{ width: 36, height: 36, borderRadius: radius.sm, backgroundColor: colors.surfaceRaised, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="star" size={16} color={colors.accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text variant="bodyStrong">{c.title}</Text>
                <Text variant="caption" color={colors.inkMuted}>
                  {c.detail}
                </Text>
              </View>
            </View>
          ))}
        </>
      )}
    </Block>
  );
}

/** Reputation as facts, not star ratings. */
export function Stats({ creator }: { creator: Creator }) {
  const items = [
    { value: String(creator.completedCollabs), label: 'collabs done' },
    { value: `${Math.round(creator.responseRate * 100)}%`, label: 'reply rate' },
    ...creator.platforms.map((p) => ({ value: compactCount(p.followers), label: p.kind === 'instagram' ? 'on Instagram' : 'on YouTube' })),
  ];
  return (
    <Block>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <Icon name={creator.verificationTier >= 2 ? 'verified' : 'shield'} size={16} color={creator.verificationTier >= 2 ? colors.like : colors.inkSubtle} />
        <Text variant="caption" color={colors.inkMuted}>
          {VERIFICATION_LABELS[creator.verificationTier]}
        </Text>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xl }}>
        {items.map((i) => (
          <View key={i.label}>
            <Text variant="title">{i.value}</Text>
            <Text variant="caption" color={colors.inkMuted}>
              {i.label}
            </Text>
          </View>
        ))}
      </View>
      {creator.bio ? <Text color={colors.inkMuted}>{creator.bio}</Text> : null}
    </Block>
  );
}

/**
 * Everything below the hero, in the order Hinge interleaves it:
 * a prompt, the basics, another prompt, the work, the facts.
 */
export function ProfileSections({ creator, match, onLike }: { creator: Creator; match?: Match; onLike?: OnLike }) {
  const [first, ...rest] = creator.prompts;
  return (
    <View style={{ gap: space.md }}>
      {match && <MatchReasons match={match} />}
      {first && <PromptCard prompt={first} onLike={onLike} />}
      <BasicsList creator={creator} band={match?.band.label} />
      {creator.voice && <VoicePromptCard voice={creator.voice} onLike={onLike} />}
      {rest.map((p) => (
        <PromptCard key={p.promptId} prompt={p} onLike={onLike} />
      ))}
      <SkillsAndCredits creator={creator} onLike={onLike} />
      <Stats creator={creator} />
    </View>
  );
}
