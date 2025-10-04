import { test, expect } from '@playwright/test';

test.describe('Sign Up Password Verification', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/signup');
  });

  test('should display password requirements', async ({ page }) => {
    await expect(page.locator('text=Password must contain:')).toBeVisible();
    await expect(page.locator('text=At least 8 characters')).toBeVisible();
    await expect(page.locator('text=One uppercase letter')).toBeVisible();
    await expect(page.locator('text=One lowercase letter')).toBeVisible();
    await expect(page.locator('text=One number')).toBeVisible();
    await expect(page.locator('text=One special character')).toBeVisible();
  });

  test('should show confirm password field', async ({ page }) => {
    await expect(page.locator('label:has-text("Confirm Password")')).toBeVisible();
    await expect(page.locator('input[type="password"]').nth(1)).toBeVisible();
  });

  test('should validate password requirements in real-time', async ({ page }) => {
    const passwordInput = page.locator('input[type="password"]').first();

    // Type a password that doesn't meet requirements
    await passwordInput.fill('weak');

    // Check that requirements are still gray/inactive
    await expect(page.locator('text=At least 8 characters')).toHaveClass(/text-gray-400/);
    await expect(page.locator('text=One uppercase letter')).toHaveClass(/text-gray-400/);

    // Type a stronger password
    await passwordInput.fill('StrongPass123!');

    // Check that requirements turn green
    await expect(page.locator('text=At least 8 characters')).toHaveClass(/text-green-600/);
    await expect(page.locator('text=One uppercase letter')).toHaveClass(/text-green-600/);
    await expect(page.locator('text=One lowercase letter')).toHaveClass(/text-green-600/);
    await expect(page.locator('text=One number')).toHaveClass(/text-green-600/);
    await expect(page.locator('text=One special character')).toHaveClass(/text-green-600/);
  });

  test('should show error when passwords do not match', async ({ page }) => {
    const passwordInput = page.locator('input[type="password"]').first();
    const confirmPasswordInput = page.locator('input[type="password"]').nth(1);

    await passwordInput.fill('StrongPass123!');
    await confirmPasswordInput.fill('DifferentPass123!');

    await expect(page.locator('text=Passwords do not match')).toBeVisible();
  });

  test('should hide password mismatch error when passwords match', async ({ page }) => {
    const passwordInput = page.locator('input[type="password"]').first();
    const confirmPasswordInput = page.locator('input[type="password"]').nth(1);

    await passwordInput.fill('StrongPass123!');
    await confirmPasswordInput.fill('DifferentPass123!');

    // Error should be visible
    await expect(page.locator('text=Passwords do not match')).toBeVisible();

    // Fix the password
    await confirmPasswordInput.fill('StrongPass123!');

    // Error should be hidden
    await expect(page.locator('text=Passwords do not match')).not.toBeVisible();
  });

  test('should prevent submission with weak password', async ({ page }) => {
    await page.fill('input[type="text"]', 'John Doe');
    await page.fill('input[type="email"]', 'john@example.com');
    await page.fill('input[type="password"]', 'weak'); // First password field
    await page.locator('input[type="password"]').nth(1).fill('weak'); // Confirm password field

    // Mock Firebase to prevent actual calls
    await page.route('**/*', (route, request) => {
      if (request.url().includes('firebase') || request.url().includes('google')) {
        route.abort();
      } else {
        route.continue();
      }
    });

    await page.click('button[type="submit"]');

    // Should show password requirements error in the general error div
    await expect(page.locator('.bg-red-50')).toContainText('Password must be at least 8 characters long');
  });

  test('should prevent submission when passwords do not match', async ({ page }) => {
    await page.fill('input[type="text"]', 'John Doe');
    await page.fill('input[type="email"]', 'john@example.com');
    await page.fill('input[type="password"]', 'StrongPass123!');
    await page.locator('input[type="password"]').nth(1).fill('DifferentPass123!');

    // Mock Firebase to prevent actual calls
    await page.route('**/*', (route, request) => {
      if (request.url().includes('firebase') || request.url().includes('google')) {
        route.abort();
      } else {
        route.continue();
      }
    });

    await page.click('button[type="submit"]');

    // Should show password mismatch error in the general error div
    await expect(page.locator('.bg-red-50')).toContainText('Passwords do not match');
  });

  test('should allow submission with valid password and confirmation', async ({ page }) => {
    await page.fill('input[type="text"]', 'John Doe');
    await page.fill('input[type="email"]', 'john@example.com');
    await page.fill('input[type="password"]', 'StrongPass123!');
    await page.locator('input[type="password"]').nth(1).fill('StrongPass123!');

    // Mock Firebase to prevent actual calls but allow form submission
    await page.route('**/*', (route, request) => {
      if (request.url().includes('firebase') || request.url().includes('google')) {
        route.abort();
      } else {
        route.continue();
      }
    });

    await page.click('button[type="submit"]');

    // Should show loading state briefly, then error because of mocked Firebase
    await expect(page.locator('button[type="submit"]')).toHaveText('Creating account...', { timeout: 1000 });
  });

  test('should test various password strength scenarios', async ({ page }) => {
    const passwordInput = page.locator('input[type="password"]').first();

    // Test scenarios
    const scenarios = [
      { password: 'short', expectValid: false, reason: 'too short' },
      { password: 'nouppercase123!', expectValid: false, reason: 'no uppercase' },
      { password: 'NOLOWERCASE123!', expectValid: false, reason: 'no lowercase' },
      { password: 'NoNumbers!', expectValid: false, reason: 'no numbers' },
      { password: 'NoSpecialChars123', expectValid: false, reason: 'no special chars' },
      { password: 'ValidPass123!', expectValid: true, reason: 'valid password' },
    ];

    for (const scenario of scenarios) {
      await passwordInput.fill(scenario.password);

      if (scenario.expectValid) {
        // All requirements should be green
        await expect(page.locator('text=At least 8 characters')).toHaveClass(/text-green-600/);
        await expect(page.locator('text=One uppercase letter')).toHaveClass(/text-green-600/);
        await expect(page.locator('text=One lowercase letter')).toHaveClass(/text-green-600/);
        await expect(page.locator('text=One number')).toHaveClass(/text-green-600/);
        await expect(page.locator('text=One special character')).toHaveClass(/text-green-600/);
      } else {
        // At least one requirement should be gray
        const grayRequirements = page.locator('li.text-gray-400');
        const count = await grayRequirements.count();
        expect(count).toBeGreaterThan(0);
      }
    }
  });
});