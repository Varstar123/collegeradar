# Local administrator module

Sign in on localhost using the **Admin** email in `testcredentials.txt` and the
existing local test password. The file currently lists emails only; an optional
`Admin password: ...` line can override the admin password locally. This file and
all local admin state are ignored by Git. Restart/re-login after updating code
because preview sessions now use a signed cookie.

Open the profile icon, then choose one of three admin options:

- **Colleges & details**: search the factual CEE directory, edit listing details,
  overview, address and contact email, or hide a listing locally. Changes appear
  in the localhost directory, college detail popups and the GEC Kozhikode page.
- **Students & messages**: review local student accounts that actually signed in,
  suspend/restore preview access, and remove/restore actual local messages with
  confirmation. Shared local messages preserve replies, original navigation,
  per-account reactions, poll votes and owned-message deletion.
- **Suggestion prompts**: add, edit or remove the idea-starter questions in the
  Community suggestion box. User-submitted ideas and their votes are separate.

The **Admin updates** button in Community opens the publishing portal. Updates
can be drafts or published local notices; only published notices appear to
visitors of the localhost Community page.

Data persists in `.local/admin-state.json` on this computer. No production Neon
records are read into this module or modified by its actions. Non-admin accounts
and hosted requests cannot use these admin actions. Preview login and local
storage require `COLLEGERADAR_TEST_MODE=true`; Vercel disables preview login.

Browser automation is maintained separately using Robot Framework, Qase and Jenkins.
