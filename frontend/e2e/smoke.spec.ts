import { test, expect } from '@playwright/test'

test.describe('shop smoke', () => {
  test('home page loads with brand and nav', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('banner')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Mebel' }).first()).toBeVisible()
  })

  test('catalog browse opens from the categories menu', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: /categories|категории/i }).click()
    await page.getByRole('dialog').getByRole('link', { name: /all categories|сите категории/i }).click()
    await expect(page).toHaveURL(/\/articles/)
    await expect(page.getByRole('banner')).toBeVisible()
  })

  test('login page is reachable', async ({ page }) => {
    await page.goto('/login')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.locator('input[type="email"], input[name="email"]').first()).toBeVisible()
  })

  test('legal privacy page loads', async ({ page }) => {
    await page.goto('/legal/privacy')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  })

  test('cart drawer opens from header', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: /cart|кошница/i }).click()
    await expect(page.getByRole('dialog').or(page.locator('[aria-modal="true"]')).first()).toBeVisible({
      timeout: 10_000,
    })
  })
})

test.describe('mobile viewport', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('home has no horizontal overflow', async ({ page }) => {
    await page.goto('/')
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth)
    const clientWidth = await page.evaluate(() => document.documentElement.clientWidth)
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 1)
  })
})
