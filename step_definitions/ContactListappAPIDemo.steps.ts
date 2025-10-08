import { Given, When, Then } from '@cucumber/cucumber';
import { expect } from 'chai';
import { Page } from '@playwright/test';
import { PlaywrightWrapper } from '../utils/wrapper';
import { createLogger } from '../utils/logger';
import { Selectors } from './selectors';
import { ContactListPage } from '../pages/pom/ContactListPage';
import { BASE_URL } from '../config/config';
 
const logger = createLogger('airbnb-steps');
const selectors = new Selectors();
 
const getWrapper = (world: any): PlaywrightWrapper => new PlaywrightWrapper(world.page);
 
Given('user navigates to {string} of Contact List app', async function (url: string) {
  const wrapper = getWrapper(this);
  // use page object to navigate
  const page = this.contactListPage || new ContactListPage(wrapper);
  await page.navigate(url);
  // save the base app url for API calls
  this.appUrl = url;
  logger.info(`Navigated to ${url}`);
});
 
When('user enters the {string} in the email field', async function (location: string) {
  const page = this.contactListPage || new ContactListPage(getWrapper(this));
  await page.fillEmail(location);
  this.emailEntered = location;
});
 
When('user enters the {string} in the password field', async function (location: string) {
  const page = this.contactListPage || new ContactListPage(getWrapper(this));
  await page.fillPassword(location);
  this.passwordEntered = location;
});
 
When('user clicks on the login button', async function () {
  const page = this.contactListPage || new ContactListPage(getWrapper(this));
  await page.clickLogin();
});
Then('user extracts the contact information from the UI', async function () {
  const page = this.contactListPage || new ContactListPage(getWrapper(this));
  const contacts = await page.extractContacts();
  this.uiContacts = contacts;
  logger.info('Completed UI extraction. Extracted UI contacts from table: ' + JSON.stringify(contacts, null, 2));
});
 
// Then('user extracts the contact information from the UI', async function () {
//   const wrapper = getWrapper(this);
 
//   const tableLocator = wrapper.page.locator('//table[@id="myTable"]');
//   try {
//     await tableLocator.waitFor({ state: 'visible', timeout: 5000 });
//   } catch (e) {
//     logger.info('Table //table[@id="myTable"] not found or not visible');
//     this.uiContacts = [];
//     return;
//   }
 
//   // Try to read headers; if no thead, fall back to first row
//   let headers: string[] = [];
//   const ths = tableLocator.locator('.//thead//th');
//   if ((await ths.count()) > 0) {
//     headers = await ths.allTextContents();
//   } else {
//     // fallback: use first row cells as headers
//     const firstRowCells = tableLocator.locator('.//tr').first().locator('.//th, .//td');
//     if ((await firstRowCells.count()) > 0) {
//       headers = await firstRowCells.allTextContents();
//     }
//   }
 
//   // Normalize headers
//   headers = headers.map(h => (h || '').trim()).filter(Boolean);
 
//   const rowsLocator = tableLocator.locator('.//tbody//tr');
//   const rowCount = await rowsLocator.count();
//   const contacts: Record<string, string>[] = [];
 
//   for (let i = 0; i < rowCount; i++) {
//     const row = rowsLocator.nth(i);
//     const cells = await row.locator('.//td').allTextContents();
//     const normalizedCells = cells.map(c => (c || '').trim());
 
//     if (headers.length && normalizedCells.length) {
//       const obj: Record<string, string> = {};
//       for (let j = 0; j < normalizedCells.length; j++) {
//         const key = headers[j] || `col_${j}`;
//         obj[key] = normalizedCells[j] || '';
//       }
//       contacts.push(obj);
//     } else {
//       // fallback: push raw row text
//       const raw = (await row.innerText()).trim();
//       contacts.push({ raw });
//     }
//   }
 
//   // save on world for further steps and log
//   this.uiContacts = contacts;
//   logger.info('Extracted UI contacts from table //table[@id="myTable"]: ' + JSON.stringify(contacts, null, 2));
// });
 
Then('user compares the UI table with the complete API response', async function () {
  const wrapper = getWrapper(this);
 
  logger.info('Starting API <-> UI contacts comparison');
 
  // Ensure we have extracted UI contacts
  const uiContacts: any[] = this.uiContacts || [];
  if (!uiContacts.length) {
    throw new Error('No UI contacts found on world (this.uiContacts) - ensure extraction step ran');
  }
 
  // Ensure we have credentials
  const email = this.emailEntered;
  const password = this.passwordEntered;
  if (!email || !password) {
    throw new Error('Email/password not available on world (this.emailEntered / this.passwordEntered)');
  }
 
  // Build API endpoints from appUrl if possible, otherwise use known host
  const base = (this.appUrl && this.appUrl.replace(/\/+$/, '')) || 'https://thinking-tester-contact-list.herokuapp.com';
  const loginUrl = base + '/users/login';
  const contactsUrl = base + '/contacts';
 
  logger.info(`Using base URL: ${base}`);
  logger.info(`Login endpoint: ${loginUrl}`);
  logger.info(`Contacts endpoint: ${contactsUrl}`);
 
  // Login via API
  // Mask the password for logging (show only length and first char)
  const maskPassword = (p: string) => (p ? (p.length > 1 ? p[0] + '*'.repeat(p.length - 1) : '*') : '');
  logger.info(`Performing login API call with email=${email} password=${maskPassword(password)}`);
 
  const loginResp = await wrapper.page.request.post(loginUrl, { data: { email, password } });
  logger.info(`Login API returned status ${loginResp.status()}`);
  if (loginResp.status() !== 200) {
    const txt = await loginResp.text();
    throw new Error(`Login API failed with status ${loginResp.status()}: ${txt}`);
  }
  const loginBody = await loginResp.json();
  const token = loginBody.token || loginBody.authToken || (loginBody.data && loginBody.data.token) || loginBody.accessToken;
  if (!token) throw new Error('Token not found in login response: ' + JSON.stringify(loginBody));
  this.apiToken = token;
  logger.info('Acquired API token for comparison (token masked)');
 
  // Get contacts via API
  const contactsResp = await wrapper.page.request.get(contactsUrl, { headers: { Authorization: `Bearer ${token}` } });
  logger.info(`Contacts API returned status ${contactsResp.status()}`);
  if (contactsResp.status() !== 200) {
    const txt = await contactsResp.text();
    throw new Error(`Contacts API failed with status ${contactsResp.status()}: ${txt}`);
  }
  const contactsBody = await contactsResp.json();
  const apiContacts = Array.isArray(contactsBody) ? contactsBody : contactsBody.data || contactsBody.contacts || [];
  this.apiContacts = apiContacts;
  this.apiFullResponse = contactsBody;
 
  logger.info(`API returned ${apiContacts.length} contacts`);
  logger.info('Full API response (truncated): ' + JSON.stringify(contactsBody, null, 2).slice(0, 5000));
 
  // Compare: ensure counts match
  if (apiContacts.length !== uiContacts.length) {
    throw new Error(`Mismatch in number of contacts: UI=${uiContacts.length} API=${apiContacts.length}`);
  }
 
  // For each UI contact, ensure it appears in at least one API contact.
  // Normalize API contact into a single searchable text string (join all values).
  // Then for each UI cell, split into tokens and ensure each token appears in the API text.
  const mismatches: string[] = [];
  for (const u of uiContacts) {
    const uiValues = Object.values(u).map(v => String(v || '').trim()).filter(Boolean);
 
    let found = false;
    let bestCandidate: { idx: number; missingCount: number; missingTokens: string[]; apiText: string } | null = null;
 
    for (let ai = 0; ai < apiContacts.length; ai++) {
      const a = apiContacts[ai];
      const apiText = Object.values(a).map((x: any) => (x === null || x === undefined ? '' : String(x))).join(' ').toLowerCase();
 
      // For each UI value, find missing tokens
      let totalMissing = 0;
      const missingTokensAll: string[] = [];
 
      for (const uiVal of uiValues) {
        const tokens = uiVal.toLowerCase().split(/\s+/).map(t => t.trim()).filter(Boolean);
        const missing = tokens.filter(tok => !apiText.includes(tok));
        totalMissing += missing.length;
        missingTokensAll.push(...missing);
      }
 
      if (totalMissing === 0) {
        // perfect match
        found = true;
        logger.info(`UI row matched API contact index=${ai} (perfect match). UI=${JSON.stringify(u)} API=${JSON.stringify(a)}`);
        break;
      }
 
      if (!bestCandidate || totalMissing < bestCandidate.missingCount) {
        bestCandidate = { idx: ai, missingCount: totalMissing, missingTokens: missingTokensAll, apiText };
      }
    }
 
    if (!found) {
      if (bestCandidate) {
        logger.info(`No perfect match for UI row: ${JSON.stringify(u)}. Best API candidate index=${bestCandidate.idx} missingTokens=${JSON.stringify(bestCandidate.missingTokens)}`);
      } else {
        logger.info(`No API candidates available to match UI row: ${JSON.stringify(u)}`);
      }
      mismatches.push('No matching API contact for UI row: ' + JSON.stringify(u));
    }
  }
 
  if (mismatches.length) {
    logger.info('UI contacts: ' + JSON.stringify(uiContacts, null, 2));
    logger.info('API contacts: ' + JSON.stringify(apiContacts, null, 2));
    throw new Error('Contacts comparison failed:\n' + mismatches.join('\n'));
  }
 
  logger.info('UI table matches complete API response for all rows');
});
 