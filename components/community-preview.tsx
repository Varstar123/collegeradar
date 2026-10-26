import Image from 'next/image';
import Link from 'next/link';

export default function CommunityPreview() {
  return <section id="community" className="community-teaser" aria-labelledby="community-preview-title">
    <div className="community-teaser-copy"><h2 id="community-preview-title">College community</h2><p>Ask questions, hear different perspectives, and discover what’s happening across campuses.</p><Link className="button" href="/community">Explore community</Link></div>
    <figure><Image src="/assets/community-preview.png" width={1672} height={941} sizes="(max-width: 760px) 90vw, 800px" alt="Sample CollegeRadar community conversation with student and parent messages, reactions, and a poll." /><figcaption>A glimpse of the community · Sample conversation</figcaption></figure>
  </section>;
}
