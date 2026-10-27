import type { CommunitySpace } from './community-permissions';

export type CommunityActivity = { accountId: string | null; latest: Partial<Record<CommunitySpace, string>>; error?: string };
export type CommunityUnread = Record<CommunitySpace, boolean>;
export const emptyCommunityUnread: CommunityUnread = { global: false, intercollege: false, events: false, suggestions: false };

export function unreadCommunitySpaces(latest: CommunityActivity['latest'], seen: Partial<Record<CommunitySpace, string>>): CommunityUnread {
  const unread = { ...emptyCommunityUnread };
  for (const space of Object.keys(unread) as CommunitySpace[]) {
    const newest = Date.parse(latest[space] ?? '');
    const read = Date.parse(seen[space] ?? '');
    unread[space] = Number.isFinite(newest) && (!Number.isFinite(read) || newest > read);
  }
  return unread;
}
