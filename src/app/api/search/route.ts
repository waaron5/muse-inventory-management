import { currentSession } from "@/server/auth";
import { loaders } from "@/server/loaders";
import { searchShows } from "@/server/shows";

// Longer than any name, SKU or P&L Code.
const MAX_QUERY = 100;

// Global search's results as you type: seen by everyone signed in, and by no
// one else. Shows come from their shared copy, never failing the rest.
export async function GET(request: Request) {
  if (!(await currentSession())) return new Response("Sign in to search.", { status: 401 });

  const q = (new URL(request.url).searchParams.get("q") ?? "").slice(0, MAX_QUERY);
  const [found, shows] = await Promise.all([loaders.search(q), searchShows(q)]);
  return Response.json({ ...found, shows }, { headers: { "Cache-Control": "private, no-store" } });
}
