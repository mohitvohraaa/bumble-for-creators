/**
 * The building blocks of a creator profile. The swipe card and the full
 * profile screen are both assembled from these, so a change here shows up
 * everywhere.
 *
 * Sections that can be liked (Hinge-style) take an optional `onLike`.
 * The label passed to it is what appears in the chat: "Liked your photo".
 */
import { View } from 'react-native';

import { PROMPTS, SKILLS } from '@/domain/taxonomy';
import type { Creator, PromptAnswer } from '@/domain/types';
import type { Match } from '@/matching/score';
import { Card, Chip, colors, Divider, Icon, ListRow, PressableScale, radius, space, Text, type IconName } from '@/ui';

import { compactCount, describe, VERIFICATION_LABELS } from './format';
import { PhotoBlock, ReelTile, VoicePlayer } from './media';

export type OnLike = (section: string) => void;

/** Hinge's heart: a white disc you tap to like this one thing. */
export function LikeButton({ onPress, label }: { onPress: () => void; label: string }) {
  return (
    <PressableScale accessibilityRole="button" accessibilityLabel={`Like ${label}`} onPress={onPress} hitSlop={8} scaleTo={0.88} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name="heart" size={20} color={colors.accent} />
    </PressableScale>
  );
}

function Block({ children, onLike, likeLabel }: { children: React.ReactNode; onLike?: OnLike; likeLabel?: string }) {
  return (
    <Card style={{ padding: space.lg + 2, gap: space.md }}>
      {children}
      {onLike && likeLabel && (
        <View style={{ position: 'absolute', right: space.md, bottom: space.md }}>
          <LikeButton label={likeLabel} onPress={() => onLike(likeLabel)} />
        </View>
      )}
    </Card>
  );
}

/** "Why you match": the engine's reasons, strongest first. */
export function MatchReasons({ match }: { match: Match }) {
  return (
    <Block>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text variant="heading">Why you match</Text>
        <Text variant="bodyStrong" color={colors.like}>
          {match.score}%
        </Text>
      </View>
      {match.reasons.slice(0, 4).map((r) => (
        <View key={r} style={{ flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' }}>
          <Icon name="checkCircle" size={16} color={colors.like} />
          <Text style={{ flex: 1 }} color={colors.inkMuted}>
            {r}
          </Text>
        </View>
      ))}
    </Block>
  );
}

/** Hinge prompt: the question small, the answer big. */
export function PromptCard({ prompt, onLike }: { prompt: PromptAnswer; onLike?: OnLike }) {
  const label = PROMPTS[prompt.promptId].label;
  return (
    <Block onLike={onLike} likeLabel={`“${label}”`}>
      <Text variant="bodyStrong" color={colors.inkMuted}>
        {label}
      </Text>
      <Text variant="quote" style={{ paddingRight: onLike ? 44 : 0, paddingBottom: onLike ? space.lg : 0 }}>
        {prompt.answer}
      </Text>
    </Block>
  );
}

export function VoicePromptCard({ voice, onLike }: { voice: NonNullable<Creator['voice']>; onLike?: OnLike }) {
  return (
    <Block onLike={onLike} likeLabel="voice prompt">
      <Text variant="bodyStrong" color={colors.inkMuted}>
        {PROMPTS[voice.promptId].label}
      </Text>
      <View style={{ paddingRight: onLike ? 52 : 0 }}>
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
    { icon: creator.openToOnline ? 'globe' : 'location', label: 'Collabs', value: `${creator.openToOnline ? 'In person or online' : 'In person only'}${band ? `, ${band.toLowerCase()}` : ''}` },
  ];
  return (
    <Block>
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
          <Text variant="heading">Skills and tools</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {creator.skills.map((s) => (
              <Chip key={s} label={SKILLS[s].label} small />
            ))}
          </View>
        </>
      )}
      {creator.credits.length > 0 && (
        <>
          <Text variant="heading" style={{ marginTop: space.sm }}>
            Credits
          </Text>
          {creator.credits.map((c) => (
            <View key={c.title} style={{ flexDirection: 'row', gap: space.md, alignItems: 'center', paddingRight: onLike ? 52 : 0 }}>
              <View style={{ width: 40, height: 40, borderRadius: radius.sm, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="star" size={17} color={colors.accent} />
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
    { value: String(creator.completedCollabs), label: 'Collabs done' },
    { value: `${Math.round(creator.responseRate * 100)}%`, label: 'Reply rate' },
    ...creator.platforms.map((p) => ({ value: compactCount(p.followers), label: p.kind === 'instagram' ? 'Instagram' : 'YouTube' })),
  ];
  return (
    <Block>
      {creator.bio ? <Text color={colors.inkMuted}>{creator.bio}</Text> : null}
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
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <Icon name={creator.verificationTier >= 2 ? 'verified' : 'shield'} size={16} color={creator.verificationTier >= 2 ? colors.accent : colors.inkSubtle} />
        <Text variant="caption" color={colors.inkMuted}>
          {VERIFICATION_LABELS[creator.verificationTier]}
        </Text>
      </View>
    </Block>
  );
}

/**
 * Everything below the cover photo, interleaved the way Hinge does it:
 * a prompt, a photo, the basics, another prompt, another photo, the work.
 */
export function ProfileSections({ creator, match, onLike, mediaEnabled = true }: { creator: Creator; match?: Match; onLike?: OnLike; mediaEnabled?: boolean }) {
  const [first, ...rest] = creator.prompts;
  const [, photo2, photo3] = creator.photos ?? [];
  const heart = (section: string) => onLike && <LikeButton label={section} onPress={() => onLike(section)} />;
  return (
    <View style={{ gap: space.md }}>
      {match && <MatchReasons match={match} />}
      {first && <PromptCard prompt={first} onLike={onLike} />}
      {photo2 && <PhotoBlock uri={photo2} corner={heart('photo')} />}
      <BasicsList creator={creator} band={match?.band.label} />
      {creator.voice && <VoicePromptCard voice={creator.voice} onLike={onLike} />}
      {rest.map((p) => (
        <PromptCard key={p.promptId} prompt={p} onLike={onLike} />
      ))}
      {photo3 && <PhotoBlock uri={photo3} corner={heart('photo')} />}
      <ReelTile creator={creator} enabled={mediaEnabled} corner={heart('reel')} />
      <SkillsAndCredits creator={creator} onLike={onLike} />
      <Stats creator={creator} />
    </View>
  );
}
