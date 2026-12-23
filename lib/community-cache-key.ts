import type {Account} from '@/lib/auth/roles';
export function communityCacheKey(account:Account|null){
 return account?JSON.stringify([account.id,account.role,account.college_id,Boolean(account.email_verified),Boolean(account.test_mode),account.community_access_version??1,account.community_muted_until??null,account.community_suspended_until??null]):'anonymous';
}
