import { ComingSoon } from '@/components/coming-soon';

export default function Posts() {
  return (
    <ComingSoon
      icon="posts"
      title="Project posts"
      body="Post what you're making and the roles you need. Nearby creators apply, and you pick who joins."
      items={['"Need a videographer for a Sarafa food walk, Sat 7pm"', 'Apply with one tap', 'Share any post to WhatsApp']}
    />
  );
}
