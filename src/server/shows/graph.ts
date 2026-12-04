import { todayInMuse } from "@/lib/time-zone";
import type { Show } from "./show";

export const GRAPH = "https://graph.microsoft.com/v1.0";

/** Asks Microsoft Graph for one URL and hands back its JSON. */
export type GraphGet = (url: string) => Promise<unknown>;

export type ShowsListConfig = {
  /** The SharePoint site, as "https://contoso.sharepoint.com/sites/TeamSite". */
  siteUrl: string;
  /** The list's name as Microsoft Lists shows it. */
  listName: string;
};

// The list's All Items columns, by the names Microsoft shows. Each column's
// own internal name is looked up, since SharePoint keeps the one it was
// created with ("Title" for Show Name) whatever it's called since.
const COLUMNS = {
  name: "Show Name",
  client: "Client",
  eventLead: "Event Lead",
  startsOn: "Start Date",
  endsOn: "End Date",
  city: "City",
  venue: "Venue",
  division: "Division",
} as const;

type Column = keyof typeof COLUMNS;

// Where SharePoint keeps a site's people, hidden: a Person column holds only
// a row number in it.
const PEOPLE_LIST = "User Information List";

type GraphList = { id: string; displayName: string; webUrl: string };
type GraphItem = { id: string; webUrl: string; fields?: Record<string, unknown> };

/**
 * Reads every Show on the list: finds the site by its path, then the list by
 * name, its columns and its items, and the people its Event Leads point to.
 */
export async function readShowsList(
  { siteUrl, listName }: ShowsListConfig,
  get: GraphGet,
): Promise<{ shows: Show[]; listUrl: string }> {
  const { hostname, pathname } = new URL(siteUrl);
  const site = (await get(`${GRAPH}/sites/${hostname}:${pathname.replace(/\/$/, "")}`)) as { id: string };
  const siteApi = `${GRAPH}/sites/${site.id}`;

  // `system` in the select is what brings hidden lists, the people's, along.
  const lists = await readAll<GraphList>(get, `${siteApi}/lists?$select=id,displayName,webUrl,system`);
  const list = lists.find((l) => l.displayName === listName);
  if (!list) throw new Error(`No list named "${listName}" on ${siteUrl}`);
  const peopleList = lists.find((l) => l.displayName === PEOPLE_LIST);
  if (!peopleList) throw new Error(`No ${PEOPLE_LIST} on ${siteUrl}`);

  const [columns, items, people] = await Promise.all([
    readAll<{ name: string; displayName: string }>(get, `${siteApi}/lists/${list.id}/columns?$select=name,displayName`),
    readAll<GraphItem>(get, `${siteApi}/lists/${list.id}/items?$expand=fields`),
    readAll<GraphItem>(get, `${siteApi}/lists/${peopleList.id}/items?$expand=fields($select=Title)`),
  ]);

  const internal = internalNames(columns, listName);
  const names = new Map(people.map((p) => [p.id, text(p.fields?.Title)]));

  const shows = items.map((item): Show => {
    const fields = item.fields ?? {};
    const field = (column: Column) => fields[internal[column]];
    const lead = fields[`${internal.eventLead}LookupId`];
    return {
      id: item.id,
      name: text(field("name")) ?? "Untitled",
      client: text(field("client")),
      eventLead: lead === undefined || lead === null ? null : (names.get(String(lead)) ?? null),
      startsOn: museDay(field("startsOn")),
      endsOn: museDay(field("endsOn")),
      city: text(field("city")),
      venue: text(field("venue")),
      division: text(field("division")),
      url: item.webUrl,
    };
  });
  return { shows, listUrl: list.webUrl };
}

/**
 * A SharePoint date as Muse's calendar day. A date-only column comes back as
 * UTC at midnight where the site is, so it's read in Muse's time zone
 * (ADR 0005), never by its UTC date.
 */
export function museDay(value: unknown): string | null {
  if (typeof value !== "string" || !value) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const at = new Date(value);
  return Number.isNaN(at.getTime()) ? null : todayInMuse(at);
}

// Every row of a collection, following Graph's next page links.
async function readAll<T>(get: GraphGet, url: string): Promise<T[]> {
  const rows: T[] = [];
  for (let next: string | undefined = url; next; ) {
    const page = (await get(next)) as { value: T[]; "@odata.nextLink"?: string };
    rows.push(...page.value);
    next = page["@odata.nextLink"];
  }
  return rows;
}

function internalNames(columns: { name: string; displayName: string }[], listName: string) {
  const byDisplayName = new Map(columns.map((c) => [c.displayName, c.name]));
  return Object.fromEntries(
    Object.entries(COLUMNS).map(([column, displayName]) => {
      // Show Name is the list's renamed Title, so it's there even if renamed again.
      const name = byDisplayName.get(displayName) ?? (column === "name" ? "Title" : undefined);
      if (!name) throw new Error(`The "${listName}" list has no "${displayName}" column`);
      return [column, name];
    }),
  ) as Record<Column, string>;
}

// A field as words: a choice or text as it is, several choices joined.
function text(value: unknown): string | null {
  if (typeof value === "number") return String(value);
  if (Array.isArray(value)) return text(value.filter((v) => typeof v === "string").join(", "));
  if (typeof value !== "string") return null;
  return value.trim() || null;
}
