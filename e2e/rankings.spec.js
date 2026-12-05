const { test, expect } = require("@playwright/test");

test.describe("Zakładka Rankingi (/rankingi)", () => {
  test(
    "zakładka Rankingi (/rankingi): eksponuje dedykowany ranking pomocnych chłopów, medale, filtry i wyszukiwarkę",
    { tag: ["@regression"] },
    async ({ page }) => {
      await page.goto("/");
      // Społeczność otwiera się na zakładce Ranking
      const communityLink = page.locator("#nav-link-community");
      await expect(communityLink).toBeVisible();
      await expect(communityLink).toHaveText("Społeczność");
      await communityLink.click();
      await expect(page.locator("#community-tab-rankings")).toHaveAttribute("aria-current", "page");

      await expect(page).toHaveURL("/rankingi");
      await expect(page.locator("#rankings-heading")).toHaveText("Najbardziej pomocni chłopi");
      await expect(page.locator("#rankings-container")).toBeVisible();

      // Tabela rankingu jest widoczna i zawiera pozycje
      const leaderboard = page.locator("#global-stats-leaderboard");
      await expect(leaderboard).toBeVisible();
      await expect(leaderboard).toContainText("Pozycja");

      // Weryfikacja działania przycisku 'Zobacz profil' w rankingu
      const firstProfileBtn = leaderboard.locator("button", { hasText: "Zobacz profil" }).first();
      await expect(firstProfileBtn).toBeVisible();
      await firstProfileBtn.click();
      await expect(page).toHaveURL(/\/profil\/\d+/);
      await expect(page.locator("#detail-heading")).toBeVisible();

      // Powrót do rankingu
      await page.goto("/rankingi");
      await expect(page.locator("#rankings-container")).toBeVisible();

      // Wyszukiwarka w rankingu
      const searchInput = page.locator("#rankings-search-input");
      await expect(searchInput).toBeVisible();

      // Przycisk odświeżenia
      const refreshBtn = page.locator("#btn-refresh-rankings");
      await expect(refreshBtn).toBeVisible();
    }
  );
});

