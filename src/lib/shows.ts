import { isDemo } from "./demo";

/** Shows (ADR 0018) are in the menu and at /shows everywhere but the public demo. */
export function showsOn(env: Record<string, string | undefined> = process.env): boolean {
  return !isDemo(env);
}
