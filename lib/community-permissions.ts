export type CommunityModule = 'normal' | 'college' | 'admin';
export type CommunitySpace = 'global' | 'intercollege' | 'suggestions' | 'events';

// Preview UI policy only. Real authorization must enforce this on the server too.
export function communityPermissions(module: CommunityModule, space: CommunitySpace) {
  return {
    canRead: space !== 'intercollege' || module !== 'normal',
    canPost: module === 'admin' || space === 'global' || space === 'suggestions' || (module === 'college' && (space === 'intercollege' || space === 'events')),
  };
}
