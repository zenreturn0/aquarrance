const { chromium } = require('@playwright/test');

async function testCompanyNameDisplay() {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    console.log('🔍 Testing Company Name Display in Header...\n');

    // Navigate to login page
    console.log('📄 Navigating to login page...');
    await page.goto('http://localhost:3002/');
    
    // Wait for landing page to load
    await page.waitForSelector('button:has-text("Login")', { timeout: 10000 });
    console.log('✓ Landing page loaded\n');

    // Click Login button to navigate to login route
    console.log('🔐 Clicking Login button...');
    await page.click('button:has-text("Login")');
    
    // Wait for login form to appear - use class selectors instead
    await page.waitForSelector('.input-email', { timeout: 10000 });
    console.log('✓ Login form appeared\n');

    // Enter credentials using class selectors
    console.log('📝 Entering test credentials (alice/password123)...');
    await page.fill('.input-email', 'alice');
    console.log('  ✓ Username entered');
    
    await page.fill('.input-pass', 'password123');
    console.log('  ✓ Password entered\n');

    // Click Login button
    console.log('🚀 Submitting login form...');
    await page.click('.btn-login');
    
    // Wait for dashboard to load
    console.log('⏳ Waiting for dashboard to load...');
    // Wait for a navigation to happen and Header to appear
    await page.waitForFunction(() => {
      const companyName = document.querySelector('.logo-text');
      return companyName && companyName.textContent.trim().length > 0;
    }, { timeout: 15000 });
    console.log('✓ Dashboard loaded\n');

    // Find and verify company name in header
    console.log('🔎 Checking Header for company name...');
    
    const companyName = await page.locator('.logo-text').textContent();
    console.log(`✓ Company name found in Header: "${companyName}"`);
    
    if (companyName && companyName.trim()) {
      console.log('\n✅ SUCCESS: Company name is properly displayed in Header!');
    } else {
      console.log('\n❌ FAIL: Company name element is empty!');
    }

    // Take screenshot for verification
    console.log('\n📸 Taking screenshot...');
    await page.screenshot({ path: 'header-company-name.png' });
    console.log('✓ Screenshot saved as header-company-name.png');

    // Wait a moment to see the result
    await page.waitForTimeout(2000);

  } catch (error) {
    console.error('\n❌ Test failed with error:', error.message);
    console.error('Stack:', error.stack);
  } finally {
    await browser.close();
    console.log('\n🏁 Test completed');
  }
}

testCompanyNameDisplay().catch(console.error);
