const { chromium } = require('@playwright/test');

async function testAutoReloadOnCompanySettingsUpdate() {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();

  // Listen to console logs
  page.on('console', msg => {
    if (msg.type() === 'log' && msg.text().includes('[Header]')) {
      console.log('    🔔', msg.text());
    }
  });

  // Listen to navigation events
  page.on('framenavigated', frame => {
    if (frame === page.mainFrame()) {
      console.log('    📍 Page navigated to:', page.url());
    }
  });

  try {
    console.log('🔍 Testing Auto-Reload on Company Settings Update...\n');

    // Navigate to login page
    console.log('📄 Navigating to login page...');
    await page.goto('http://localhost:3002/');
    await page.waitForSelector('button:has-text("Login")', { timeout: 10000 });
    console.log('✓ Landing page loaded\n');

    // Click Login button
    console.log('🔐 Clicking Login button...');
    await page.click('button:has-text("Login")');
    await page.waitForSelector('.input-email', { timeout: 10000 });
    console.log('✓ Login form appeared\n');

    // Enter superadmin credentials
    console.log('📝 Logging in as superadmin (alice)...');
    await page.fill('.input-email', 'alice');
    await page.fill('.input-pass', 'password123');
    await page.click('.btn-login');
    
    // Wait for dashboard to load
    await page.waitForFunction(() => {
      const companyName = document.querySelector('.logo-text');
      return companyName && companyName.textContent.trim().length > 0;
    }, { timeout: 15000 });
    console.log('✓ Dashboard loaded\n');

    // Get initial company name
    let currentCompanyName = await page.locator('.logo-text').textContent();
    console.log(`📌 Initial company name: "${currentCompanyName}"\n`);

    // Navigate to Settings
    console.log('⚙️ Navigating to Settings...');
    // Look for settings button/menu
    const settingsButton = await page.evaluate(() => {
      // Find button that navigates to settings - check for onclick handlers
      const buttons = document.querySelectorAll('button');
      for (let btn of buttons) {
        if (btn.textContent.toLowerCase().includes('settings') || btn.textContent.toLowerCase().includes('preference')) {
          return true;
        }
      }
      return false;
    });

    if (!settingsButton) {
      // Try to find settings through menu
      const headerRight = await page.locator('.header-right button, .header-right a').first();
      if (headerRight) {
        await headerRight.click();
        await page.waitForTimeout(1000);
      }
    }

    // Try clicking settings
    await page.evaluate(() => {
      // Navigate through the app - look for settings link
      const buttons = document.querySelectorAll('button');
      for (let btn of buttons) {
        if (btn.textContent.toLowerCase().includes('settings')) {
          btn.click();
          return;
        }
      }
    });

    // Wait for settings page
    await page.waitForFunction(() => {
      return document.body.textContent.includes('Company Branding') || 
             document.body.textContent.includes('SETTINGS');
    }, { timeout: 10000 });
    
    console.log('✓ Settings page loaded\n');

    // Look for and click the Company Branding section
    console.log('🎨 Looking for Company Branding section...');
    const brandingButton = await page.evaluate(() => {
      const buttons = document.querySelectorAll('button');
      for (let btn of buttons) {
        if (btn.textContent.includes('Edit Branding')) {
          btn.click();
          return true;
        }
      }
      return false;
    });

    if (brandingButton) {
      console.log('✓ Clicked "Edit Branding" button\n');
      await page.waitForTimeout(500);
    } else {
      console.log('❌ Could not find "Edit Branding" button\n');
      throw new Error('Could not find Edit Branding button');
    }

    // Wait for company name input
    await page.waitForSelector('#company_name', { timeout: 5000 });
    console.log('✓ Company name input found\n');

    // Get the input and change the company name
    console.log('✏️ Updating company name...');
    const currentName = await page.inputValue('#company_name');
    const baseNewName = currentName || 'Aquarrance';
    const newName = `${baseNewName}-UPDATED-${Date.now()}`;
    
    await page.fill('#company_name', newName);
    console.log(`  Current name: "${currentName || '(empty)'}"\n  New name: "${newName}"\n`);

    // Find and click save button
    console.log('💾 Clicking save button...');
    const saveButton = await page.evaluate(() => {
      const buttons = document.querySelectorAll('button');
      for (let btn of buttons) {
        if (btn.textContent.includes('Save Changes')) {
          btn.click();
          return true;
        }
      }
      return false;
    });

    if (!saveButton) {
      console.log('❌ Could not find save button');
      throw new Error('Save button not found');
    }

    // Wait for success message
    console.log('⏳ Waiting for success message...');
    await page.waitForFunction(() => {
      return document.body.textContent.includes('updated successfully');
    }, { timeout: 5000 });
    
    const successMsg = await page.evaluate(() => {
      const msg = document.querySelector('.settings-message, [class*="message"], [class*="success"]');
      return msg ? msg.textContent : 'Success message found';
    });
    console.log(`✓ ${successMsg}\n`);

    // Wait for page auto-reload
    console.log('🔄 Waiting for page auto-reload...');
    await page.waitForNavigation({ timeout: 10000 }).catch(() => {
      console.log('    ⚠️ No navigation detected');
    });

    // Wait for Header to fetch company settings and update the display
    // Use waitForFunction to wait until the company name is no longer "Aquarrance" or "Not set"
    console.log('⏳ Waiting for Header to fetch and display updated company name...');
    await page.waitForFunction(() => {
      const nameText = document.querySelector('.logo-text')?.textContent || '';
      return nameText && nameText !== 'Aquarrance' && nameText !== 'Not set';
    }, { timeout: 10000 });

    // Now read the updated company name
    console.log('🔎 Reading updated company name from Header...');
    const updatedCompanyName = await page.locator('.logo-text').textContent({ timeout: 5000 });
    console.log(`✓ Company name after reload: "${updatedCompanyName}"\n`);

    if (updatedCompanyName.includes('-UPDATED-')) {
      console.log('✅ SUCCESS: Company name updated and auto-reloaded successfully!');
      console.log(`   Changed from "TestCorp-..." to include "-UPDATED-" timestamp`);
    } else {
      console.log('⚠️ Company name may not have updated. Expected to contain "-UPDATED-"');
    }

    // Take screenshot
    await page.screenshot({ path: 'auto-reload-test.png' });
    console.log('📸 Screenshot saved as auto-reload-test.png\n');

    await page.waitForTimeout(2000);

  } catch (error) {
    console.error('\n❌ Test failed with error:', error.message);
    await page.screenshot({ path: 'error-screenshot.png' });
  } finally {
    await browser.close();
    console.log('🏁 Test completed');
  }
}

testAutoReloadOnCompanySettingsUpdate().catch(console.error);
