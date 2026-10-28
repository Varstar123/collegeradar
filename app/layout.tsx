import { testingEnabled } from '@/lib/auth/testing';
import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import AuthOverlay from '@/components/auth-overlay';
import CommunityLive from '@/components/community-live';

const bodyFont = localFont({
  src: './fonts/Inter-Latin.woff2',
  variable: '--font-site-body',
  weight: '400 900',
  display: 'swap',
});
const headingFont = localFont({
  src: './fonts/RobotoCondensed-Latin.woff2',
  variable: '--font-site-heading',
  weight: '400 900',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'CollegeRadar | Colleges, courses and community',
  description: 'Explore colleges, understand your interests, and make an informed choice with CollegeRadar.',
};
export default function Layout({ children }: { children: React.ReactNode }) {
  const configured = Boolean(process.env.NEON_AUTH_BASE_URL && process.env.DATABASE_URL);
  return <html lang="en" className={`${bodyFont.variable} ${headingFont.variable}`}><body><AuthOverlay configured={configured} testMode={testingEnabled()}>{children}</AuthOverlay>{configured && <CommunityLive/>}</body></html>;
}
