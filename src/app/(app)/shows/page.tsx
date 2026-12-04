import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ListPage } from "@/components/list-page";
import { showsOn } from "@/lib/shows";
import { ShowsList, ShowsSkeleton } from "./shows-list";

export const metadata: Metadata = { title: "Shows" };

/** Muse's Shows list from Microsoft 365, read-only (ADR 0018). Not in the demo. */
export default function ShowsPage() {
  if (!showsOn()) notFound();
  return (
    <ListPage>
      <Suspense fallback={<ShowsSkeleton />}>
        <ShowsList />
      </Suspense>
    </ListPage>
  );
}
