/**
 * SAMPLE DATA for the Board tab (projects and events). Fictional. Photos are
 * free Unsplash pictures (unsplash.com/license).
 */
import type { RoleId, TermId } from '../domain/taxonomy';
import { getCreator, sampleId } from './sample-creators';

type Post = {
  id: string;
  title: string;
  photo: string;
  date: Date;
  /** Time of day, or how often. */
  when: string;
  hubId: string;
  /** Who posted it or hosts it. */
  authorId: string;
};

/** Someone is looking for people to make something with. */
export type Project = Post & { kind: 'project'; body: string; needs: RoleId[]; terms: TermId };

/** A meetup at a public hub. */
export type CommunityEvent = Post & { kind: 'event'; going: number; spots: number };

export type BoardPost = Project | CommunityEvent;

/** The next such weekday (0 = Sunday), so the samples never look out of date. */
function next(weekday: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + (((weekday - d.getDay() + 7) % 7) || 7));
  return d;
}

const photoOf = (person: number, n: number) => getCreator(sampleId(person))!.photos![n];

export const BOARD_POSTS: BoardPost[] = [
  { kind: 'project', id: 'p1', authorId: sampleId(6), title: 'Sarafa night food walk', body: 'Three hours, six reels. I do the talking, you shoot.', needs: ['videographer'], photo: photoOf(6, 1), date: next(6), when: '9:30 pm', hubId: 'sarafa', terms: 'barter' },
  { kind: 'event', id: 'e1', authorId: sampleId(12), title: 'Creator chai meetup', photo: photoOf(12, 1), date: next(6), when: '5 pm', hubId: 'rajwada', going: 18, spots: 30 },
  { kind: 'project', id: 'p2', authorId: sampleId(5), title: 'Kabir bhajan music video', body: 'Folk-fusion track, four minutes. Contemporary or folk, both work.', needs: ['dancer', 'videographer'], photo: photoOf(5, 1), date: next(0), when: '7 am', hubId: 'tekri', terms: 'skillSwap' },
  { kind: 'project', id: 'p3', authorId: sampleId(12), title: 'Campus interview show', body: 'Eight episodes, about a minute each. Paid per episode.', needs: ['editor'], photo: photoOf(10, 1), date: next(1), when: 'Every week', hubId: 'davv', terms: 'paid' },
  { kind: 'event', id: 'e2', authorId: sampleId(7), title: 'Golden-hour photo walk', photo: photoOf(7, 1), date: next(0), when: '6:15 am', hubId: 'regional-park', going: 9, spots: 15 },
  { kind: 'project', id: 'p4', authorId: sampleId(19), title: '90 days of training, in photos', body: 'One short shoot a week, before work.', needs: ['photographer'], photo: photoOf(19, 1), date: next(1), when: 'Mondays, 6:30 am', hubId: 'regional-park', terms: 'barter' },
  { kind: 'event', id: 'e3', authorId: sampleId(2), title: 'Reels editing jam', photo: photoOf(2, 1), date: next(3), when: '7 pm, bring a laptop', hubId: 'davv', going: 22, spots: 25 },
];
