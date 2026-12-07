/**
 * SAMPLE DATA for the Posts tab (board, feed, events) and the conversations
 * you already have when the app first opens. Fictional.
 */
import type { RoleId, TermId } from '../domain/taxonomy';

/** A project ask on the community board (Inthecircle-style board). */
export type BoardPost = {
  id: string;
  authorId: string;
  title: string;
  body: string;
  needs: RoleId[];
  when: string;
  hubId: string;
  terms: TermId;
};

/** A finished collab shared to the feed (Instagram-style). */
export type FeedPost = {
  id: string;
  authorIds: [string, string];
  caption: string;
  likes: number;
  postedAgo: string;
  reelUrl?: string;
};

/** A meetup at a public hub (Inthecircle-style events). */
export type CommunityEvent = {
  id: string;
  title: string;
  when: string;
  hubId: string;
  hostId: string;
  going: number;
  spots: number;
};

export const BOARD_POSTS: BoardPost[] = [
  {
    id: 'p1', authorId: 'c06', title: 'Videographer for a Sarafa night food walk',
    body: '3-hour shoot, 6 reels. I handle the food and talking, you handle the frames.',
    needs: ['videographer'], when: 'Sat, 9:30 pm', hubId: 'sarafa', terms: 'barter',
  },
  {
    id: 'p2', authorId: 'c05', title: 'Dancer for a Kabir bhajan music video',
    body: 'Folk-fusion track, 4 minutes. Looking for a contemporary or folk dancer.',
    needs: ['dancer', 'videographer'], when: 'Next Sunday, morning', hubId: 'tekri', terms: 'skillSwap',
  },
  {
    id: 'p3', authorId: 'c12', title: 'Editor for a weekly campus interview show',
    body: '8 episodes, 60–90 seconds each. Paid per episode, steady work.',
    needs: ['editor'], when: 'Weekly, from Jan', hubId: 'davv', terms: 'paid',
  },
  {
    id: 'p4', authorId: 'c19', title: 'Photographer for a 90-day transformation',
    body: 'One shoot a week at Regional Park, 6:30 am. Before/after portraits.',
    needs: ['photographer'], when: 'Mondays, 6:30 am', hubId: 'regional-park', terms: 'barter',
  },
];

export const FEED_POSTS: FeedPost[] = [
  { id: 'f1', authorIds: ['c06', 'c01'], caption: 'Sarafa after midnight: 6 stalls, 1 night, 0 retakes.', likes: 1240, postedAgo: '2h', reelUrl: 'https://test-videos.co.uk/vids/jellyfish/mp4/h264/360/Jellyfish_360_10s_1MB.mp4' },
  { id: 'f2', authorIds: ['c04', 'c05'], caption: 'Kathak to a Malwa bhajan. Our first collab, shot at Tekri.', likes: 860, postedAgo: '1d' },
  { id: 'f3', authorIds: ['c10', 'c02'], caption: '60-second English lessons, now edited like trailers.', likes: 2310, postedAgo: '3d' },
];

export const EVENTS: CommunityEvent[] = [
  { id: 'e1', title: 'Creator chai meetup', when: 'Sat 14 Dec, 5:00 pm', hubId: 'rajwada', hostId: 'c12', going: 18, spots: 30 },
  { id: 'e2', title: 'Golden-hour photo walk', when: 'Sun 15 Dec, 6:15 am', hubId: 'regional-park', hostId: 'c07', going: 9, spots: 15 },
  { id: 'e3', title: 'Reels editing jam (bring a laptop)', when: 'Wed 18 Dec, 7:00 pm', hubId: 'davv', hostId: 'c02', going: 22, spots: 25 },
];

/** Conversations that already exist on first launch, so Rooms isn't empty. */
export const SEED_CHATS: { creatorId: string; messages: { from: 'me' | 'them'; text: string; minutesAgo: number }[] }[] = [
  {
    creatorId: 'c10',
    messages: [
      { from: 'them', text: 'Hi! Loved your profile. Could you edit a 60-second lesson this week?', minutesAgo: 300 },
      { from: 'me', text: 'Yes! Send me the raw footage.', minutesAgo: 280 },
      { from: 'them', text: 'Uploading tonight. Can we meet at DAVV on Thursday to plan the series?', minutesAgo: 25 },
    ],
  },
  {
    creatorId: 'c17',
    messages: [
      { from: 'me', text: 'Hey Aditya, would you be up for a food B-roll shoot?', minutesAgo: 1440 },
    ],
  },
];
