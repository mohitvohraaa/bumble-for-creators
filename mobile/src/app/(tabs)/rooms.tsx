import { ComingSoon } from '@/components/coming-soon';

export default function Rooms() {
  return (
    <ComingSoon
      icon="rooms"
      title="Collab rooms"
      body="Every match gets a room that takes you from idea to published content."
      items={['Brief and agreed terms', 'Schedule a safe meetup at a public hub', 'Chat and share files', 'Mark it published, then review each other']}
    />
  );
}
