import { expect, test } from "@playwright/test";

const routeExamples = [
  { label: "safari", slug: "7-days-tarangire-manyara-ngorongoro-and-serengeti-adventure" },
  { label: "Kilimanjaro", slug: "10-days-off-the-beaten-track-north-tanzania" },
  { label: "Zanzibar", slug: "5-day-zanzibar-island-tour" },
  { label: "safari and Zanzibar", slug: "8-days-honeymoon-tanzania-zanzibar" },
];

for (const route of routeExamples) {
  test(`opens and closes the ${route.label} route explorer without console errors`, async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") consoleErrors.push(message.text());
    });

    await page.goto(`/trip/${route.slug}`, { waitUntil: "domcontentloaded" });
    const openRouteExplorer = page.getByRole("button", { name: "Open the full itinerary route explorer" });
    await expect(openRouteExplorer).toBeVisible();

    const itineraryDays = page.locator("#itinerary article[role=button]");
    const dayCount = await itineraryDays.count();
    await expect(page.locator(".trip-route-marker")).toHaveCount(dayCount);

    if (dayCount > 1) {
      await itineraryDays.nth(1).click();
      await expect(page.locator(".trip-route-marker.is-active")).toHaveText("2");
    }

    await openRouteExplorer.click();
    const dialog = page.getByRole("dialog", { name: "Explore the complete itinerary route" });
    await expect(dialog).toBeVisible();
    const fitRoute = dialog.getByRole("button", { name: "Fit the entire route in the map" });
    await expect(fitRoute).toBeVisible();
    await fitRoute.click();
    await expect(dialog.getByText("Accommodation")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await openRouteExplorer.click();
    await expect(dialog).toBeVisible();
    await page.locator('[data-state="open"].inset-0').click({ position: { x: 5, y: 5 } });
    await expect(dialog).toBeHidden();
    expect(consoleErrors).toEqual([]);
  });
}
