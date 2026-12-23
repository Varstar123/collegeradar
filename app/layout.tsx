import {CommunityThemeScope} from '@/components/theme-toggle';
import { testingEnabled } from '@/lib/auth/testing';
import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import './theme.css';
import AuthOverlay from '@/components/auth-overlay';
import AccountPanel from '@/components/account-panel';
import CommunityLive from '@/components/community-live';
import CommunityPreload from '@/components/community-preload';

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
  return <html lang="en" suppressHydrationWarning className={`${bodyFont.variable} ${headingFont.variable}`}><head><script dangerouslySetInnerHTML={{__html:`(()=>{let t;try{t=localStorage.getItem('collegeradar-theme')}catch{}document.documentElement.dataset.theme=['/community','/community/'].includes(location.pathname)&&(t==='dark'||(t!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches))?'dark':'light'})()`}}/></head><body><CommunityThemeScope/><AuthOverlay configured={configured} testMode={testingEnabled()}><AccountPanel>{children}</AccountPanel></AuthOverlay>{configured && <><CommunityPreload/><CommunityLive/></>}</body></html>;
}
