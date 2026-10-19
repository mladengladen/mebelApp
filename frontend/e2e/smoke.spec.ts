import { test, expect } from '@playwright/test'

// Phase 1: Playwright shell only. Full scenarios land in Release readiness.
test('home page loads', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('banner')).toBeVisible()
})
