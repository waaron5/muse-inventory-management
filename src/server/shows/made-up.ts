import type { Show } from "./show";

// Local, preview and test runs list these instead of Microsoft's (ADR 0018).
// Every name is invented, never a Muse client or person, since the public
// repo is an export of main (ADR 0016).

export const MADE_UP_LIST_URL = "https://example.sharepoint.com/sites/Shows/Lists/Shows/AllItems.aspx";

const itemUrl = (id: number) => `https://example.sharepoint.com/sites/Shows/Lists/Shows/DispForm.aspx?ID=${id}`;

export const madeUpShows: Show[] = [
  {
    id: "1", name: "Ivorypeak Spring Summit", client: "Ivorypeak", eventLead: "Maya Chen",
    startsOn: "2027-03-08", endsOn: "2027-03-11", city: "San Diego", venue: "Harbor Hotel", division: "Corporate", url: itemUrl(1),
  },
  {
    id: "2", name: "Birchline Desert Retreat", client: "Birchline", eventLead: "Sam Ortiz",
    startsOn: "2027-01-19", endsOn: "2027-01-22", city: "Scottsdale", venue: "Mesa Verde Resort", division: "Incentive", url: itemUrl(2),
  },
  {
    id: "3", name: "Larkspur Partner Kickoff", client: "Larkspur Software", eventLead: null,
    startsOn: "2027-02-02", endsOn: "2027-02-04", city: "Lakeside", venue: "Pine Ridge Lodge", division: "Corporate", url: itemUrl(3),
  },
  {
    id: "4", name: "Copperleaf Awards Night", client: "Copperleaf Health", eventLead: "Priya Patel",
    startsOn: "2027-04-15", endsOn: "2027-04-15", city: "Chicago", venue: null, division: null, url: itemUrl(4),
  },
  {
    id: "5", name: "Northwind Customer Days", client: "Northwind Labs", eventLead: "Maya Chen",
    startsOn: "2027-05-24", endsOn: "2027-05-27", city: "Charleston", venue: "Tidewater Inn", division: "Corporate", url: itemUrl(5),
  },
  {
    id: "6", name: "Harborview Fall Roadshow", client: "Harborview Partners", eventLead: "Sam Ortiz",
    startsOn: null, endsOn: null, city: null, venue: null, division: "Incentive", url: itemUrl(6),
  },
];
