/**
 * Made-up people for development, so Discover has someone to show.
 *
 * 20 are handwritten (shared with the app's sample Board), 40 are put together
 * below from a fixed random seed, so everyone who runs the seed gets the same
 * 60 people. Photos are free Unsplash pictures (unsplash.com/license); the
 * people in them are not these creators.
 */
import { eq, inArray, sql } from 'drizzle-orm';

import { SAMPLE_CREATORS, sampleId } from '../../../mobile/src/data/sample-creators.ts';
import { getPlace } from '../../../mobile/src/domain/places.ts';
import type { RoleId, SkillId } from '../../../mobile/src/domain/taxonomy.ts';
import type { IncomingLike } from '../../../mobile/src/domain/types.ts';
import { suggestPartnerRoles } from '../../../mobile/src/matching/complements.ts';
import { ProfileFields, type ProfileInput } from '../modules/profiles/validation.ts';
import { AVAILABILITY_IDS, INTENTION_IDS, ROLE_IDS } from '../vocab.ts';
import type { Db } from './client.ts';
import { type Platform, profiles, swipes, users } from './schema.ts';

const WOMEN: [name: string, ...photoIds: string[]][] = [
  ['Ishita Sharma', '1761125135357-99cbe52a6271'],
  ['Neha Kushwaha', '1725033489648-a819750348eb'],
  ['Priyanka Dubey', '1669659033487-203d254e35a4'],
  ['Simran Kaur', '1781674432544-56815d67eec3'],
  ['Aditi Kulkarni', '1654764745889-92b1a9f3a546'],
  ['Tanvi Mehta', '1776409677550-3392e23dbf97'],
  ['Ayesha Ansari', '1706943262459-3ef6ce03305c'],
  ['Riya Thakur', '1624610806209-82a4cbb4339a', '1624610260135-8b3504b3ea27'],
  ['Madhuri Nagar', '1628620835051-8f40f48c928d'],
  ['Komal Parmar', '1678855904567-d9e73fa2e01d'],
  ['Sneha Tiwari', '1639591903821-9b5e38f97bbd'],
  ['Lina Rai', '1652520046203-fa38ed615701'],
  ['Pallavi Saxena', '1622782045716-a05bcc4f5ae8'],
  ['Bhavna Chauhan', '1618559850638-2aed8a8e8cdc'],
  ['Shruti Vyas', '1747264465820-87d6c1a0692c', '1747265172132-92ba7dc42127'],
  ['Megha Rajput', '1618560550792-7f042c3f5611'],
  ['Divya Nair', '1764740128390-4196892b3f61'],
  ['Anjali Mishra', '1708534419572-6e6614a53ca1'],
  ['Kritika Soni', '1689580298851-d4482a124290'],
  ['Roshni Gupta', '1607189200597-4d0923ef98c6'],
];

const MEN: [name: string, ...photoIds: string[]][] = [
  ['Arjun Solanki', '1596604820148-da737958af16'],
  ['Yash Bundela', '1724225618359-a1d2763326f9'],
  ['Dev Trivedi', '1727278465739-b3b5266e18de'],
  ['Faizan Khan', '1610295841613-442b448da5b7'],
  ['Nikhil Carpenter', '1625327009034-039a65fa3153'],
  ['Sahil Yadav', '1637651808680-d054b0744fe8'],
  ['Rehan Qazi', '1644966486873-39171635ab43'],
  ['Mayank Dangi', '1782323709687-43675cbddd46'],
  ['Omkar Patil', '1771165577125-3a8300f28ba3'],
  ['Siddharth Jain', '1761435756843-0ca5f4ff1d59'],
  ['Lokesh Panwar', '1747373354116-671ba01db71b'],
  ['Kunal Bhadoria', '1761126086756-b3cd2a7dd144'],
  ['Ayaan Sheikh', '1707120275127-32eff2189c66', '1707120092755-20beca9ac390'],
  ['Gaurav Rathod', '1582711404110-8f94382f4dcd'],
  ['Pranav Choudhary', '1663194815427-d4d011fa6e29'],
  ['Vishal Gurjar', '1639329536872-f662dd55529b'],
  ['Rajesh Malviya', '1722667499667-723883166a5a'],
  ['Akash Verma', '1701148998469-5d08ee15fa04'],
  ['Hemant Joshi', '1727312413225-61d74356508f'],
  ['Shubham Tomar', '1657636530902-7c565bb01ab0', '1657636530081-c2f2e3f4b593'],
];

/** Four people per role. `{town}` becomes the person's own town. */
const STORIES: Record<RoleId, { skills: SkillId[]; people: { headline: string; bio: string; pitch: string }[] }> = {
  host: {
    skills: ['anchoring', 'script', 'phoneFilm'],
    people: [
      { headline: 'Asks strangers one good question', bio: 'Street interviews in {town}. I talk, you shoot, we post the same night.', pitch: 'puts a mic in front of people nobody interviews.' },
      { headline: 'Hosts shop tours for local brands', bio: 'I turn a small shop into a 45-second story. Six shops in {town} so far.', pitch: 'makes a tailor or a halwai the hero.' },
      { headline: 'Cricket talk, no jargon', bio: 'Match-day reactions with people at tea stalls around {town}.', pitch: 'covers one gully tournament like it is the final.' },
      { headline: 'Podcast host looking for a crew', bio: 'Long chats with first-generation business owners. Need help making it look good.', pitch: 'turns a one-hour chat into five sharp clips.' },
    ],
  },
  videographer: {
    skills: ['gimbal', 'dslr', 'lighting', 'resolve'],
    people: [
      { headline: 'One-take walkthrough videos', bio: 'I plan a single long shot and rehearse until it works. Based in {town}.', pitch: 'can only be shot in one take.' },
      { headline: 'Wedding shooter, reels on weekdays', bio: 'Weddings pay the bills. I want to shoot music and dance in {town}.', pitch: 'lets me shoot something other than a mandap.' },
      { headline: 'Shoots on a phone, looks like film', bio: 'iPhone, one lens, window light. No big crew needed.', pitch: 'costs under 500 rupees to make.' },
      { headline: 'Night shoots and neon', bio: 'Low light is my thing. I know every lit corner of {town}.', pitch: 'starts after 9 pm.' },
    ],
  },
  photographer: {
    skills: ['dslr', 'lightroom', 'lighting'],
    people: [
      { headline: 'Portraits in old-city light', bio: 'Morning portraits in the old lanes of {town}. Edits back in two days.', pitch: 'uses one lane and one hour of light.' },
      { headline: 'Product photos for small brands', bio: 'Clean photos for pickles, jewellery and handloom on a table-top setup.', pitch: 'makes a 50-rupee product look like 500.' },
      { headline: 'Festival and crowd photography', bio: 'Garba, Gair, melas. I get close without getting in the way.', pitch: 'follows one person through a whole festival.' },
      { headline: 'Learning fashion photography', bio: 'Two years of street photos, now learning to direct people. Free shoots in {town}.', pitch: 'builds a portfolio for both of us.' },
    ],
  },
  editor: {
    skills: ['capcut', 'premiere', 'thumbnails'],
    people: [
      { headline: 'Cuts that hold the first 3 seconds', bio: 'I edit for watch time. Send raw clips, get two versions back.', pitch: 'tests two openings on the same video.' },
      { headline: 'Captions that people actually read', bio: 'Hindi and English captions, sound design, light motion graphics.', pitch: 'works with the sound off.' },
      { headline: 'Long videos into short clips', bio: 'Podcasts and lectures into ten clips a week. Works online.', pitch: 'has one hour of footage nobody has cut yet.' },
      { headline: 'Colour grading for food and travel', bio: 'DaVinci Resolve, warm tones, no orange skin. From {town}.', pitch: 'was shot flat and needs a mood.' },
    ],
  },
  musician: {
    skills: ['singing', 'guitar', 'production', 'sound'],
    people: [
      { headline: 'Writes Hindi songs on guitar', bio: 'Forty songs in my notes app, three released. Looking for visuals.', pitch: 'needs an original song, not a trending one.' },
      { headline: 'Dhol player for live sets', bio: 'Weddings, garba, stage. I want to record with dancers from {town}.', pitch: 'puts a live dhol in a quiet place.' },
      { headline: 'Lo-fi beats from old film songs', bio: 'I make beats at home and need faces and stories to go with them.', pitch: 'starts from a sound, not a script.' },
      { headline: 'Classical voice, modern covers', bio: 'Twelve years of training. Short covers recorded at home in {town}.', pitch: 'mixes a raag with something from this year.' },
    ],
  },
  dancer: {
    skills: ['choreo', 'styling'],
    people: [
      { headline: 'Hip-hop in unusual places', bio: 'Rooftops, bus stands, markets. Need someone quick with a camera in {town}.', pitch: 'we can finish before the crowd comes.' },
      { headline: 'Bharatanatyam for short video', bio: 'Trained dancer learning to fit a story in 30 seconds.', pitch: 'tells one mythology story in three shots.' },
      { headline: 'Teaches wedding dance steps', bio: 'Easy steps for people who say they cannot dance. Batches in {town}.', pitch: 'gets a whole family dancing.' },
      { headline: 'Freestyle and popping', bio: 'Battle dancer. I want to make cleaner videos with better sound.', pitch: 'is one song, one light, one dancer.' },
    ],
  },
  educator: {
    skills: ['script', 'anchoring', 'phoneFilm'],
    people: [
      { headline: 'Maths tricks for exam season', bio: 'I teach SSC and railway aspirants in {town}. Going online this year.', pitch: 'explains one hard question in 60 seconds.' },
      { headline: 'Explains money in simple Hindi', bio: 'UPI safety, bank forms, first salary. No stock tips.', pitch: 'saves someone from a scam.' },
      { headline: 'Science with kitchen things', bio: 'School teacher. Small experiments kids can repeat at home.', pitch: 'uses only things already in the kitchen.' },
      { headline: 'Career talks for first-gen students', bio: 'I interview people about how they got their job. Need an editor.', pitch: 'shows a job nobody in {town} talks about.' },
    ],
  },
  food: {
    skills: ['cooking', 'phoneFilm', 'anchoring'],
    people: [
      { headline: 'Poha reviews, very serious ones', bio: 'I have tried 60 poha stalls near {town}. The list is long.', pitch: 'ranks something people fight about.' },
      { headline: 'Grandmother recipes, written down', bio: 'Recording family recipes before they are lost. Slow, quiet videos.', pitch: 'starts with "my grandmother used to make".' },
      { headline: 'Hostel cooking with one kettle', bio: 'Cheap food for students. Everything under 60 rupees.', pitch: 'fits in a hostel room.' },
      { headline: 'Bakes at home, sells on weekends', bio: 'Home baker in {town}. I need better photos than my phone takes.', pitch: 'ends with us eating the props.' },
    ],
  },
  fashion: {
    skills: ['styling', 'makeup'],
    people: [
      { headline: 'One kurta, five outfits', bio: 'Styling what you already own. Shoots around {town} on weekends.', pitch: 'needs no new clothes.' },
      { headline: 'Bridal makeup, real skin', bio: 'Makeup artist. Want to film full transformations with good light.', pitch: 'shows the skin before and after, honestly.' },
      { headline: 'Streetwear from local tailors', bio: 'I design it, a tailor in {town} stitches it, we shoot it.', pitch: 'gives the tailor a credit too.' },
      { headline: 'Sarees for people who wear sneakers', bio: 'New ways to drape old sarees. Looking for a photographer.', pitch: 'takes a saree somewhere it never goes.' },
    ],
  },
  fitness: {
    skills: ['phoneFilm', 'anchoring'],
    people: [
      { headline: 'Running club, 6 am', bio: 'We are 14 people running in {town} three times a week. Come film us.', pitch: 'makes someone put on their shoes.' },
      { headline: 'Yoga for desk backs', bio: 'Ten-minute routines for people who sit all day.', pitch: 'can be done in office clothes.' },
      { headline: 'Kabaddi drills and skills', bio: 'State-level player. I want slow-motion breakdowns of real moves.', pitch: 'makes kabaddi look as good as football.' },
      { headline: 'Lost 22 kilos, kept notes', bio: 'Honest weight-loss diary from {town}. No powders, no shortcuts.', pitch: 'includes the bad weeks.' },
    ],
  },
};

const TOWNS = ['indore', 'indore', 'dewas', 'indore', 'ujjain', 'mhow', 'indore', 'bhopal', 'pithampur', 'indore', 'dhar', 'ujjain', 'indore', 'sanwer', 'depalpur'];
const SPOTS = ['The old palace steps, before the shops open.', 'Any terrace with a water tank, around 5 pm.', 'The bus stand. Nobody looks at the camera there.', 'The lake road after rain.'];
const NOTES = ['Saw your profile. Want to try one short video together?', undefined, 'I am free this weekend if you want to meet for chai.', 'Your work fits something I have planned. Can I send it?'];

/** mulberry32: same seed, same people, on every laptop. */
function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Person = {
  id: string;
  fields: ProfileInput;
  shown: { photos: string[]; platforms: Platform[]; completedCollabs: number; responseRate: number; verificationTier: number };
  /** If set, this person has already liked you. */
  likesYou?: IncomingLike;
};

const PRIVATE_DEFAULTS = { radiusKm: 50, preferences: { verifiedOnly: false, includeOnline: true }, hiddenWords: [] };

function handwritten(): Person[] {
  return SAMPLE_CREATORS.map(({ id, photos = [], platforms, completedCollabs, responseRate, verificationTier, likesYou, reel: _reel, voice: _voice, ...fields }) => ({
    id,
    fields: { ...fields, ...PRIVATE_DEFAULTS },
    shown: { photos, platforms, completedCollabs, responseRate, verificationTier },
    likesYou,
  }));
}

function generated(): Person[] {
  const rnd = random(2026);
  const pick = <T>(xs: readonly T[]): T => xs[Math.floor(rnd() * xs.length)]!;
  const some = <T>(xs: readonly T[], chance: number): T[] => xs.filter(() => rnd() < chance);

  return Array.from({ length: WOMEN.length + MEN.length }, (_, i) => {
    const [name, ...photoIds] = (i % 2 === 0 ? WOMEN : MEN)[i >> 1]!;
    const round = Math.floor(i / 10);
    const role = ROLE_IDS[(i + round) % ROLE_IDS.length]!;
    const { skills, people } = STORIES[role];
    const story = people[round]!;
    const townId = pick(TOWNS);
    const town = getPlace(townId).name;
    const completedCollabs = rnd() < 0.35 ? 0 : Math.ceil(rnd() ** 2 * 18);
    return {
      id: sampleId(101 + i),
      fields: {
        name,
        headline: story.headline,
        bio: story.bio.replace('{town}', town),
        roles: [role],
        lookingFor: suggestPartnerRoles([role], 2 + Math.floor(rnd() * 2)),
        townId,
        languages: ['hi', ...some(['en', 'malvi', 'mr', 'gu', 'ur'], 0.3)],
        terms: [pick(['paid', 'barter', 'skillSwap']), ...(rnd() < 0.5 ? ['barter'] : [])].filter((t, n, all) => all.indexOf(t) === n),
        openToOnline: role === 'editor' || rnd() < 0.35,
        intention: pick(INTENTION_IDS),
        availability: [pick(AVAILABILITY_IDS)],
        skills: skills.filter((_s, n) => n === 0 || rnd() < 0.6),
        credits: completedCollabs > 0 ? [{ title: 'Local creators', detail: `${completedCollabs} collab${completedCollabs === 1 ? '' : 's'} so far` }] : [],
        prompts: [
          { promptId: 'pitch', answer: story.pitch.replace('{town}', town) },
          ...(rnd() < 0.5 ? [{ promptId: 'localSpot', answer: pick(SPOTS) }] : []),
        ],
        ...PRIVATE_DEFAULTS,
      },
      shown: {
        photos: photoIds.map((id) => `https://images.unsplash.com/photo-${id}?w=900&q=75&auto=format&fit=crop`),
        platforms: [{ kind: rnd() < 0.7 ? 'instagram' : 'youtube', handle: `${name.toLowerCase().replace(' ', '.')}.sample`, followers: Math.round(300 + rnd() ** 3 * 40_000) }],
        completedCollabs,
        responseRate: Math.round((0.5 + rnd() * 0.5) * 100) / 100,
        verificationTier: 1 + Math.floor(rnd() * 3),
      },
      likesYou: i % 5 === 0 ? { section: 'profile', note: NOTES[(i / 5) % NOTES.length] } : undefined,
    };
  });
}

export const samplePeople = (): Person[] => [...handwritten(), ...generated()];

/**
 * Save the sample people, and let some of them like every real account, so
 * requests and matches can be tried. Safe to run again (e.g. after a new sign-up).
 */
export async function seedSamplePeople(db: Db) {
  const people = samplePeople();
  return db.transaction(async (tx) => {
    for (const { id, fields, shown } of people) {
      const profile = { ...ProfileFields.parse(fields), ...shown };
      await tx.insert(users).values({ id, isSample: true }).onConflictDoNothing();
      await tx.insert(profiles).values({ userId: id, ...profile }).onConflictDoUpdate({ target: profiles.userId, set: { ...profile, updatedAt: sql`now()` } });
    }
    const real = await tx.select({ id: users.id }).from(users).innerJoin(profiles, eq(profiles.userId, users.id)).where(eq(users.isSample, false));
    const likes = real.flatMap((me) =>
      people.flatMap((p) => (p.likesYou ? [{ userId: p.id, targetId: me.id, action: 'like' as const, section: p.likesYou.section, note: p.likesYou.note ?? null }] : [])),
    );
    if (likes.length > 0) await tx.insert(swipes).values(likes).onConflictDoNothing();
    const saved = await tx.$count(users, inArray(users.id, people.map((p) => p.id)));
    return { people: saved, realAccounts: real.length };
  });
}
