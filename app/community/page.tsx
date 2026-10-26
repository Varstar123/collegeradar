import type { Metadata } from 'next';
import Link from 'next/link';
import Community from '@/components/community';
import { getAccount } from '@/lib/auth/server';

export const metadata: Metadata = {
  title: 'Community | CollegeRadar',
  description: 'Conversations, college spaces, announcements and events in the CollegeRadar community.',
};

export default async function CommunityPage() {
  const account = await getAccount();
  return <div className="community-page">
    <a className="skip-link" href="#community-main">Skip to community</a>
    <header><Link className="brand" href="/">CollegeRadar</Link><Link className="outline" href="/">Back to home</Link></header>
    <main id="community-main"><h1 className="sr-only">CollegeRadar Community</h1><Community account={account} /></main>
  </div>;
}
