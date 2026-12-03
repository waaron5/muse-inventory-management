# Shows are read from Muse's Microsoft list, not stored

Muse plans its upcoming work on a Microsoft list, Muse Shows, on Muse Team Site in their Microsoft 365, and wants to see it inside Muse Inventory without leaving the app. The list stays the record: people keep adding and editing Shows in Microsoft Lists, the app only reads them, and every Show links back there. Shows aren't linked to Events.

The app reads the list through Microsoft Graph and keeps no copy of its own. A shared Next.js cache asks Microsoft at most once every 5 minutes and keeps the last good answer when a refresh fails, so the page is fast, says how old its copy is, and never touches the database, which still sleeps when nobody is using the app (ADR 0006). Dates come back as UTC at midnight where the site is, and are read as calendar days in Muse's time zone (ADR 0005).

Access is an app registered in the maintainer's own Microsoft directory, as any outside company's app is, which Muse's admin approved once. It holds one Application permission, `Sites.Selected`, with a read grant on Muse Team Site alone, and production signs in with Vercel's OIDC token through a federated credential, so there is no secret to renew. Only production reads Microsoft. Local, preview and test runs use a fixed set of made-up Shows, whose names are invented because the public demo is an export of `main` (ADR 0016), and the public demo has no Shows at all.

## Considered Options

- **Copying the list into Postgres on the warm cron**: queryable like everything else, but it would wake the database every 5 minutes, all day.
- **Asking Microsoft on every page view**: always current, but slow, and the page would be down whenever Microsoft is.
- **Registering the app in Muse's own Microsoft 365**: the usual shape for an in-house app, but the maintainer is a guest there, and it would put more steps on Muse.
- **`Sites.Read.All`**: one click for Muse's admin instead of two links, but it reads all of Muse's SharePoint.
- **`Lists.SelectedOperations.Selected`**: narrower, to the one list, but its grants were reported unreliable, and it can't read the site's people to name an Event Lead.
- **A client secret**: the most common credential, but it expires within 24 months, and renewing it is a recurring manual step.
- **Reading as the maintainer's own Microsoft sign-in**: needs no admin, but it isn't how a server app should run, and it breaks when that account changes.

## Consequences

- Everyone signed in sees every Show, as with everything else (ADR 0008).
- Shows appear on their own page and in global search, but not to AI Connections (ADR 0017).
- If Muse's admin removes the app or the grant, Shows stop refreshing. The page keeps its last copy, and Sentry reports the failure.
- If Vercel's token can't be used across directories after all, the fallback is a client secret that the maintainer renews, never Muse. This ADR will say so.
