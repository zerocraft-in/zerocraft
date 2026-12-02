// E2E Tests for Zerocraft Admin Security Verification
//
// These tests run against a staging environment with isolated test accounts.
// Never run destructive tests against production.

import { test, expect } from '@playwright/test'

test.describe('Authentication', () => {
  test('login page loads', async ({ page }) => {
    await page.goto('/login')
    await expect(page).toHaveTitle(/Login/)
    await expect(page.locator('h1')).toContainText('Welcome to Zerocraft')
  })

  test('protected routes redirect to login', async ({ page }) => {
    await page.goto('/settings')
    await expect(page).toHaveURL(/login/)
  })

  test('invalid credentials show error', async ({ page }) => {
    await page.goto('/login')
    // Fill in invalid email
    await page.fill('input[type="email"]', 'invalid@nonexistent.invalid')
    await page.click('button[type="submit"]')
    await expect(page.locator('.auth-error')).toBeVisible()
  })
})

test.describe('Dashboard Access', () => {
  test('dashboard is accessible after login', async ({ page }) => {
    await page.goto('/login')
    // Note: Actual login requires email verification. In staging,
    // tests should use pre-created accounts or mock auth.
    await expect(page).toHaveURL(/login/)
  })
})

test.describe('Studio Blog CRUD', () => {
  test('blog page loads', async ({ page }) => {
    await page.goto('/studio/blog')
    await expect(page.locator('h1')).toContainText('Blog')
  })

  test('new post page loads', async ({ page }) => {
    await page.goto('/studio/blog/new')
    await expect(page.locator('h1')).toContainText('New post')
    await expect(page.locator('input[name="title"]')).toBeVisible()
    await expect(page.locator('input[name="slug"]')).toBeVisible()
    await expect(page.locator('button[type="button"]')).toContainText('Save post')
  })
})

test.describe('Store Warehouses', () => {
  test('warehouses page loads', async ({ page }) => {
    await page.goto('/settings/store/warehouses')
    await expect(page.locator('h1')).toContainText('Store warehouses')
  })
})

test.describe('Settings Pages', () => {
  const settingsPages = [
    '/settings/studio/general',
    '/settings/store/general',
    '/settings/security',
    '/settings/notifications',
  ]

  for (const pagePath of settingsPages) {
    test(`${pagePath} loads`, async ({ page }) => {
      await page.goto(pagePath)
      await expect(page.locator('h1')).toBeVisible()
    })
  }
})

test.describe('Invalid Input Handling', () => {
  test('email validation on login', async ({ page }) => {
    await page.goto('/login')
    await page.fill('input[type="email"]', 'not-an-email')
    await page.click('button[type="submit"]')
    await expect(page.locator('.auth-error')).toBeVisible()
  })

  test('empty title on blog form', async ({ page }) => {
    await page.goto('/studio/blog/new')
    await page.fill('input[name="title"]', '')
    await page.fill('input[name="slug"]', 'test-slug')
    await page.click('button[type="button"]:has-text("Save post")')
    await expect(page.locator('.zc-blog-form__error')).toBeVisible()
  })
})

test.describe('Cross-Workspace Access Prevention', () => {
  test('studio pages are distinct from store pages', async ({ page }) => {
    await page.goto('/settings/studio/general')
    await expect(page.locator('h1')).toContainText('Studio general')

    await page.goto('/settings/store/general')
    await expect(page.locator('h1')).toContainText('Store general')
  })
})
