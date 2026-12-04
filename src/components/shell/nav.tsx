"use client";

import { CalendarBlank, Gift, Package, Ticket } from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment, Suspense } from "react";
import { cn } from "@/lib/utils";

const events = { href: "/events", label: "Events", Icon: CalendarBlank };
const shows = { href: "/shows", label: "Shows", Icon: Ticket };
const stock = [
  { href: "/inventory", label: "Inventory", Icon: Package },
  { href: "/gifts", label: "Gifts", Icon: Gift },
];

type Section = typeof events;

// Events and Shows, then a hairline, then Inventory and Gifts. Shows are left
// out of the public demo (ADR 0018).
function sectionGroups(withShows: boolean): Section[][] {
  return [withShows ? [events, shows] : [events], stock];
}

type IsCurrent = (href: string) => boolean;

function useCurrent(): IsCurrent {
  const pathname = usePathname();
  return (href) => pathname === href || pathname.startsWith(`${href}/`);
}

// On a route whose id is only known at request time (an item page), the
// pathname suspends; the shell stays prerendered with nothing marked current
// until it streams in.
const noneCurrent: IsCurrent = () => false;

/**
 * The sidebar's sections: a labelled rail at 800–1023px, full rows from 1024px.
 * The current one's icon is filled, as in Dropbox; Lucide has no filled icons,
 * so these are Phosphor's, outlined at rest.
 */
export function SideNav({ shows }: { shows: boolean }) {
  return (
    <Suspense fallback={<SideNavLinks isCurrent={noneCurrent} shows={shows} />}>
      <CurrentSideNav shows={shows} />
    </Suspense>
  );
}

function CurrentSideNav({ shows }: { shows: boolean }) {
  return <SideNavLinks isCurrent={useCurrent()} shows={shows} />;
}

function SideNavLinks({ isCurrent, shows }: { isCurrent: IsCurrent; shows: boolean }) {
  return (
    <nav className="flex w-full flex-col items-center gap-1 lg:items-stretch">
      {sectionGroups(shows).map((group, i) => (
        <Fragment key={group[0].href}>
          {/* The menus' hairline (MenuSeparator) between the groups. */}
          {i > 0 && <div aria-hidden className="my-1 w-full border-t border-line" />}
          {group.map(({ href, label, Icon }) => {
            const current = isCurrent(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "flex h-[58px] w-[60px] flex-col items-center justify-center gap-0.5 rounded-md text-[12px] leading-[14px] text-ink hover:bg-hover",
                  "lg:h-10 lg:w-full lg:flex-row lg:justify-start lg:gap-3 lg:px-3 lg:text-[15px] lg:leading-6",
                  current && "bg-selected font-medium hover:bg-selected",
                )}
              >
                <Icon
                  size={20}
                  weight={current ? "fill" : "regular"}
                  aria-hidden
                  className={current ? "text-ink" : "text-subtle"}
                />
                {label}
              </Link>
            );
          })}
        </Fragment>
      ))}
    </nav>
  );
}

/** The phone top bar's sections, as underlined tabs, with the same hairline between the groups. */
export function TopNav({ shows }: { shows: boolean }) {
  return (
    <Suspense fallback={<TopNavLinks isCurrent={noneCurrent} shows={shows} />}>
      <CurrentTopNav shows={shows} />
    </Suspense>
  );
}

function CurrentTopNav({ shows }: { shows: boolean }) {
  return <TopNavLinks isCurrent={useCurrent()} shows={shows} />;
}

function TopNavLinks({ isCurrent, shows }: { isCurrent: IsCurrent; shows: boolean }) {
  return (
    <nav className="flex items-center gap-6">
      {sectionGroups(shows).map((group, i) => (
        <Fragment key={group[0].href}>
          {i > 0 && <div aria-hidden className="h-5 border-l border-line" />}
          {group.map(({ href, label }) => {
            const current = isCurrent(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "flex h-10 items-center font-medium text-subtle",
                  current && "text-ink shadow-[inset_0_-2px_0_var(--ink)]",
                )}
              >
                {label}
              </Link>
            );
          })}
        </Fragment>
      ))}
    </nav>
  );
}
