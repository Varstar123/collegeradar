'use client';

import { createContext, Suspense, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import AuthForm, { type SignupPreset } from './auth-form';

type Mode = 'login' | 'signup';
type OpenAuth = (mode: Mode, initialKind?: SignupPreset, intent?: 'assessment-results') => void;
const AuthContext = createContext<OpenAuth>(() => {});

export function useAuthOverlay() {
  return useContext(AuthContext);
}

function AuthUrlRequest({ open }: { open: (mode: Mode) => void }) {
  const params = useSearchParams();
  const router = useRouter();
  const requested = params.get('auth');
  useEffect(() => {
    if (requested !== 'login' && requested !== 'signup') return;
    open(requested);
    // Consume the request so refresh and Back do not reopen a dismissed dialog.
    const url = new URL(window.location.href);
    url.searchParams.delete('auth');
    router.replace(`${url.pathname}${url.search}${url.hash}`, { scroll: false });
  }, [requested, open, router]);
  return null;
}

export function AuthTrigger({ className, children }: { className?: string; children: React.ReactNode }) {
  const open = useContext(AuthContext);
  return <button type="button" className={className} onClick={() => open('login')}>{children}</button>;
}

export default function AuthOverlay({ children, configured, testMode = false }: { children: React.ReactNode; configured: boolean; testMode?: boolean }) {
  const [mode, setMode] = useState<Mode | null>(null);
  const [initialKind, setInitialKind] = useState<SignupPreset>();
  const [intent, setIntent] = useState<'assessment-results'>();
  const open = useCallback<OpenAuth>((nextMode, kind, nextIntent) => {
    setIntent(nextIntent);
    setInitialKind(nextMode === 'signup' ? kind : undefined);
    setMode(nextMode);
  }, []);
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const isOpen = mode !== null;
  useEffect(() => {
    // Keep every existing sign-in link on its current page, including future entry points.
    const handleLink = (event: MouseEvent) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = (event.target as Element).closest<HTMLAnchorElement>('a[href]');
      if (!anchor || anchor.target === '_blank') return;
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin || !['/login', '/signup'].includes(url.pathname)) return;
      event.preventDefault();
      event.stopPropagation();
      open(url.pathname === '/signup' ? 'signup' : 'login');
    };
    document.addEventListener('click', handleLink, true);
    return () => document.removeEventListener('click', handleLink, true);
  }, [open]);
  useEffect(() => {
    if (!isOpen) return;
    const element = dialog.current;
    const previousOverflow = document.body.style.overflow;
    element?.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      // Close actions already update mode; queued native close events must not
      // dismiss a newly opened signup request.
      element?.close();
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);
  return <AuthContext.Provider value={open}><Suspense fallback={null}><AuthUrlRequest open={open} /></Suspense>{children}<dialog ref={dialog} className="auth-overlay" aria-label={mode === 'signup' ? 'Create your account' : 'Log in to CollegeRadar'} onCancel={() => setMode(null)} onClick={event => {
    if (event.target !== event.currentTarget) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) setMode(null);
  }}><div className="auth-overlay-top"><span className="brand">◉ CollegeRadar</span><button type="button" className="auth-overlay-close" aria-label="Close login" onClick={() => setMode(null)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg></button></div>{mode && intent === 'assessment-results' && <p className="auth-results-note">Sign in to see your branch suggestions. Your answers are ready and waiting.</p>}{mode && <AuthForm key={`${mode}-${initialKind ?? 'default'}`} mode={mode} configured={configured} testMode={testMode} initialKind={initialKind} intent={intent} overlay onModeChange={setMode} onSuccess={() => { setMode(null); router.refresh(); }} />}</dialog></AuthContext.Provider>;
}
