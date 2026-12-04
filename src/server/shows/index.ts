import "server-only";
import * as Sentry from "@sentry/nextjs";
import { cacheLife } from "next/cache";
import { showsOn } from "@/lib/shows";
import { MADE_UP_LIST_URL, madeUpShows } from "./made-up";
import { keepRequestOidcToken, type MicrosoftConfig, readFromMicrosoft } from "./microsoft";
import { matchShows, type Show, type ShowsCopy, sortShows } from "./show";

export type { Show, ShowsCopy } from "./show";

/** The Shows page's data: the last copy, or none, and where the list is. */
export type ShowsScreen = { copy: ShowsCopy | null; listUrl: string };

/**
 * The Shows list, read from Microsoft at most every 5 minutes and shared by
 * everyone, never from the database (ADR 0006, ADR 0018). A failed refresh
 * keeps the last copy; with none at all, `copy` is null.
 */
export async function loadShows(): Promise<ShowsScreen> {
  keepRequestOidcToken();
  try {
    const copy = await sharedCopy();
    return { copy, listUrl: copy.listUrl };
  } catch {
    return { copy: null, listUrl: showsSource().listUrl };
  }
}

// How long search waits on a first copy before answering without Shows.
const SEARCH_WAIT = 2_000;

/**
 * Global search's Shows, from the same shared copy as the Shows page, so
 * typing never asks Microsoft itself. None without a copy, or in the demo.
 * With no copy yet, it waits at most 2 seconds for one, since the rest of
 * search is answered beside it.
 */
export async function searchShows(term: string): Promise<Show[]> {
  if (!showsOn()) return [];
  let timer: ReturnType<typeof setTimeout> | undefined;
  const tooSlow = new Promise<null>((resolve) => (timer = setTimeout(resolve, SEARCH_WAIT, null)));
  try {
    const copy = await Promise.race([loadShows().then((screen) => screen.copy), tooSlow]);
    return copy ? matchShows(copy.shows, term) : [];
  } finally {
    clearTimeout(timer);
  }
}

const REFRESH_EVERY = 5 * 60 * 1000;

// Shared by every server through Vercel's cache. Past 5 minutes the copy is
// still served while it refreshes behind it; a refresh that throws leaves it
// in place, so a long `expire` is how long the last copy can outlive Microsoft.
async function sharedCopy(): Promise<ShowsCopy> {
  "use cache: remote";
  cacheLife({ stale: 60, revalidate: REFRESH_EVERY / 1000, expire: 30 * 24 * 60 * 60 });
  return refreshShows(showsSource());
}

type ShowsSource = { listUrl: string; read: () => Promise<{ shows: Show[]; listUrl: string }> };

// When this server last failed to reach Microsoft. While Microsoft is down,
// a missing or stale copy would otherwise ask again on every view.
let failedAt: number | undefined;

async function refreshShows(source: ShowsSource): Promise<ShowsCopy> {
  if (failedAt !== undefined && Date.now() - failedAt < REFRESH_EVERY) {
    throw new Error("Shows: Microsoft failed under 5 minutes ago; not asking again yet");
  }
  try {
    const { shows, listUrl } = await source.read();
    failedAt = undefined;
    return { shows: sortShows(shows), listUrl, fetchedAt: new Date().toISOString() };
  } catch (error) {
    failedAt = Date.now();
    Sentry.captureException(error, { tags: { area: "shows" } });
    throw error;
  }
}

// Microsoft's list where all four are set, which is Production only;
// made-up Shows everywhere else.
function showsSource(env: Record<string, string | undefined> = process.env): ShowsSource {
  const config = microsoftConfig(env);
  if (!config) return { listUrl: MADE_UP_LIST_URL, read: async () => ({ shows: madeUpShows, listUrl: MADE_UP_LIST_URL }) };
  // Without a copy there's no list link yet, so the site's stands in.
  return { listUrl: config.siteUrl, read: () => readFromMicrosoft(config) };
}

function microsoftConfig(env: Record<string, string | undefined>): MicrosoftConfig | null {
  const { MICROSOFT_TENANT_ID: tenantId, MICROSOFT_CLIENT_ID: clientId, SHOWS_SITE_URL: siteUrl, SHOWS_LIST_NAME: listName } = env;
  if (!tenantId || !clientId || !siteUrl || !listName) return null;
  return { tenantId, clientId, siteUrl, listName };
}
