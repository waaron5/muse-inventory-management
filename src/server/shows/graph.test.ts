import { describe, expect, it } from "vitest";
import { type GraphGet, museDay, readShowsList } from "./graph";

const GRAPH = "https://graph.microsoft.com/v1.0";
const SITE = `${GRAPH}/sites/site-1`;
const config = { siteUrl: "https://contoso.sharepoint.com/sites/TeamSite", listName: "Shows" };

// What Graph answers, by URL, as Muse's list would: a fake Graph, not a mock
// of the reader's insides.
function fakeGraph(answers: Record<string, unknown>) {
  const asked: string[] = [];
  const get: GraphGet = async (url) => {
    asked.push(url);
    if (!(url in answers)) throw new Error(`Graph was asked for ${url}`);
    return answers[url];
  };
  return { get, asked };
}

const columns = [
  { name: "Title", displayName: "Show Name" },
  { name: "Client", displayName: "Client" },
  { name: "EventLead", displayName: "Event Lead" },
  { name: "StartDate", displayName: "Start Date" },
  { name: "EndDate", displayName: "End Date" },
  { name: "City", displayName: "City" },
  { name: "field_6", displayName: "Venue" },
  { name: "Division", displayName: "Division" },
];

function muse(items: unknown[], more: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    [`${GRAPH}/sites/contoso.sharepoint.com:/sites/TeamSite`]: { id: "site-1" },
    [`${SITE}/lists?$select=id,displayName,webUrl,system`]: {
      value: [
        { id: "list-1", displayName: "Shows", webUrl: "https://contoso.sharepoint.com/sites/TeamSite/Lists/Shows" },
        { id: "list-2", displayName: "Documents", webUrl: "https://contoso.sharepoint.com/sites/TeamSite/Shared Documents" },
        { id: "people", displayName: "User Information List", webUrl: "https://contoso.sharepoint.com/_catalogs/users", system: {} },
      ],
    },
    [`${SITE}/lists/list-1/columns?$select=name,displayName`]: { value: columns },
    [`${SITE}/lists/list-1/items?$expand=fields`]: { value: items },
    [`${SITE}/lists/people/items?$expand=fields($select=Title)`]: {
      value: [
        { id: "7", fields: { Title: "Robin Vale" } },
        { id: "9", fields: { Title: "Ezra Pike" } },
      ],
    },
    ...more,
  };
}

const item = (id: string, fields: Record<string, unknown>) => ({
  id,
  webUrl: `https://contoso.sharepoint.com/sites/TeamSite/Lists/Shows/${id}_.000`,
  fields,
});

describe("readShowsList", () => {
  it("reads each Show's fields by the names Microsoft shows, with the list's link", async () => {
    const { get } = fakeGraph(
      muse([
        item("1", {
          Title: "Harbor Summit",
          Client: "Northwind",
          EventLeadLookupId: "7",
          StartDate: "2026-11-12T07:00:00Z",
          EndDate: "2026-11-14T07:00:00Z",
          City: "San Diego",
          field_6: "Bayfront Hall",
          Division: "Corporate",
        }),
      ]),
    );

    expect(await readShowsList(config, get)).toEqual({
      listUrl: "https://contoso.sharepoint.com/sites/TeamSite/Lists/Shows",
      shows: [
        {
          id: "1",
          name: "Harbor Summit",
          client: "Northwind",
          eventLead: "Robin Vale",
          startsOn: "2026-11-12",
          endsOn: "2026-11-14",
          city: "San Diego",
          venue: "Bayfront Hall",
          division: "Corporate",
          url: "https://contoso.sharepoint.com/sites/TeamSite/Lists/Shows/1_.000",
        },
      ],
    });
  });

  it("leaves out an Event Lead, a Division and dates that aren't set, or a person who isn't found", async () => {
    const { get } = fakeGraph(
      muse([
        item("2", { Title: "Lantern Gala", Client: "Kestrel", City: "Chicago" }),
        item("3", { Title: "Copper Retreat", EventLeadLookupId: "404" }),
      ]),
    );

    const { shows } = await readShowsList(config, get);

    expect(shows).toEqual([
      expect.objectContaining({ id: "2", eventLead: null, division: null, venue: null, startsOn: null, endsOn: null }),
      expect.objectContaining({ id: "3", eventLead: null, client: null }),
    ]);
  });

  it("reads every page Graph hands back, of Shows and of people", async () => {
    const nextShows = `${SITE}/lists/list-1/items?$expand=fields&$skiptoken=UGFnZWQ9VFJVRQ`;
    const nextPeople = `${SITE}/lists/people/items?$expand=fields($select=Title)&$skiptoken=Mg`;
    const answers = muse([item("1", { Title: "Page one", EventLeadLookupId: "12" })], {
      [nextShows]: { value: [item("2", { Title: "Page two" })] },
    });
    (answers[`${SITE}/lists/list-1/items?$expand=fields`] as Record<string, unknown>)["@odata.nextLink"] = nextShows;
    (answers[`${SITE}/lists/people/items?$expand=fields($select=Title)`] as Record<string, unknown>)["@odata.nextLink"] = nextPeople;
    answers[nextPeople] = { value: [{ id: "12", fields: { Title: "Noa Fenn" } }] };
    const { get, asked } = fakeGraph(answers);

    const { shows } = await readShowsList(config, get);

    expect(shows.map((s) => [s.name, s.eventLead])).toEqual([
      ["Page one", "Noa Fenn"],
      ["Page two", null],
    ]);
    expect(asked).toContain(nextShows);
    expect(asked).toContain(nextPeople);
  });

  it("says which list it couldn't find", async () => {
    const { get } = fakeGraph(muse([]));

    await expect(readShowsList({ ...config, listName: "Gone" }, get)).rejects.toThrow('No list named "Gone"');
  });
});

describe("museDay", () => {
  it("reads SharePoint's UTC midnight-where-the-site-is as Muse's calendar day", () => {
    // Midnight in Denver: 07:00 UTC in winter, 06:00 UTC in summer.
    expect(museDay("2026-11-12T07:00:00Z")).toBe("2026-11-12");
    expect(museDay("2026-07-04T06:00:00Z")).toBe("2026-07-04");
  });

  it("keeps the day Muse sees around midnight UTC, not the UTC date", () => {
    expect(museDay("2026-11-13T00:00:00Z")).toBe("2026-11-12");
    expect(museDay("2026-11-13T06:59:59Z")).toBe("2026-11-12");
    expect(museDay("2026-11-13T07:00:00Z")).toBe("2026-11-13");
  });

  it("takes a bare date as it is, and nothing for no date", () => {
    expect(museDay("2026-11-12")).toBe("2026-11-12");
    expect(museDay(undefined)).toBeNull();
    expect(museDay("")).toBeNull();
  });
});
