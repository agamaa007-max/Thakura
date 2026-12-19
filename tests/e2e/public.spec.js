import { test, expect } from '@playwright/test';

test.describe('Thakura public website & navigation', () => {
  test('navigates key marketing routes without errors', async ({ page }) => {
    await page.goto('http://localhost:5173/');
    await expect(page.getByText('Your Business Finances.')).toBeVisible();
    await page.getByRole('link', { name: 'Pricing' }).first().click();
    await expect(page.getByText('Pricing designed to scale')).toBeVisible();
    await page.getByRole('link', { name: 'Security' }).first().click();
    await expect(page.getByText('Engineered to protect sensitive business finances')).toBeVisible();
    await page.getByRole('link', { name: 'Contact' }).first().click();
    await expect(page.getByText('Get in touch with Thakura')).toBeVisible();
  });

  test('redirects unauthenticated /app access to /login', async ({ page }) => {
    await page.goto('http://localhost:5173/app');
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByText('Welcome back')).toBeVisible();
  });

  test('responsive layout has no horizontal overflow on mobile 390px', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('http://localhost:5173/');
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(overflow).toBe(false);
  });
});
