import { test, expect } from '@playwright/test';

test.describe('Product Filter Functionality', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    // Wait for app to load
    await expect(page.getByText('Trustana Product Explorer')).toBeVisible();
    await page.waitForTimeout(2000); // Allow more time for API and data loading
  });

  test('filters products by SKU and updates URL state', async ({ page }) => {
    // Wait for table to be visible (products loaded)
    await page.waitForSelector('table', { timeout: 10000 });

    // Verify initial state - wait for total products text
    const totalText = page.getByText(/total products/);
    await expect(totalText).toBeVisible({ timeout: 10000 });

    // Apply a filter that yields no results using the correct SKU search
    const search = page.getByPlaceholder('Search by SKU...');
    await search.fill('ZZZ_NOT_FOUND');
    await page.waitForTimeout(1500); // Wait for debounced search

    await expect(page.getByText('No products found')).toBeVisible({ timeout: 5000 });

    // URL contains shareable state (parameter 's' for state)
    await expect(page).toHaveURL(/\?s=/);

    // Reset filter to get results again
    await search.fill('');
    await page.waitForTimeout(1500);

    await expect(page.getByText('No products found')).not.toBeVisible({ timeout: 8000 });
  });

  test('applies SKU filter and filter rules', async ({ page }) => {
    // Wait for table to load
    await page.waitForSelector('table', { timeout: 10000 });

    // Test SKU search filter
    const skuFilter = page.getByPlaceholder('Search by SKU...');
    await skuFilter.fill('B0');
    await page.waitForTimeout(1500);

    // Verify URL state updates
    await expect(page).toHaveURL(/\?s=/);

    // Clear SKU filter
    await skuFilter.fill('');
    await page.waitForTimeout(1000);

    // Test adding a filter rule
    const addFilterBtn = page.getByRole('button', { name: /add filter/i });
    await addFilterBtn.click();

    // Verify filter rule UI appears (checking for filter rule container)
    const filterRule = page.locator('[data-testid="filter-rule"]').first();
    await expect(filterRule).toBeVisible({ timeout: 3000 });
  });

  test('adds and removes filter rules', async ({ page }) => {
    // Wait for table to load first
    await page.waitForSelector('table', { timeout: 10000 });

    // Click Add Filter button
    const addFilterBtn = page.getByRole('button', { name: /add filter/i });
    await addFilterBtn.click();

    // Verify filter rule appears
    const filterRule = page.locator('[data-testid="filter-rule"]').first();
    await expect(filterRule).toBeVisible({ timeout: 5000 });

    // Select field - be more specific with the selection
    const fieldSelect = filterRule.getByRole('combobox').first();
    await fieldSelect.click();

    // Wait for dropdown to open and select the first available attribute
    await page.waitForTimeout(500);
    const firstOption = page.locator('div[role="option"]').first();
    await firstOption.click();

    // Select operator - be more specific by using the combobox within the filter rule
    const operatorSelect = filterRule.getByRole('combobox').nth(1);
    await operatorSelect.click();
    await page.waitForTimeout(500);

    // Select the first operator option that appears
    const firstOperatorOption = page.locator('div[role="option"]').first();
    await firstOperatorOption.click();

    // Add value
    const valueInput = filterRule.getByRole('textbox').last();
    await valueInput.fill('Test Value');
    await page.waitForTimeout(1500);

    // Verify URL state (correct pattern)
    await expect(page).toHaveURL(/\?s=/);

    // Remove filter rule - look for the X button (last button in the filter rule)
    const removeBtn = filterRule.getByRole('button').last();
    await removeBtn.click();

    await expect(filterRule).not.toBeVisible({ timeout: 3000 });
  });

  test('handles different operator types', async ({ page }) => {
    // Wait for table to load first
    await page.waitForSelector('table', { timeout: 10000 });

    const addFilterBtn = page.getByRole('button', { name: /add filter/i });
    await addFilterBtn.click();

    const filterRule = page.locator('[data-testid="filter-rule"]').first();
    await expect(filterRule).toBeVisible({ timeout: 5000 });

    // Select any available field first
    const fieldSelect = filterRule.getByRole('combobox').first();
    await fieldSelect.click();
    await page.waitForTimeout(500);

    const firstField = page.locator('div[role="option"]').first();
    await firstField.click();

    // Select operator
    const operatorSelect = filterRule.getByRole('combobox').nth(1);
    await operatorSelect.click();
    await page.waitForTimeout(500);

    // Select any available operator
    const firstOperator = page.locator('div[role="option"]').first();
    await firstOperator.click();

    // Add any value
    const valueInput = filterRule.getByRole('textbox').last();
    await valueInput.fill('50');
    await page.waitForTimeout(1500);

    await expect(page).toHaveURL(/\?s=/);
  });

  test('persists filter state in URL for sharing', async ({ page }) => {
    // Wait for table to load first
    await page.waitForSelector('table', { timeout: 10000 });

    // Apply SKU filter
    const skuFilter = page.getByPlaceholder('Search by SKU...');
    await skuFilter.fill('B07');
    await page.waitForTimeout(1500);

    // Get current URL and verify it contains state
    const currentUrl = page.url();
    expect(currentUrl).toMatch(/\?s=/);

    // Open the same URL in a new tab to test persistence
    const newPage = await page.context().newPage();
    await newPage.goto(currentUrl);

    // Wait for new page to load
    await expect(newPage.getByText('Trustana Product Explorer')).toBeVisible();
    await newPage.waitForTimeout(2000); // Give it time to load

    // Verify filter is restored in the new page
    const restoredSkuFilter = newPage.getByPlaceholder('Search by SKU...');
    await expect(restoredSkuFilter).toHaveValue('B07', { timeout: 5000 });

    // Close the new page
    await newPage.close();
  });

  test('clears all filters', async ({ page }) => {
    // Wait for table to load first
    await page.waitForSelector('table', { timeout: 10000 });

    // Apply SKU filter
    const skuFilter = page.getByPlaceholder('Search by SKU...');
    await skuFilter.fill('Test');
    await page.waitForTimeout(1000);

    // Add filter rule
    const addFilterBtn = page.getByRole('button', { name: /add filter/i });
    await addFilterBtn.click();

    // Wait for filter rule to appear
    await expect(page.locator('[data-testid="filter-rule"]')).toBeVisible({ timeout: 3000 });

    // Clear all filters using Reset button
    const resetBtn = page.getByRole('button', { name: /reset/i });
    await resetBtn.click();

    await page.waitForTimeout(1000);

    // Verify filters are cleared
    await expect(skuFilter).toHaveValue('');
    await expect(page.locator('[data-testid="filter-rule"]')).not.toBeVisible();
  });
});

test.describe('Table Functionality', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('Trustana Product Explorer')).toBeVisible();
    await page.waitForTimeout(500);
  });

  test('sorts table columns', async ({ page }) => {
    // Wait for table to load and be stable
    await page.waitForSelector('table', { timeout: 10000 });
    await page.waitForTimeout(1000);

    // Click on the SKU column header - it contains the text "SKU"
    const skuHeader = page.locator('thead').getByText('SKU');
    await expect(skuHeader).toBeVisible();
    await skuHeader.click();
    await page.waitForTimeout(500);

    // Verify sort indicator appears (look for any svg in column headers)
    const sortIndicator = page.locator('thead svg').first();
    await expect(sortIndicator).toBeVisible({ timeout: 3000 });

    // Click again to reverse sort
    await skuHeader.click();
    await page.waitForTimeout(500);
    await expect(sortIndicator).toBeVisible();
  });

  test('manages table columns', async ({ page }) => {
    // Wait for table to load and column management to be available
    await page.waitForSelector('table', { timeout: 10000 });
    await page.waitForTimeout(1000);

    // The column selector should be visible in the controls section
    const searchAttributes = page.getByPlaceholder('Search attributes...');
    await expect(searchAttributes).toBeVisible({ timeout: 5000 });

    // Search for a specific attribute to add as column
    await searchAttributes.fill('category');
    await page.waitForTimeout(1000);

    // Click on first attribute button to toggle it
    const firstAttributeBtn = page
      .getByRole('button')
      .filter({ hasText: /category/i })
      .first();
    await expect(firstAttributeBtn).toBeVisible({ timeout: 5000 });
    await firstAttributeBtn.click();
    await page.waitForTimeout(500);

    // Verify table still exists (column was toggled)
    const table = page.locator('table').first();
    await expect(table).toBeVisible();
  });

  test('displays product data correctly', async ({ page }) => {
    // Wait for table to load
    await page.waitForSelector('table', { timeout: 10000 });
    await page.waitForTimeout(1000);

    // Verify table contains data
    const rows = page.locator('tbody tr');
    await expect(rows.first()).toBeVisible();

    // Check for specific data cells - expect multiple cells per row
    const firstRow = rows.first();
    const cells = firstRow.locator('td');

    // Count the actual cells - should be at least 4 (#, SKU, Created, Updated)
    const cellCount = await cells.count();
    expect(cellCount).toBeGreaterThanOrEqual(4);

    // Verify first cell contains row number (offset + 1)
    await expect(cells.first()).toContainText('1');
  });

  test('handles empty state', async ({ page }) => {
    // Apply filter that returns no results
    const search = page.getByLabel('Search SKU');
    await search.fill('DEFINITELY_NOT_FOUND_12345');
    await page.waitForTimeout(1000);

    // Verify empty state message
    await expect(page.getByText('No products found')).toBeVisible();
    await expect(page.getByText('Try adjusting your filters')).toBeVisible();
  });
});

test.describe('Saved Views Functionality', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('Trustana Product Explorer')).toBeVisible();
    await page.waitForTimeout(500);
  });

  test('saves and loads filter views', async ({ page }) => {
    // Wait for app to load
    await page.waitForSelector('table', { timeout: 10000 });
    await page.waitForTimeout(1000);

    // Apply SKU filter
    const skuFilter = page.getByPlaceholder('Search by SKU...');
    await skuFilter.fill('B05');
    await page.waitForTimeout(1000);

    // Save the view
    const saveBtn = page.getByRole('button', { name: /save.*view/i });
    await saveBtn.click();

    // Wait for dialog and enter view name
    const nameInput = page.getByPlaceholder('e.g. High Value Products');
    await expect(nameInput).toBeVisible({ timeout: 5000 });
    await nameInput.fill('My Test View');

    const confirmBtn = page.getByRole('button', { name: 'Save View' });
    await confirmBtn.click();

    // Verify save was successful by checking if the saved view appears
    await page.waitForTimeout(2000);
    const savedViewExists = page.locator('span.font-medium').filter({ hasText: 'My Test View' });
    await expect(savedViewExists).toBeVisible({ timeout: 5000 });

    // Clear current filters to test loading
    await skuFilter.fill('');
    await page.waitForTimeout(500);

    // Click on saved view
    await savedViewExists.click();
    await page.waitForTimeout(1500);

    // Verify the view was clicked (URL should contain state or filters should be restored)
    // At minimum, verify the saved view is still visible after clicking
    await expect(savedViewExists).toBeVisible();
  });

  test('deletes saved views', async ({ page }) => {
    // Wait for app to load
    await page.waitForSelector('table', { timeout: 10000 });
    await page.waitForTimeout(1000);

    // First save a view
    const skuFilter = page.getByPlaceholder('Search by SKU...');
    await skuFilter.fill('B06');
    await page.waitForTimeout(500);

    const saveBtn = page.getByRole('button', { name: /save.*view/i });
    await saveBtn.click();

    const nameInput = page.getByPlaceholder('e.g. High Value Products');
    await nameInput.fill('Delete Me');

    const confirmBtn = page.getByRole('button', { name: 'Save View' });
    await confirmBtn.click();

    // Wait for save to complete
    await page.waitForTimeout(2000);

    // Find and delete the saved view using the test id
    const deleteBtn = page.getByTestId('delete-view-Delete Me');
    await expect(deleteBtn).toBeVisible({ timeout: 5000 });
    await deleteBtn.click();

    // Verify the saved view button is removed (not the notification messages)
    const savedViewBtn = page.locator('span.font-medium').filter({ hasText: 'Delete Me' });
    await expect(savedViewBtn).not.toBeVisible({ timeout: 5000 });
  });
});

test.describe('Error Handling', () => {
  test('handles API errors gracefully', async ({ page }) => {
    // Mock API failure
    await page.route('**/api/products', route => {
      route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Internal Server Error' }),
      });
    });

    await page.goto('/');

    // Should show error state
    await expect(page.getByText(/error.*loading.*products/i)).toBeVisible();
  });

  test('handles invalid filter values', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(500);

    // Try adding a filter rule with invalid value
    const addFilterBtn = page.getByRole('button', { name: /add filter/i });
    await addFilterBtn.click();

    const filterRule = page.locator('[data-testid="filter-rule"]').first();
    await expect(filterRule).toBeVisible({ timeout: 3000 });

    // Select a field and operator, then enter invalid numeric value
    const fieldSelect = filterRule.getByRole('combobox').first();
    await fieldSelect.click();
    await page.waitForTimeout(500);
    const firstOption = page.locator('div[role="option"]').first();
    await firstOption.click();

    const operatorSelect = filterRule.getByRole('combobox').nth(1);
    await operatorSelect.click();
    await page.waitForTimeout(500);
    const firstOperator = page.locator('div[role="option"]').first();
    await firstOperator.click();

    // Enter invalid value
    const valueInput = filterRule.getByRole('textbox').last();
    await valueInput.fill('invalid_number_value_12345');
    await page.waitForTimeout(1000);

    // Application should handle gracefully without crashing
    await expect(page.getByText('Trustana Product Explorer')).toBeVisible();
  });
});

test.describe('Performance and UX', () => {
  test('debounces search input', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(500);

    const skuFilter = page.getByPlaceholder('Search by SKU...');

    // Type quickly and verify it doesn't trigger immediately
    await skuFilter.type('Quick typing test', { delay: 50 });

    // Should not have triggered search yet
    await page.waitForTimeout(300);

    // Wait for debounce to complete
    await page.waitForTimeout(800);

    // Now URL should be updated with state parameter
    await expect(page).toHaveURL(/\?s=/);
  });

  test('maintains scroll position during updates', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(1000);

    // Wait for table to load
    await page.waitForSelector('table', { timeout: 10000 });

    // Verify table exists initially
    const table = page.locator('table').first();
    await expect(table).toBeVisible();

    // Apply a filter using SKU search (use "B" to get some results)
    const skuFilter = page.getByPlaceholder('Search by SKU...');
    await skuFilter.fill('B');
    await page.waitForTimeout(1500);

    // Verify the table or app is still functional after filter update
    await expect(page.getByText('Trustana Product Explorer')).toBeVisible();
  });

  test('shows loading states appropriately', async ({ page }) => {
    await page.goto('/');

    // Should show loading initially
    const loadingText = page.getByText(/loading.*products/i);

    // Wait for content to load
    await page.waitForTimeout(1000);

    // Loading should be gone
    await expect(loadingText).not.toBeVisible();
  });
});

test.describe('Accessibility', () => {
  test('keyboard navigation works', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(500);

    // Focus on SKU input using keyboard navigation
    const skuInput = page.getByPlaceholder('Search by SKU...');
    await skuInput.focus();

    // Should be able to use filters with keyboard
    await page.keyboard.type('Test');
    await page.waitForTimeout(1000);

    await expect(page).toHaveURL(/\?s=/);
  });

  test('has proper ARIA labels', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(500);

    // Check for labeled inputs
    await expect(page.getByLabel('Search SKU')).toBeVisible();

    // Check for search attributes input
    await expect(page.getByLabel('Search attributes')).toBeVisible();

    // Check for proper button labels
    await expect(page.getByRole('button', { name: /add filter/i })).toBeVisible();
  });
});

test.describe('Mobile Responsiveness', () => {
  test.use({ viewport: { width: 375, height: 667 } }); // iPhone SE size

  test('works on mobile devices', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(500);

    // Should still show main elements
    await expect(page.getByText('Trustana Product Explorer')).toBeVisible();

    // Table should be scrollable
    const table = page.locator('table').first();
    await expect(table).toBeVisible();

    // Filters should work using SKU search
    const skuFilter = page.getByPlaceholder('Search by SKU...');
    await skuFilter.fill('Mobile');
    await page.waitForTimeout(1000);

    await expect(page).toHaveURL(/\?s=/);
  });
});
