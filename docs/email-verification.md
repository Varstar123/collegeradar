# College email recognition and OTP

Reviewed 28 October 2026. `lib/college-email-domains.json` records 15 institutional
domains, each mapped to a directory college and an official college/government
source. A college website's hostname alone was not used as evidence of email
ownership: the sources explicitly publish an address on the domain.

GEC Kozhikode's mandatory disclosure publishes staff addresses on `geckkd.ac.in`.
It is therefore a shared institutional domain, not a student-only domain. The
other researched domains also publish staff/office addresses. No username or
admission-year pattern is used to grant privileges.

| Proof | Result |
| --- | --- |
| Typed address on a researched domain | College email **recognized**, not verified |
| Valid Neon email OTP | Email ownership verified; a matching address shows **College email verified** |
| Personal email plus valid OTP | General community access as a member |
| Unknown domain, including unknown `.ac.in` | Signup allowed; no college claim is trusted automatically |
| Verified institutional address on a shared domain | College affiliation recognized; student/faculty role still requires review |
| Explicitly validated student-only domain in the existing database allowlist | Existing student-membership verification procedure may grant a student role after email verification |
| Student role plus current enrollment verification | Access to submit/edit own-college student ratings |

Neon Auth uses `email_verification_method=otp`,
`require_email_verification=true`, automatic verification email on signup and
unverified signin, and automatic sign-in after verification. The existing
managed `/api/auth` proxy delivers and verifies codes. Neither application logs
nor tests print or retrieve users' OTP values.

Signup displays the code form in the same dialog, retains the email in an
HttpOnly 30-minute pending-verification cookie for `/verify-email`, and preserves
the assessment-results return intent. OTP supports paste/autofill, errors,
resending, a 60-second client resend countdown, and server-enforced provider
rate limits. A successful OTP is followed by a server-side session/email check
before loading account permissions. The countdown is a UI aid, not the security
rate limiter.

The provider is currently Neon's shared SMTP service. Real inbox delivery and
spam filtering must be confirmed with a real signup. For public launch, Neon
requires a custom SMTP provider for reliable delivery and higher sending limits:
https://neon.com/docs/auth/production-checklist.md. No SMTP credential was invented
or silently replaced. College email verification alone never proves current
enrollment or administrator status.

Run `node scripts/verify-email-identity.mjs` for classification checks and
`npm run verify:neon -- --verified-fixture` for live service checks, including
unverified-login rejection, invalid-code rejection and accepted resend. The
fixture bypass applies only to that run's newly created reserved test account;
it does not prove inbox delivery or an end-to-end successful OTP entry.
