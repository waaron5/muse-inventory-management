import { connection } from "next/server";
import type { ReactNode } from "react";
import { ButtonLink } from "@/components/button";
import { LinkedRow } from "@/components/linked-row";
import { ListScrollArea } from "@/components/list-page";
import { PageTitle, TopRow } from "@/components/page-header";
import { RowText } from "@/components/row-list";
import { formatAgo, formatDay, formatShortDays } from "@/lib/format";
import { cn } from "@/lib/utils";
import { loadShows, type Show } from "@/server/shows";

// Every Show opens in Microsoft Lists, where it's edited, in a tab of its own.
const newTab = { target: "_blank", rel: "noopener noreferrer" } as const;

/**
 * Every Show on Muse's list, earliest Start Date first and undated last, as
 * the list's All Items view names its columns. Read-only: the list's own
 * link and each row lead to Microsoft Lists.
 */
export async function ShowsList() {
  await connection();
  const { copy, listUrl } = await loadShows();
  const openList = (
    <ButtonLink look="secondary" href={listUrl} {...newTab}>
      Open in Microsoft Lists
    </ButtonLink>
  );

  return (
    <>
      <ShowsHeader updated={copy && `Updated ${formatAgo(copy.fetchedAt)}`} action={openList} />
      <ListScrollArea label="Shows list">
        {!copy ? (
          <p className="py-8 text-subtle">
            Can&apos;t reach Microsoft Lists right now.{" "}
            <a href={listUrl} {...newTab} className="text-cyan-ink hover:underline">
              Open it there
            </a>
          </p>
        ) : copy.shows.length === 0 ? (
          <p className="py-8 text-subtle">No Shows yet.</p>
        ) : (
          <ShowRows shows={copy.shows} />
        )}
      </ListScrollArea>
    </>
  );
}

// As a main list's header: the action shares the top row from 800px, and sits
// beside the title on phone. Shows have no Settings, so no gear, and no search.
function ShowsHeader({ updated, action }: { updated?: string | null; action?: ReactNode }) {
  return (
    <>
      <TopRow action={action} />
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1">
          <PageTitle>Shows</PageTitle>
          {updated && <p className="text-[14px] leading-6 text-subtle">{updated}</p>}
        </div>
        {action && <div className="rail:hidden">{action}</div>}
      </div>
    </>
  );
}

function ShowRows({ shows }: { shows: Show[] }) {
  return (
    <>
      {/* Show Name takes the spare width; as the list narrows, Division, then
          Venue, then City give way. */}
      <table className="hidden w-full min-w-[600px] table-fixed rail:table">
        <thead>
          <tr className="border-b border-line text-left text-[13px] text-subtle">
            <th className="px-3 py-2 font-medium">Show Name</th>
            <th className="w-40 px-3 py-2 font-medium">Client</th>
            <th className="w-36 px-3 py-2 font-medium">Event Lead</th>
            <th className="w-32 px-3 py-2 font-medium">Start Date</th>
            <th className="w-32 px-3 py-2 font-medium">End Date</th>
            <th className="w-32 px-3 py-2 font-medium @max-[900px]:hidden">City</th>
            <th className="w-40 px-3 py-2 font-medium @max-[1000px]:hidden">Venue</th>
            <th className="w-28 px-3 py-2 font-medium @max-[1100px]:hidden">Division</th>
          </tr>
        </thead>
        <tbody>
          {shows.map((show) => (
            <LinkedRow key={show.id} href={show.url} newTab className="h-16 border-b border-line hover:bg-row-hover">
              <td className="px-3 py-2">
                <a href={show.url} {...newTab} className="flex flex-col">
                  <RowText name={show.name} />
                </a>
              </td>
              <Cell>{show.client}</Cell>
              <Cell>{show.eventLead}</Cell>
              <Cell>{show.startsOn && formatDay(show.startsOn)}</Cell>
              <Cell>{show.endsOn && formatDay(show.endsOn)}</Cell>
              <Cell className="@max-[900px]:hidden">{show.city}</Cell>
              <Cell className="@max-[1000px]:hidden">{show.venue}</Cell>
              <Cell className="@max-[1100px]:hidden">{show.division}</Cell>
            </LinkedRow>
          ))}
        </tbody>
      </table>

      {/* Phone: the name, then its Client and days beneath, as Events. */}
      <ul className="-mx-4 rail:hidden">
        {shows.map((show) => (
          <li
            key={show.id}
            className="relative flex min-h-16 items-center gap-3 border-b border-line px-4 py-2 active:bg-row-hover"
          >
            <a href={show.url} {...newTab} className="flex min-w-0 flex-1 flex-col after:absolute after:inset-0">
              <RowText name={show.name} detail={phoneDetail(show)} />
            </a>
          </li>
        ))}
      </ul>
    </>
  );
}

// Text that's too long for its column, with the whole of it on hover.
function Cell({ className, children }: { className?: string; children: string | null }) {
  return (
    <td className={cn("truncate px-3 py-2", className)} title={children ?? undefined}>
      {children}
    </td>
  );
}

function phoneDetail(show: Show) {
  const from = show.startsOn ?? show.endsOn;
  const days = from && formatShortDays(from, show.endsOn ?? from);
  return [show.client, days, show.city].filter(Boolean).join(" · ") || undefined;
}

export function ShowsSkeleton() {
  return (
    <>
      <ShowsHeader />
      <div aria-hidden className="flex flex-col gap-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-16 rounded-md bg-fill" />
        ))}
      </div>
    </>
  );
}
