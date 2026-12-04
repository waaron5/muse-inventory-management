import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Microsoft itself, the one thing outside the app the source talks to, and
// Sentry. Made once, so each test's fresh source below shares them.
const { readFromMicrosoft, Sentry } = vi.hoisted(() => ({
  readFromMicrosoft: vi.fn(),
  Sentry: { captureException: vi.fn() },
}));
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ cacheLife: vi.fn() }));
vi.mock("@sentry/nextjs", () => Sentry);
vi.mock("./microsoft", () => ({ readFromMicrosoft, keepRequestOidcToken: vi.fn() }));
// ADR 0006: Shows never wake the database, so nothing here may even load it.
vi.mock("@/db", () => {
  throw new Error("The Shows source loaded the database");
});
vi.mock("pg", () => {
  throw new Error("The Shows source loaded a database driver");
});

const production = {
  MICROSOFT_TENANT_ID: "tenant",
  MICROSOFT_CLIENT_ID: "client",
  SHOWS_SITE_URL: "https://contoso.sharepoint.com/sites/TeamSite",
  SHOWS_LIST_NAME: "Shows",
};

function inProduction() {
  for (const [name, value] of Object.entries(production)) vi.stubEnv(name, value);
}

// Each test is a fresh server, so one test's failed refresh doesn't hold off the next.
let loadShows: typeof import(".").loadShows;
let searchShows: typeof import(".").searchShows;
beforeEach(async () => {
  vi.resetModules();
  ({ loadShows, searchShows } = await import("."));
});

afterEach(() => {
  vi.unstubAllEnvs();
  Sentry.captureException.mockClear();
  readFromMicrosoft.mockReset();
});

describe("loadShows", () => {
  it("lists made-up Shows until Microsoft is set up, earliest first and undated last", async () => {
    for (const name of Object.keys(production)) vi.stubEnv(name, "");

    const { copy } = await loadShows();

    expect(readFromMicrosoft).not.toHaveBeenCalled();
    expect(copy?.shows.length).toBeGreaterThanOrEqual(5);
    const starts = copy!.shows.map((s) => s.startsOn);
    const dated = starts.filter((s) => s !== null);
    expect(dated).toEqual([...dated].sort());
    expect(starts.at(-1)).toBeNull();
    expect(copy!.shows.some((s) => s.eventLead === null)).toBe(true);
    expect(copy!.shows.some((s) => s.venue === null)).toBe(true);
    expect(copy!.shows.some((s) => s.division === null)).toBe(true);
  });

  it("reads Microsoft's list once it's set up, with the time it was read", async () => {
    inProduction();
    readFromMicrosoft.mockResolvedValue({
      listUrl: "https://contoso.sharepoint.com/sites/TeamSite/Lists/Shows",
      shows: [
        show({ id: "2", name: "Later", startsOn: "2027-02-01" }),
        show({ id: "3", name: "Undated", startsOn: null }),
        show({ id: "1", name: "Sooner", startsOn: "2027-01-01" }),
      ],
    });
    const before = Date.now();

    const { copy, listUrl } = await loadShows();

    expect(readFromMicrosoft).toHaveBeenCalledWith({
      tenantId: "tenant",
      clientId: "client",
      siteUrl: production.SHOWS_SITE_URL,
      listName: "Shows",
    });
    expect(copy?.shows.map((s) => s.name)).toEqual(["Sooner", "Later", "Undated"]);
    expect(listUrl).toBe("https://contoso.sharepoint.com/sites/TeamSite/Lists/Shows");
    expect(Date.parse(copy!.fetchedAt)).toBeGreaterThanOrEqual(before);
  });

  // Next keeps the last copy when a refresh throws, so the refresh must throw,
  // after telling Sentry; with no copy at all, the page says so.
  it("reports a failed refresh to Sentry and, with no copy, links to the site", async () => {
    inProduction();
    const down = new Error("AADSTS700016: Application not found in the directory");
    readFromMicrosoft.mockRejectedValue(down);

    expect(await loadShows()).toEqual({ copy: null, listUrl: production.SHOWS_SITE_URL });
    expect(Sentry.captureException).toHaveBeenCalledWith(down, expect.anything());
  });

  it("asks Microsoft at most once every 5 minutes while it's failing", async () => {
    inProduction();
    vi.useFakeTimers({ toFake: ["Date"] });
    try {
      vi.setSystemTime(new Date("2030-01-01T12:00:00Z"));
      readFromMicrosoft.mockRejectedValue(new Error("503 Service Unavailable"));
      await loadShows();
      vi.setSystemTime(new Date("2030-01-01T12:04:00Z"));

      expect(await loadShows()).toMatchObject({ copy: null });
      expect(readFromMicrosoft).toHaveBeenCalledTimes(1);
      expect(Sentry.captureException).toHaveBeenCalledTimes(1);

      vi.setSystemTime(new Date("2030-01-01T12:05:00Z"));
      await loadShows();
      expect(readFromMicrosoft).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("searchShows", () => {
  beforeEach(() => {
    for (const name of Object.keys(production)) vi.stubEnv(name, "");
  });
  const names = async (term: string) => (await searchShows(term)).map((s) => s.name);

  it("finds a Show by its Name, Client, City or Venue, ignoring case", async () => {
    expect(await names("desert")).toEqual(["Birchline Desert Retreat"]);
    expect(await names("COPPERLEAF HEALTH")).toEqual(["Copperleaf Awards Night"]);
    expect(await names("charleston")).toEqual(["Northwind Customer Days"]);
    expect(await names("pine ridge")).toEqual(["Larkspur Partner Kickoff"]);
    expect(await names("Maya Chen")).toEqual([]);
    expect(await names("  ")).toEqual([]);
  });

  // As Events: undated first.
  it("lists up to 5, the latest Start Date first", async () => {
    inProduction();
    readFromMicrosoft.mockResolvedValue({
      listUrl: "https://contoso.sharepoint.com/sites/TeamSite/Lists/Shows",
      shows: [
        show({ id: "1", name: "Gala 2024", startsOn: "2024-05-01" }),
        show({ id: "2", name: "Gala 2027", startsOn: "2027-05-01" }),
        show({ id: "3", name: "Gala 2025", startsOn: "2025-05-01" }),
        show({ id: "4", name: "Gala someday", startsOn: null }),
        show({ id: "5", name: "Gala 2023", startsOn: "2023-05-01" }),
        show({ id: "6", name: "Gala 2026", startsOn: "2026-05-01" }),
        show({ id: "7", name: "Picnic 2028", startsOn: "2028-05-01" }),
      ],
    });

    expect(await names("gala")).toEqual(["Gala someday", "Gala 2027", "Gala 2026", "Gala 2025", "Gala 2024"]);
  });

  it("finds none while Microsoft can't be reached and there's no copy", async () => {
    inProduction();
    readFromMicrosoft.mockRejectedValue(new Error("503 Service Unavailable"));

    expect(await searchShows("gala")).toEqual([]);
  });

  // With no copy yet, the first search waits on Microsoft; Events, Inventory
  // and Gifts are answered beside it, so a slow Microsoft mustn't hold them up.
  it("gives up waiting on Microsoft after 2 seconds, finding none", async () => {
    inProduction();
    vi.useFakeTimers();
    try {
      readFromMicrosoft.mockReturnValue(new Promise(() => {}));
      let found: unknown;
      void searchShows("gala").then((shows) => (found = shows));

      await vi.advanceTimersByTimeAsync(1_900);
      expect(found).toBeUndefined();
      await vi.advanceTimersByTimeAsync(100);
      expect(found).toEqual([]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("dates an undated Show by its End Date", async () => {
    inProduction();
    readFromMicrosoft.mockResolvedValue({
      listUrl: "https://contoso.sharepoint.com/sites/TeamSite/Lists/Shows",
      shows: [
        show({ id: "1", name: "Gala 2026", startsOn: "2026-05-01" }),
        show({ id: "2", name: "Gala ends 2025", startsOn: null, endsOn: "2025-05-01" }),
        show({ id: "3", name: "Gala 2024", startsOn: "2024-05-01" }),
      ],
    });

    expect(await names("gala")).toEqual(["Gala 2026", "Gala ends 2025", "Gala 2024"]);
  });

  it("finds none in the public demo, which has no Shows", async () => {
    vi.stubEnv("DEMO_MODE", "1");

    expect(await searchShows("desert")).toEqual([]);
  });
});

function show(fields: Partial<import("./show").Show> & { id: string; name: string }) {
  return {
    client: null,
    eventLead: null,
    startsOn: null,
    endsOn: null,
    city: null,
    venue: null,
    division: null,
    url: `https://contoso.sharepoint.com/sites/TeamSite/Lists/Shows/${fields.id}_.000`,
    ...fields,
  };
}
