/**
 * A Show: an entry on Muse's Shows list in Microsoft 365, seen read-only here
 * and never an Event (ADR 0018). Its days are calendar dates in Muse's time
 * zone (ADR 0005); anything not filled in on the list is null.
 */
export type Show = {
  id: string;
  name: string;
  client: string | null;
  eventLead: string | null;
  startsOn: string | null;
  endsOn: string | null;
  city: string | null;
  venue: string | null;
  division: string | null;
  /** The Show in Microsoft Lists. */
  url: string;
};

/** The list as last read: its Shows, its link, and when it was read. */
export type ShowsCopy = {
  shows: Show[];
  listUrl: string;
  /** When Microsoft was asked, as an ISO timestamp. */
  fetchedAt: string;
};

/** Earliest Start Date first, Shows without one last, then by name. */
export function sortShows(shows: Show[]): Show[] {
  return [...shows].sort((a, b) => {
    if (a.startsOn !== b.startsOn) {
      if (!a.startsOn) return 1;
      if (!b.startsOn) return -1;
      return a.startsOn < b.startsOn ? -1 : 1;
    }
    return a.name.localeCompare(b.name);
  });
}

// A dropdown's worth, as global search lists of each.
const MAX_FOUND = 5;

/**
 * Global search's Shows: up to 5 whose Name, Client, City or Venue contain
 * the term, ignoring case. As Events, the latest first by Start Date, or End
 * Date without one, and undated before all.
 */
export function matchShows(shows: Show[], term: string): Show[] {
  const wanted = term.trim().toLowerCase();
  if (!wanted) return [];
  return shows
    .filter((s) => [s.name, s.client, s.city, s.venue].some((field) => field?.toLowerCase().includes(wanted)))
    .sort((a, b) => {
      const [aDay, bDay] = [firstDay(a), firstDay(b)];
      if (aDay !== bDay) {
        if (!aDay) return -1;
        if (!bDay) return 1;
        return aDay > bDay ? -1 : 1;
      }
      return a.name.localeCompare(b.name);
    })
    .slice(0, MAX_FOUND);
}

// A Show's first day as Events have theirs: its Start Date, else its End Date.
const firstDay = (show: Show) => show.startsOn ?? show.endsOn;
