/**
 * SAMPLE DATA for development. These people are fictional.
 * In the real app this list comes from our API, and the server, not the
 * phone, runs the matching so other users' locations never leave it.
 */
import type { Creator } from '../domain/types';

export const SAMPLE_CREATORS: Creator[] = [
  {
    id: 'c01', name: 'Aarav Joshi', roles: ['videographer'], lookingFor: ['host', 'dancer'], townId: 'indore',
    languages: ['hi', 'en'], terms: ['paid', 'barter'], openToOnline: false,
    bio: 'Cinematic reels on a gimbal + Sony a6400. Love street food and wedding-style storytelling.',
    platforms: [{ kind: 'instagram', handle: 'aarav.frames', followers: 8400 }],
    completedCollabs: 11, responseRate: 0.92, verificationTier: 3,
  },
  {
    id: 'c02', name: 'Sana Qureshi', roles: ['editor'], lookingFor: ['videographer', 'host'], townId: 'indore',
    languages: ['hi', 'ur', 'en'], terms: ['paid', 'skillSwap'], openToOnline: true,
    bio: 'Fast-turnaround reel edits, captions in Hindi + English. Premiere and CapCut.',
    platforms: [{ kind: 'instagram', handle: 'sana.cuts', followers: 2100 }],
    completedCollabs: 7, responseRate: 0.85, verificationTier: 2,
  },
  {
    id: 'c03', name: 'Rohit Patidar', roles: ['host'], lookingFor: ['videographer', 'editor'], townId: 'mhow',
    languages: ['hi', 'malvi'], terms: ['barter', 'skillSwap'], openToOnline: false,
    bio: 'Malvi-language street interviews and local history walks around Mhow.',
    platforms: [{ kind: 'youtube', handle: 'MhowWale', followers: 3900 }],
    completedCollabs: 3, responseRate: 0.7, verificationTier: 2,
  },
  {
    id: 'c04', name: 'Nidhi Rathore', roles: ['dancer'], lookingFor: ['videographer', 'musician'], townId: 'indore',
    languages: ['hi', 'en'], terms: ['barter', 'skillSwap'], openToOnline: false,
    bio: 'Kathak meets Bollywood. Looking for someone who can shoot golden-hour rooftop sets.',
    platforms: [{ kind: 'instagram', handle: 'nidhi.moves', followers: 15200 }],
    completedCollabs: 9, responseRate: 0.88, verificationTier: 3,
  },
  {
    id: 'c05', name: 'Kabir Malviya', roles: ['musician'], lookingFor: ['dancer', 'videographer'], townId: 'dewas',
    languages: ['hi', 'malvi'], terms: ['skillSwap', 'barter'], openToOnline: true,
    bio: 'Indie folk + Malwa Kabir bhajans with guitar. Want visuals for my first EP.',
    platforms: [{ kind: 'youtube', handle: 'KabirSurDewas', followers: 1200 }],
    completedCollabs: 1, responseRate: 0.95, verificationTier: 1,
  },
  {
    id: 'c06', name: 'Pooja Verma', roles: ['food'], lookingFor: ['photographer', 'videographer'], townId: 'indore',
    languages: ['hi', 'en'], terms: ['paid', 'barter'], openToOnline: false,
    bio: 'Sarafa and Chappan Dukan food walks. Need a shooter who can work fast at night.',
    platforms: [{ kind: 'instagram', handle: 'indori.tadka', followers: 22800 }],
    completedCollabs: 14, responseRate: 0.8, verificationTier: 3,
  },
  {
    id: 'c07', name: 'Imran Shaikh', roles: ['photographer'], lookingFor: ['fashion', 'food'], townId: 'ujjain',
    languages: ['hi', 'ur'], terms: ['paid', 'barter'], openToOnline: false,
    bio: 'Portraits and temple-town street photography. Own a small studio near Freeganj.',
    platforms: [{ kind: 'instagram', handle: 'imran.lens', followers: 5600 }],
    completedCollabs: 6, responseRate: 0.75, verificationTier: 2,
  },
  {
    id: 'c08', name: 'Ritika Solanki', roles: ['fashion'], lookingFor: ['photographer', 'videographer'], townId: 'indore',
    languages: ['hi', 'en', 'gu'], terms: ['barter', 'paid'], openToOnline: false,
    bio: 'Thrift + handloom styling. Planning a Maheshwari saree lookbook this month.',
    platforms: [{ kind: 'instagram', handle: 'ritika.restyles', followers: 9700 }],
    completedCollabs: 5, responseRate: 0.9, verificationTier: 3,
  },
  {
    id: 'c09', name: 'Deepak Chouhan', roles: ['fitness'], lookingFor: ['videographer', 'food'], townId: 'pithampur',
    languages: ['hi'], terms: ['barter'], openToOnline: false,
    bio: 'Desi akhada workouts and budget diet tips for factory-shift workers.',
    platforms: [{ kind: 'youtube', handle: 'DesiDumDeepak', followers: 4300 }],
    completedCollabs: 2, responseRate: 0.6, verificationTier: 1,
  },
  {
    id: 'c10', name: 'Ananya Deshmukh', roles: ['educator'], lookingFor: ['editor', 'videographer'], townId: 'indore',
    languages: ['mr', 'hi', 'en'], terms: ['paid', 'skillSwap'], openToOnline: true,
    bio: 'Explaining spoken English for Hindi and Marathi speakers. 60-second lessons.',
    platforms: [{ kind: 'youtube', handle: 'AnanyaTeaches', followers: 31000 }],
    completedCollabs: 12, responseRate: 0.83, verificationTier: 3,
  },
  {
    id: 'c11', name: 'Harsh Yadav', roles: ['videographer', 'editor'], lookingFor: ['musician', 'fashion'], townId: 'sanwer',
    languages: ['hi', 'malvi'], terms: ['barter', 'skillSwap'], openToOnline: true,
    bio: 'Drone + phone videography, edits included. Learning colour grading.',
    platforms: [{ kind: 'instagram', handle: 'harsh.drone', followers: 1800 }],
    completedCollabs: 0, responseRate: 0.97, verificationTier: 2,
  },
  {
    id: 'c12', name: 'Meera Bhatt', roles: ['host'], lookingFor: ['videographer'], townId: 'indore',
    languages: ['gu', 'hi', 'en'], terms: ['paid', 'barter', 'skillSwap'], openToOnline: false,
    bio: 'Campus interviews and "college canteen reviews". Super comfortable on camera.',
    platforms: [{ kind: 'instagram', handle: 'meera.asks', followers: 6400 }],
    completedCollabs: 4, responseRate: 0.78, verificationTier: 2,
  },
  {
    id: 'c13', name: 'Vikram Sisodiya', roles: ['photographer'], lookingFor: ['dancer', 'fitness'], townId: 'dhar',
    languages: ['hi', 'malvi'], terms: ['barter'], openToOnline: false,
    bio: 'Mandu fort sunrise shoots. Will trade shoots for reels of my work.',
    platforms: [{ kind: 'instagram', handle: 'vikram.mandu', followers: 2700 }],
    completedCollabs: 0, responseRate: 0.65, verificationTier: 1,
  },
  {
    id: 'c14', name: 'Zoya Khan', roles: ['musician'], lookingFor: ['videographer', 'editor'], townId: 'bhopal',
    languages: ['ur', 'hi', 'en'], terms: ['paid', 'skillSwap'], openToOnline: true,
    bio: 'Ghazal covers with a modern twist. Happy to collaborate remotely on audio.',
    platforms: [{ kind: 'youtube', handle: 'ZoyaSings', followers: 12600 }],
    completedCollabs: 8, responseRate: 0.9, verificationTier: 3,
  },
  {
    id: 'c15', name: 'Tanmay Agrawal', roles: ['editor'], lookingFor: ['educator', 'host'], townId: 'bhopal',
    languages: ['hi', 'en'], terms: ['paid'], openToOnline: true,
    bio: 'Motion graphics for explainer content. Remote only.',
    platforms: [{ kind: 'instagram', handle: 'tanmay.motion', followers: 3300 }],
    completedCollabs: 17, responseRate: 0.94, verificationTier: 3,
  },
  {
    id: 'c16', name: 'Shreya Pandey', roles: ['dancer'], lookingFor: ['musician', 'photographer'], townId: 'ujjain',
    languages: ['hi'], terms: ['barter', 'skillSwap'], openToOnline: false,
    bio: 'Folk dance (Matki, Gangaur) for festival content. Need a musician for live sets.',
    platforms: [{ kind: 'instagram', handle: 'shreya.lok', followers: 4100 }],
    completedCollabs: 2, responseRate: 0.82, verificationTier: 2,
  },
  {
    id: 'c17', name: 'Aditya Rawat', roles: ['videographer'], lookingFor: ['food', 'fitness'], townId: 'dewas',
    languages: ['hi', 'en'], terms: ['paid'], openToOnline: false,
    bio: 'Brand-style product shots and food B-roll. Paid shoots only for now.',
    platforms: [{ kind: 'instagram', handle: 'aditya.broll', followers: 7300 }],
    completedCollabs: 10, responseRate: 0.7, verificationTier: 3,
  },
  {
    id: 'c18', name: 'Kavya Jain', roles: ['food', 'host'], lookingFor: ['videographer', 'editor'], townId: 'indore',
    languages: ['hi', 'en', 'gu'], terms: ['barter', 'skillSwap'], openToOnline: false,
    bio: 'Jain-friendly recipes and home-kitchen vlogs. Want a weekly shoot partner.',
    platforms: [{ kind: 'youtube', handle: 'KavyaKiRasoi', followers: 5200 }],
    completedCollabs: 0, responseRate: 0.88, verificationTier: 1,
  },
  {
    id: 'c19', name: 'Manish Gehlot', roles: ['fitness'], lookingFor: ['photographer', 'videographer'], townId: 'indore',
    languages: ['hi', 'en'], terms: ['paid', 'barter'], openToOnline: false,
    bio: 'Calisthenics at Regional Park, mornings. Transformation series starting soon.',
    platforms: [{ kind: 'instagram', handle: 'manish.calisthenics', followers: 11900 }],
    completedCollabs: 6, responseRate: 0.74, verificationTier: 2,
  },
  {
    id: 'c20', name: 'Farah Siddiqui', roles: ['educator', 'host'], lookingFor: ['editor'], townId: 'depalpur',
    languages: ['hi', 'ur'], terms: ['skillSwap'], openToOnline: true,
    bio: 'Farming tips and govt-scheme explainers for rural families, in simple Hindi.',
    platforms: [{ kind: 'youtube', handle: 'KhetKiBaat', followers: 18400 }],
    completedCollabs: 3, responseRate: 0.69, verificationTier: 2,
  },
];
