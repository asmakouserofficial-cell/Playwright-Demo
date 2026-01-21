import { Given, When, Then } from '@cucumber/cucumber';
import { SubStep } from '../utils/step-decorator';
import { onStepAdded } from '../utils/reporter-integration';
import { PlaywrightWrapper } from '../utils/wrapper';
import { createLogger } from '../utils/logger';
import { ContactListPage } from '../pages/pom/ContactListPage';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';

const logger = createLogger('contactlist-steps');

const getWrapper = (world: any): PlaywrightWrapper => new PlaywrightWrapper(world.page);

// Given: open app and log in (table optional). Falls back to env vars CONTACTLIST_URL/USER/PASS
// helper: find first matching env var among candidates (case-insensitive)
function findEnv(...names: string[]) {
  const env = process.env;
  const lowerToKey: Record<string, string> = {};
  Object.keys(env).forEach(k => { lowerToKey[k.toLowerCase()] = k; });
  for (const name of names) {
    const key = lowerToKey[name.toLowerCase()];
    if (key && env[key]) return { key, value: env[key] };
  }
  return { key: undefined, value: '' } as { key?: string; value: string };
}

Given('user navigates to website and does login', async function () {
  onStepAdded(1);
  SubStep('Started step: user navigates to website and does login');
  const wrapper = getWrapper(this);
  const page: ContactListPage = this.contactListPage || new ContactListPage(wrapper);

  // Load env at runtime (for debugging runs when dotenv may not have been loaded earlier)
  // Try .env first, then fall back to .env.example so tests can run without creating a .env file.
  try {
    const cwd = process.cwd();
    const envPath = path.resolve(cwd, '.env');
    const examplePath = path.resolve(cwd, '.env.example');

    if (fs.existsSync(envPath)) {
      dotenv.config({ path: envPath });
      logger.info('Loaded environment from .env');
    } else if (fs.existsSync(examplePath)) {
      dotenv.config({ path: examplePath });
      logger.info('Loaded environment from .env.example (fallback)');
    } else {
      // still call config() to allow process.env to be used if the environment was set externally
      dotenv.config();
      logger.info('No .env or .env.example found; relying on process environment variables');
    }
  } catch (e) {
    logger.info('Error while loading env files: ' + String(e));
    dotenv.config();
  }

  // Keys used in .env.example (support both camelCase and uppercase variants)
  const urlFound = findEnv('ContactListAppURL', 'CONTACTLIST_URL');
  const emailFound = findEnv('ContactListUsername', 'CONTACTLIST_USER');
  const passFound = findEnv('ContactListPassword', 'CONTACTLIST_PASS');

  const url = (urlFound.value && urlFound.value.trim()) || this.appUrl || '';
  const email = (emailFound.value && emailFound.value.trim()) || '';
  const password = (passFound.value && passFound.value.trim()) || '';

  // Debug log extracted URL and which env key provided it so you can see where it's being read from
  if (urlFound.key) {
    logger.info(`DEBUG: extracted Contact List URL from env key "${urlFound.key}" = "${url}"`);
  } else if (this.appUrl) {
    logger.info(`DEBUG: using world.appUrl = "${this.appUrl}"`);
  } else {
    logger.info('DEBUG: no Contact List URL found in env or world');
  }

  if (!url) {
    throw new Error('ContactList URL not found. Please create a .env file at the project root with ContactListAppURL or CONTACTLIST_URL set (see .env.example)');
  }
  if (!email || !password) {
    const missing = [] as string[];
    if (!email) missing.push('ContactListUsername/CONTACTLIST_USER');
    if (!password) missing.push('ContactListPassword/CONTACTLIST_PASS');
    throw new Error(`ContactList credentials not found in environment. Missing: ${missing.join(', ')}. Please set them in .env or the environment.`);
  }

  await page.navigate(url);
  this.appUrl = url;
  this.contactListPage = page;
  this.emailEntered = email;
  this.passwordEntered = password;

  logger.info(`Navigated to ${url}` + (email ? ` and logging in as ${email}` : ' (no credentials provided)'));
  if (email && password) await page.login(email, password);
});

Then('the user extracts the contact information from the UI', async function () {
  onStepAdded(2);
  SubStep('Started step: the user extracts the contact information from the UI');
  const page: ContactListPage = this.contactListPage || new ContactListPage(getWrapper(this));
  const contacts = await page.extractContacts();
  this.uiContacts = contacts;
  logger.info('Completed UI extraction. Extracted UI contacts from table: ' + JSON.stringify(contacts, null, 2));
});

Then('the user fetches the contact list from the API', async function () {
  onStepAdded(3);
  SubStep('Started step: the user fetches the contact list from the API');
  const wrapper = getWrapper(this);

  // prefer values from world (set during Given) but fall back to env
  const email = this.emailEntered || process.env.CONTACTLIST_USER || '';
  const password = this.passwordEntered || process.env.CONTACTLIST_PASS || '';
  if (!email || !password) throw new Error('Email/password not available on world for API login');

  const base = (this.appUrl && this.appUrl.replace(/\/+$/, '')) || process.env.CONTACTLIST_URL || 'https://thinking-tester-contact-list.herokuapp.com';
  const loginUrl = base + '/users/login';
  const contactsUrl = base + '/contacts';

  const loginResp = await wrapper.page.request.post(loginUrl, { data: { email, password } });
  if (loginResp.status() !== 200) {
    const txt = await loginResp.text();
    throw new Error(`Login API failed with status ${loginResp.status()}: ${txt}`);
  }
  const loginBody = await loginResp.json();
  const token = loginBody.token || loginBody.authToken || (loginBody.data && loginBody.data.token) || loginBody.accessToken;
  if (!token) throw new Error('Token not found in login response');
  this.apiToken = token;

  const contactsResp = await wrapper.page.request.get(contactsUrl, { headers: { Authorization: `Bearer ${token}` } });
  if (contactsResp.status() !== 200) {
    const txt = await contactsResp.text();
    throw new Error(`Contacts API failed with status ${contactsResp.status()}: ${txt}`);
  }
  const contactsBody = await contactsResp.json();
  const apiContacts = Array.isArray(contactsBody) ? contactsBody : contactsBody.data || contactsBody.contacts || [];
  this.apiContacts = apiContacts;
  this.apiFullResponse = contactsBody;
  logger.info(`Fetched ${apiContacts.length} contacts from API`);
});
Then('the user compares the UI table with the complete API response', async function () {
  onStepAdded(4);
  SubStep('Started step: the user compares the UI table with the complete API response');
  const uiContacts = this.uiContacts || [];
  if (!uiContacts.length) throw new Error('No UI contacts found on world (this.uiContacts) - ensure extraction step ran');
 
  const apiContacts = this.apiContacts || [];
  if (!apiContacts.length) throw new Error('No API contacts available on world (this.apiContacts) - ensure fetch step ran');
 
  if (apiContacts.length !== uiContacts.length) {
    throw new Error(`Mismatch in number of contacts: UI=${uiContacts.length} API=${apiContacts.length}`);
  }
 
  const mismatches = [];
  for (const u of uiContacts) {
    const uiValues = Object.values(u).map(v => String(v || '').trim()).filter(Boolean);
    let found = false;
    let bestCandidate = null;
 
    for (let ai = 0; ai < apiContacts.length; ai++) {
      const a = apiContacts[ai];
      const apiText = Object.values(a).map((x) => (x === null || x === undefined ? '' : String(x))).join(' ').toLowerCase();
 
      let totalMissing = 0;
      const missingTokensAll = [];
      for (const uiVal of uiValues) {
        const tokens = uiVal.toLowerCase().split(/\s+/).map(t => t.trim()).filter(Boolean);
        const missing = tokens.filter(tok => !apiText.includes(tok));
        totalMissing += missing.length;
        missingTokensAll.push(...missing);
      }
 
      if (totalMissing === 0) {
        found = true;
        break;
      }
 
      if (!bestCandidate || totalMissing < bestCandidate.missingCount) {
        bestCandidate = { idx: ai, missingCount: totalMissing, missingTokens: missingTokensAll };
      }
    }
 
    if (!found) {
      mismatches.push('No matching API contact for UI row: ' + JSON.stringify(u));
    }
  }
 
  // --- Write comparison result to JSON file ---
  const comparisonResult = {
    uiContacts,
    apiContacts,
    mismatches,
    match: mismatches.length === 0
  };
  const outDir = path.join(process.cwd(), 'reports', 'comparison');
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
  const fileName = `ui_api_comparison_${Date.now()}.json`;
  const filePath = path.join(outDir, fileName);
  fs.writeFileSync(filePath, JSON.stringify(comparisonResult, null, 2), 'utf-8');
  this.comparisonFilePath = filePath;
 
  // --- Log file path as sub-step for HTML report ---
  // Always make the link relative to the HTML report (which is in 'reports/')
  const relToReport = 'comparison/' + fileName;
  SubStep(`Comparison JSON saved: <a href='${relToReport}' target='_blank'>${relToReport}</a>`);
 
  if (mismatches.length) {
    logger.info('UI contacts: ' + JSON.stringify(uiContacts, null, 2));
    logger.info('API contacts: ' + JSON.stringify(apiContacts, null, 2));
    throw new Error('Contacts comparison failed:\n' + mismatches.join('\n'));
  }
 
  logger.info('UI table matches complete API response for all rows');
});

// Then('the user compares the UI table with the complete API response', async function () {
//   onStepAdded(4);
//   SubStep('Started step: the user compares the UI table with the complete API response');
//   const uiContacts: any[] = this.uiContacts || [];
//   if (!uiContacts.length) throw new Error('No UI contacts found on world (this.uiContacts) - ensure extraction step ran');

//   const apiContacts: any[] = this.apiContacts || [];
//   if (!apiContacts.length) throw new Error('No API contacts available on world (this.apiContacts) - ensure fetch step ran');

//   if (apiContacts.length !== uiContacts.length) {
//     throw new Error(`Mismatch in number of contacts: UI=${uiContacts.length} API=${apiContacts.length}`);
//   }

//   const mismatches: string[] = [];
//   for (const u of uiContacts) {
//     const uiValues = Object.values(u).map(v => String(v || '').trim()).filter(Boolean);
//     let found = false;
//     let bestCandidate: { idx: number; missingCount: number; missingTokens: string[] } | null = null;

//     for (let ai = 0; ai < apiContacts.length; ai++) {
//       const a = apiContacts[ai];
//       const apiText = Object.values(a).map((x: any) => (x === null || x === undefined ? '' : String(x))).join(' ').toLowerCase();

//       let totalMissing = 0;
//       const missingTokensAll: string[] = [];
//       for (const uiVal of uiValues) {
//         const tokens = uiVal.toLowerCase().split(/\s+/).map(t => t.trim()).filter(Boolean);
//         const missing = tokens.filter(tok => !apiText.includes(tok));
//         totalMissing += missing.length;
//         missingTokensAll.push(...missing);
//       }

//       if (totalMissing === 0) {
//         found = true;
//         break;
//       }

//       if (!bestCandidate || totalMissing < bestCandidate.missingCount) {
//         bestCandidate = { idx: ai, missingCount: totalMissing, missingTokens: missingTokensAll };
//       }
//     }

//     if (!found) {
//       mismatches.push('No matching API contact for UI row: ' + JSON.stringify(u));
//     }
//   }

//   if (mismatches.length) {
//     logger.info('UI contacts: ' + JSON.stringify(uiContacts, null, 2));
//     logger.info('API contacts: ' + JSON.stringify(apiContacts, null, 2));
//     throw new Error('Contacts comparison failed:\n' + mismatches.join('\n'));
//   }

//   logger.info('UI table matches complete API response for all rows');
// });
