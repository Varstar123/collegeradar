# Google sign-in

`Continue with Google` is available in the login and signup dialogs. The app uses
Neon Managed Auth's `signIn.social`, keeps the managed session-challenge cookies,
and returns through `/auth/callback`. That route is covered by Neon's middleware
so the OAuth verifier is exchanged before application profile/onboarding code
reads the session. The assessment-results return intent is preserved.

Google verifies the Google account's email. College-domain recognition and all
student/faculty/admin and enrollment permissions remain separate server checks.
Only basic identity scopes (`openid`, `email`, `profile`) are requested.

## Current provider configuration

Google is enabled with Neon's **shared development/testing credentials**. This
allows testing the redirect immediately, without a separate paid auth service.
It shows Neon's Google application rather than CollegeRadar's own branding.
No paid provider or subscription was enabled by this change. Existing Neon and
Vercel plan/usage limits still apply.

For public production use, follow Neon's recommendation to register your own
Google OAuth **Web application** client. Configure the application/consent screen
in Google Cloud, then enter its Client ID and Client Secret directly in Neon
Console → production branch → Auth → Google → Configure. Keep client secrets
out of GitHub and chat.

Authorized app origin: `https://collegeradar.vercel.app`

Authorized Google redirect URI:
`https://ep-solitary-wildflower-a18fujjk.neonauth.ap-southeast-1.aws.neon.tech/neondb/auth/callback/google`

The app's final `/auth/callback` is a different URL from Google's authorized
redirect URI. Use only the scopes needed for sign-in, and publish the Google
consent screen when ready; Testing mode restricts users to its test-user list.

Official instructions:
- https://neon.com/docs/auth/guides/setup-oauth
- https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid

After `npm run build` and starting the app on port 3001, run
`node scripts/verify-google-auth.mjs`. It verifies both app form actions reach
Google with session-challenge cookies and identity scopes, without logging OAuth
state, authorization URLs, or tokens. It does not complete consent or sign into
a person's Google account. Real Google login/callback completion needs an
interactive account test.
