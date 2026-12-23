export const roles = ['member', 'student', 'faculty', 'admin'] as const;
export type Role = typeof roles[number];
export type Account = { id: string; display_name: string; role: Role; college_id: string | null; account_kind?: string; requested_college?: string; test_mode?: boolean; email_verified?: boolean; student_verified_until?: string | null; email_identity?:import('@/lib/email-identity').EmailIdentity; college_email_verified?:boolean; community_muted_until?:string|null;community_suspended_until?:string|null;community_access_version?:number };
export function isRole(value: unknown): value is Role {
  return typeof value === 'string' && roles.includes(value as Role);
}
