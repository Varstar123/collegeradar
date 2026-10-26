'use client';
import { useEffect, useState } from 'react';
import { useAuthOverlay } from './auth-overlay';
export function useShortlist(signedIn: boolean) {
  const openAuth = useAuthOverlay();
  const [saved, setSaved] = useState<string[]>([]);
  const [status, setStatus] = useState('');
  useEffect(() => {
    const load = () => { try { const value = JSON.parse(localStorage.getItem('cr-shortlist') || '[]'); if (Array.isArray(value)) setSaved(value.filter((id): id is string => typeof id === 'string')); } catch { setStatus('Browser storage is unavailable. Saves last for this visit.'); } };
    load(); window.addEventListener('storage', load);
    return () => window.removeEventListener('storage', load);
  }, []);
  function toggle(id: string) {
    if (!signedIn) { openAuth('login'); return; }
    const next = saved.includes(id) ? saved.filter(value => value !== id) : [...saved, id];
    setSaved(next);
    try { localStorage.setItem('cr-shortlist', JSON.stringify(next)); setStatus('Shortlist saved on this browser.'); }
    catch { setStatus('Browser storage is unavailable. Saves last for this visit.'); }
  }
  return { saved, toggle, status };
}
