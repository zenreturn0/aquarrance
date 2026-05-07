const { chromium } = require('@playwright/test');

async function simpleCompanyNameTest() {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();

  // Listen to console logs
  page.on('console', msg => {
    if (msg.type() === 'log' && msg.text().includes('[Header]')) {
      console.log('  🔔 Browser:', msg.text());
    }
  });

  try {
    console.log('🧪 Testing Simple Company Name Display\n');

    // Navigate and login
    console.log('1️⃣ Logging in...');
    await page.goto('http://localhost:3002/');
    await page.click('button:has-text("Login")');
    await page.fill('.input-email', 'alice');
    await page.fill('.input-pass', 'password123');
    await page.click('.btn-login');
    await page.waitForFunction(() => document.querySelector('.logo-text')?.textContent?.trim().length > 0, { timeout: 15000 });
    
    const initialName = await page.locator('.logo-text').textContent();
    console.log(`✓ Initial Header name: "${initialName}"\n`);

    // Wait a moment for all fetches to complete
    console.log('  ⏳ Waiting for Header to fetch company settings...');
    await page.waitForTimeout(2000);

    const finalName = await page.locator('.logo-text').textContent();
    console.log(`✓ Final Header name: "${finalName}"\n`);
    const settingsResponse = await page.evaluate(async () => {
      const response = await fetch('/api/company-settings?superadminId=1');
      return await response.json();
    });
    console.log(`✓ API Response:`, settingsResponse);
    console.log(`  Company Name from API: "${settingsResponse.settings.company_name}"\n`);

    // Check browser console during the request
    console.log('3️⃣ Re-rendering Header to trigger fetch...');
    await page.evaluate(() => {
      // Trigger a React re-render by updating window location state
      console.log('[Test] Forcing Header refresh');
    });

    await page.waitForTimeout(1000);

    console.log('\n✅ Test completed');

  } catch (error) {
    console.error('\n❌ Error:', error.message);
  } finally {
    await browser.close();
  }
}

simpleCompanyNameTest().catch(console.error);
