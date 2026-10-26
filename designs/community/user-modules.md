# Community preview login modules

Use the three buttons on `/community` to switch simulated identities. The Student / Faculty module also has a role and preview-college selector. These controls do not authenticate or verify an identity.

| Space | Normal user | Student / Faculty | Admin |
| --- | --- | --- | --- |
| Global | Read, post, react, vote | Read, post, react, vote | Read, post, react, vote |
| My college | Restricted | Read and post within selected college | Read and post |
| Admin updates | Read, react, vote | Read, react, vote | Read and post |
| Events & posters | Read | Read and publish | Read and publish |

Messages and polls retain their posting role and preview owner. Only their owning preview identity can delete them. Reaction selections and votes are tracked independently for each preview identity. College conversations are separated by college. Event posts remain while navigating between sections during the page session. Admin message and event badges are highlighted in gold. All data resets on reload.

UI policy lives in `lib/community-permissions.ts`; it is not a security boundary.

## Deferred real authentication requirements

- Normal module: personal Google/email or phone-based sign-in.
- College module: real verification of institutional email ownership, plus confirmation that the address belongs to a recognized institution and the user's college membership. A demo check or merely matching an email suffix must not count as verification. Confirm the intended Google/OTP verification flow when implementing authorization.
- Admin module: administrator credentials to be supplied later; verify on the server, not in shipped client code.
- Enforce roles, membership, posting and ownership in the database/server when Supabase authentication is connected.

## Validation

Production build passed. Browser checks covered the three modules across all four sections, Faculty posting, college isolation, Admin badges, event publishing and retention, read-only normal access, and mobile overflow.
