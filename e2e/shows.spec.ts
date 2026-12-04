import { expect, test } from "@playwright/test";
import { signInAsNewPerson } from "./sign-in";

// Locally and in previews, Shows are the made-up ones (ADR 0018).
test("opens Shows from the menu, earliest first, each row opening Microsoft Lists in a new tab", async ({ page }) => {
  await signInAsNewPerson(page, "Shows Tester");
  await page.goto("/events");

  // The sections, not the Events tabs.
  const nav = page
    .getByRole("navigation")
    .filter({ visible: true, has: page.getByRole("link", { name: "Gifts", exact: true }) });
  await expect(nav.getByRole("link")).toHaveText(["Events", "Shows", "Inventory", "Gifts"]);
  await nav.getByRole("link", { name: "Shows" }).click();

  await expect(page.getByRole("heading", { level: 1, name: "Shows" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Shows" })).toHaveAttribute("aria-current", "page");
  await expect(page.getByText(/^Updated (just now|\d+ min ago)$/)).toBeVisible();
  await expect(page.getByRole("link", { name: "Open in Microsoft Lists" }).filter({ visible: true })).toHaveAttribute("target", "_blank");

  const shows = page.getByRole("region", { name: "Shows list" }).getByRole("link").filter({ visible: true });
  await expect(shows.first()).toContainText("Birchline Desert Retreat");
  await expect(shows.last()).toContainText("Harborview Fall Roadshow");
  await expect(shows.first()).toHaveAttribute("target", "_blank");
  await expect(shows.first()).toHaveAttribute("href", /^https:\/\/example\.sharepoint\.com\//);
});
