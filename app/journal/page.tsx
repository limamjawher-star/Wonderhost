import type { Metadata } from 'next';
import Link from 'next/link';
import { StayImage } from '@/components/StayImage';

export const metadata: Metadata = {
  title: 'Travel Journal',
  robots: { index: false, follow: false },
};

const STORIES = [
  {
    title: 'Autumn in the cork-oak ridges of Ain Draham',
    region: 'Jendouba, Tunisia',
    image: '/images/stays/chalet.jpg',
    excerpt: 'Crisp mountain air, stone hearths, and quiet forest trails two hours from the Mediterranean.',
    href: '/search?destination=Ain%20Draham',
  },
  {
    title: 'Courtyard architecture and morning light in Marrakech',
    region: 'Marrakech-Safi, Morocco',
    image: '/images/stays/riad.jpg',
    excerpt: 'How tadelakt lime plaster and shaded citrus patios create natural thermal calm.',
    href: '/search?destination=Marrakech',
  },
  {
    title: 'Designing a remote-work sabbatical along Portugal’s coast',
    region: 'Lisbon, Portugal',
    image: '/images/stays/apartment.jpg',
    excerpt: 'High-speed fiber, quiet Pombaline salons, and late-afternoon walks above the Tagus.',
    href: '/search?destination=Lisbon',
  },
];

export default function JournalPage() {
  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 py-12 min-h-[70vh] space-y-10">
      <div className="space-y-2 pb-6 border-b border-wh-border">
        <div className="text-xs font-semibold uppercase tracking-widest text-wh-coral">
          Editorial Journal
        </div>
        <h1 className="font-serif-display text-4xl sm:text-5xl font-bold text-wh-navy">
          Travel journal
        </h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {STORIES.map((story) => (
          <Link key={story.title} href={story.href} className="group space-y-3 block">
            <div className="rounded-xl overflow-hidden bg-wh-cream">
              <StayImage
                src={story.image}
                alt={story.title}
                category="villa"
                aspectClass="aspect-[4/3]"
                className="group-hover:scale-[1.02] transition-transform duration-300"
              />
            </div>
            <div className="text-xs font-semibold text-wh-coral">{story.region}</div>
            <h2 className="font-serif-display text-2xl font-semibold text-wh-navy leading-snug">
              {story.title}
            </h2>
            <p className="text-sm text-wh-muted leading-relaxed">{story.excerpt}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
