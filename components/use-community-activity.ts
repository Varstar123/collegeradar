'use client';

import { useEffect, useState } from 'react';
import { readCommunityActivity } from '@/app/community/actions';
import { emptyCommunityUnread, unreadCommunitySpaces, type CommunityActivity, type CommunityUnread } from '@/lib/community-activity';
import type { CommunitySpace } from '@/lib/community-permissions';

const readEvent = 'cr-community-read';
const memorySeen = new Map<string, Partial<Record<CommunitySpace, string>>>();
const storageKey = (accountId: string) => `cr-community-seen-v1:${accountId}`;

function readSeen(accountId: string): Partial<Record<CommunitySpace, string>> {
  try {
    const raw = localStorage.getItem(storageKey(accountId));
    if (!raw) return memorySeen.get(accountId) ?? {};
    const value = JSON.parse(raw);
    if (value && typeof value === 'object' && !Array.isArray(value)) return value;
  } catch { /* Use in-memory read markers when storage is unavailable. */ }
  return memorySeen.get(accountId) ?? {};
}

export function markCommunityRead(accountId: string, space: CommunitySpace, timestamp: string) {
  if (!Number.isFinite(Date.parse(timestamp))) return;
  const seen = readSeen(accountId);
  if (Date.parse(seen[space] ?? '') >= Date.parse(timestamp)) return;
  const next = { ...seen, [space]: timestamp };
  memorySeen.set(accountId, next);
  try { localStorage.setItem(storageKey(accountId), JSON.stringify(next)); } catch { /* This visit still tracks reads. */ }
  window.dispatchEvent(new Event(readEvent));
}

export function useCommunityActivity(signedIn: boolean): CommunityUnread {
  const [unread, setUnread] = useState<CommunityUnread>(emptyCommunityUnread);
  useEffect(() => {
    if (!signedIn) return;
    let disposed = false;
    let checking = false;
    let activity: CommunityActivity | null = null;
    const update = () => {
      if (!disposed) setUnread(activity?.accountId ? unreadCommunitySpaces(activity.latest, readSeen(activity.accountId)) : emptyCommunityUnread);
    };
    const check = async () => {
      if (document.hidden || disposed || checking) return;
      checking = true;
      try {
        const next = await readCommunityActivity();
        if (!disposed && !next.error) { activity = next; update(); }
      } catch { /* A failed refresh must not invent new activity. */ }
      finally { checking = false; }
    };
    void check();
    const timer = window.setInterval(() => { void check(); }, 15000);
    document.addEventListener('visibilitychange', check);
    window.addEventListener('focus', check);
    window.addEventListener('storage', update);
    window.addEventListener(readEvent, update);
    window.addEventListener('cr-community-live', check);
    return () => {
      disposed = true;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('focus', check);
      window.removeEventListener('storage', update);
      window.removeEventListener(readEvent, update);
      window.removeEventListener('cr-community-live', check);
    };
  }, [signedIn]);
  return signedIn ? unread : emptyCommunityUnread;
}
