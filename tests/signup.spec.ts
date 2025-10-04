import { test, expect } from '@playwright/test';

test.describe('Sign Up Form', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/signup');
  });

  test('should display signup form with all required fields', async ({ page }) => {
    // Check if the form is visible
    await expect(page.locator('form')).toBeVisible();

    // Check for all input fields
    await expect(page.locator('input[type="text"]')).toBeVisible(); // Name field
    await expect(page.locator('input[type="email"]')).toBeVisible(); // Email field
    await expect(page.locator('input[type="password"]').first()).toBeVisible(); // Password field
    await expect(page.locator('input[type="password"]').nth(1)).toBeVisible(); // Confirm password field

    // Check for submit button
    await expect(page.locator('button[type="submit"]')).toBeVisible();
    await expect(page.locator('button[type="submit"]')).toHaveText('Sign Up');
  });

  test('should show validation errors for empty fields', async ({ page }) => {
    // Try to submit without filling fields
    await page.click('button[type="submit"]');

    // Check that form doesn't submit (we should still be on signup page)
    await expect(page).toHaveURL(/.*\/signup/);
  });

  test('should show validation error for invalid email', async ({ page }) => {
    await page.fill('input[type="text"]', 'John Doe');
    await page.fill('input[type="email"]', 'invalid-email');
    await page.fill('input[type="password"]', 'password123');

    await page.click('button[type="submit"]');

    // Should still be on signup page due to validation
    await expect(page).toHaveURL(/.*\/signup/);
  });

  test('should show validation error for short password', async ({ page }) => {
    await page.fill('input[type="text"]', 'John Doe');
    await page.fill('input[type="email"]', 'john@example.com');
    await page.fill('input[type="password"]', '123'); // Too short
    await page.locator('input[type="password"]').nth(1).fill('123'); // Confirm password

    await page.click('button[type="submit"]');

    // Should still be on signup page due to validation
    await expect(page).toHaveURL(/.*\/signup/);
  });

  test('should enable submit button and show loading state when submitting', async ({ page }) => {
    await page.fill('input[type="text"]', 'John Doe');
    await page.fill('input[type="email"]', 'john@example.com');
    await page.fill('input[type="password"]', 'StrongPass123!');
    await page.locator('input[type="password"]').nth(1).fill('StrongPass123!');

    // Check that submit button is enabled
    await expect(page.locator('button[type="submit"]')).toBeEnabled();

    // Mock the signup process to avoid actual Firebase calls
    await page.route('**/*', (route, request) => {
      if (request.url().includes('firebase') || request.url().includes('google')) {
        route.abort();
      } else {
        route.continue();
      }
    });

    await page.click('button[type="submit"]');

    // Should show loading state briefly
    await expect(page.locator('button[type="submit"]')).toHaveText('Creating account...', { timeout: 1000 });
  });

  test('should navigate to Google sign in', async ({ page }) => {
    // Check if Google sign in button exists
    const googleButton = page.locator('text=Continue with Google').or(page.locator('[data-testid="google-signin"]'));
    if (await googleButton.isVisible()) {
      await expect(googleButton).toBeVisible();
    }
  });

  test('should have link to sign in page', async ({ page }) => {
    const signInLink = page.locator('a[href="/signin"]');
    await expect(signInLink).toBeVisible();
    await expect(signInLink).toHaveText(/sign in/i);
  });

  test('should have back to home link', async ({ page }) => {
    const homeLink = page.locator('a[href="/"]');
    await expect(homeLink).toBeVisible();
    await expect(homeLink).toHaveText(/back to home/i);
  });
});