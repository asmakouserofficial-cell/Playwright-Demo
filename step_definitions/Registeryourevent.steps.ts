import { Given, When, Then } from '@cucumber/cucumber';
import { SubStep } from '../utils/step-decorator';
import { onStepAdded } from '../utils/reporter-integration';
import { PlaywrightWrapper } from '../utils/wrapper';
import { createLogger } from '../utils/logger';
import { RegisterEventPage } from '../pages/pom/RegisterEventPage';
import * as ExcelJS from 'exceljs';
import * as path from 'path';
import * as fs from 'fs';
import { dataPaths } from '../config/config';

const logger = createLogger('register-event-steps');

const getWrapper = (world: any): PlaywrightWrapper => new PlaywrightWrapper(world.page);

// helper: parse DataTable into object
function dataTableToObject(dataTable: any): Record<string, any> {
    if (!dataTable) return {};
    try {
        const map = dataTable.rowsHash ? dataTable.rowsHash() : {};
        const result: Record<string, any> = {};
        Object.keys(map).forEach(k => { result[k.trim()] = (map as any)[k]; });
        return result;
    } catch (e) {
        const raw = dataTable.raw ? dataTable.raw() : [];
        if (raw.length >= 2 && raw[0].length >= 1) {
            // single-column table
            const key = raw[0][0];
            const val = raw[1][0];
            return { [key]: val };
        }
        return {};
    }
}

// Excel loader for RegisterEvent.xlsx
async function loadRegisterTestCaseFromExcel(testCaseId: string): Promise<Record<string, any> | null> {
    const excelDir = dataPaths && dataPaths.excel ? dataPaths.excel : './test-data/';
    const candidateFiles = [
        path.join(excelDir, 'RegisterEvent.xlsx'),
        path.join(excelDir, 'RegisterEvent.xls'),
        path.join(excelDir, 'registerevent.xlsx'),
    ];

    const workbook = new ExcelJS.Workbook();
    let loaded = false;
    let lastErr: any = null;
    for (const f of candidateFiles) {
        if (!fs.existsSync(f)) continue;
        try {
            await workbook.xlsx.readFile(f);
            loaded = true;
            logger.info(`Loaded register test data from Excel: ${f}`);
            break;
        } catch (e) {
            lastErr = e;
        }
    }
    if (!loaded) {
        logger.warn(`RegisterEvent Excel not found. Tried: ${candidateFiles.join(', ')}. Last err: ${lastErr}`);
        return null;
    }

    const sheet = workbook.worksheets[0];
    if (!sheet) return null;
    const headerRow = sheet.getRow(1).values as any[];
    const headers = headerRow.slice(1).map((h: any) => (h || '').toString().trim());

    // find test_case column index
    const tcIndex = headers.findIndex(h => h.toLowerCase() === 'test_case') + 1; // exceljs 1-based
    for (let r = 2; r <= sheet.rowCount; r++) {
        const row = sheet.getRow(r).values as any[];
        const obj: Record<string, any> = {};
        for (let i = 1; i <= headers.length; i++) {
            const key = headers[i - 1] || `col${i}`;
            const val = row[i] !== undefined && row[i] !== null ? row[i] : '';
            obj[key] = typeof val === 'string' ? val.trim() : val;
        }
        if (tcIndex > 0) {
            const cellVal = row[tcIndex];
            if (cellVal && cellVal.toString().trim() === testCaseId) return obj;
        } else {
            const firstVal = row[1];
            if (firstVal && firstVal.toString().trim() === testCaseId) return obj;
        }
    }
    return null;
}

async function resolveRegisterData(dataTable: any, world: any): Promise<Record<string, any>> {
    if (dataTable) {
        const dt = dataTableToObject(dataTable);
        if (dt.test_case || dt['test_case']) {
            const id = dt.test_case || dt['test_case'];
            const loaded = await loadRegisterTestCaseFromExcel(id);
            if (loaded) {
                world.currentRegisterTestData = loaded;
                return loaded;
            }
        }
        return dt;
    }
    if ((world as any).currentRegisterTestData) return (world as any).currentRegisterTestData;
    return {};
}

// --- New compact handlers to match refactored feature (simple, inline parsing) ---
Given('the user opens the Air Canada event registration page', async function (this: any, dataTable: any) {
    onStepAdded(1);
    SubStep('Started step: the user opens the Air Canada event registration page');

    const world = this as any;
    const testData = await resolveRegisterData(dataTable, world);
    let url = '';
    if (testData && (testData.url || testData['url'])) url = testData.url || testData['url'];

    // fallback to previous inline parsing for backwards compat
    if (!url) {
        const raw = dataTable && dataTable.raw ? dataTable.raw() : [];
        url = raw[1] && raw[1][0] ? raw[1][0].trim() : '';
    }

    const wrapper = getWrapper(this);
    await wrapper.navigateTo(url);
    this.registerEventPage = new RegisterEventPage(wrapper);
});

When('the user opens the registration form and switches to the form tab', async function (this: any) {
    onStepAdded(2);
    SubStep('Started step: the user opens the registration form and switches to the form tab');
    const pageObj = this.registerEventPage || new RegisterEventPage(getWrapper(this));
    // click the register link which usually opens a new tab
    await pageObj.clickRegisterLink();

    // attempt to switch to the new tab (same logic as the more verbose handler below)
    const wrapper = getWrapper(this);
    const context = wrapper.page.context();
    let newPage: any = null;
    try {
        newPage = await context.waitForEvent('page', { timeout: 5000 });
    } catch (e) {
        const pages = context.pages();
        if (pages.length > 0) newPage = pages[pages.length - 1];
    }

    if (newPage) {
        await newPage.waitForLoadState('domcontentloaded');
        this.page = newPage; // update world page
        const wrapperForNew = getWrapper(this);
        this.registerEventPage = new RegisterEventPage(wrapperForNew);
    } else {
        // If no new page detected, keep using existing registerEventPage
        this.registerEventPage = pageObj;
    }
});

When('the user fills contact and event details', async function (this: any, dataTable: any) {
    onStepAdded(3);
    SubStep('Started step: the user fills contact and event details');
    const world = this as any;
    const testData = await resolveRegisterData(dataTable, world);

    // support both inline table (row array) and named fields from Excel
    let industry = '';
    let title = '';
    let firstName = '';
    let lastName = '';
    let email = '';
    let address = '';
    let phone = '';
    let eventName = '';
    let city = '';

    if (testData && Object.keys(testData).length > 0) {
        industry = (testData.industry || testData.Industry || '').toString().trim();
        title = (testData.title || testData.Title || '').toString().trim();
        firstName = (testData.firstName || testData.firstName || testData.FirstName || '').toString().trim();
        lastName = (testData.lastName || testData.LastName || testData.last_name || '').toString().trim();
        email = (testData.email || testData.Email || '').toString().trim();
        address = (testData.address || testData.Address || '').toString().trim();
        phone = (testData.phonenumber || testData.phone || testData.phonenumber || '').toString().trim();
        eventName = (testData.eventName || testData.eventName || testData.EventName || '').toString().trim();
        city = (testData.city || testData.City || '').toString().trim();
    } else {
        const row = dataTable.raw && dataTable.raw()[1] ? dataTable.raw()[1] : [];
        industry = (row[0] || '').trim();
        title = (row[1] || '').trim();
        firstName = (row[2] || '').trim();
        lastName = (row[3] || '').trim();
        email = (row[4] || '').trim();
        address = (row[5] || '').trim();
        phone = (row[6] || '').trim();
        eventName = (row[7] || '').trim();
        city = (row[8] || '').trim();
    }

    const page = this.registerEventPage || new RegisterEventPage(getWrapper(this));

    if (industry) {
        try {
            await page.selectIndustryByLabel(industry);
        } catch (e) {
            const map: Record<string, string> = { consulting: '1', energy: '2', finance: '3' };
            const key = industry.toLowerCase();
            if (map[key]) await page.selectIndustryByValue(map[key]);
        }
    }

    if (title) await page.selectTitleByValue(title.toLowerCase() === 'mr' ? '1' : '2');
    if (firstName) await page.fillFirstName(firstName);
    if (lastName) await page.fillLastName(lastName);
    if (email) await page.fillEmail(email);
    if (address) await page.fillAddress(address);
    if (phone) await page.fillTelephone(phone);
    if (eventName) await page.fillEventName(eventName);
    if (city) await page.fillCity(city);
});

When('the user selects event dates and passenger count', async function (this: any, dataTable: any) {
    onStepAdded(4);
    SubStep('Started step: the user selects event dates and passenger count');
    const world = this as any;
    const testData = await resolveRegisterData(dataTable, world);

    let startDate = '';
    let endDate = '';
    let passengers = '';

    if (testData && Object.keys(testData).length > 0) {
        startDate = (testData.startDate || testData.start_date || testData.StartDate || '').toString().trim();
        endDate = (testData.endDate || testData.end_date || testData.EndDate || '').toString().trim();
        passengers = (testData.passengers || testData.Passengers || '').toString().trim();
    } else {
        const row = dataTable.raw && dataTable.raw()[1] ? dataTable.raw()[1] : [];
        startDate = (row[0] || '').trim();
        endDate = (row[1] || '').trim();
        passengers = (row[2] || '').trim();
    }

    const page = this.registerEventPage || new RegisterEventPage(getWrapper(this));
    if (startDate) { await page.clickStartDate(); await page.fillStartDate(startDate); }
    if (endDate) { await page.clickEndDate(); await page.fillEndDate(endDate); }
    if (passengers) await page.fillPassengers(passengers);
});

When('the user accepts terms and confirms the registration', async function (this: any) {
    onStepAdded(5);
    SubStep('Started step: the user accepts terms and confirms the registration');
    const page = this.registerEventPage || new RegisterEventPage(getWrapper(this));
    await page.checkTerms();
    //await page.clickContinue();
    //await page.clickConfirm();
});

Then('the user sees the registration completed confirmation', async function (this: any) {
    onStepAdded(6);
    SubStep('Started step: the user sees the registration completed confirmation');
    const page = this.registerEventPage || new RegisterEventPage(getWrapper(this));
    await page.clickDone();
});

// --- End compact handlers ---

///////////////////////////////////////////////////////////////old code base 

Given('user navigates to {string} of the Air Canada event registration page', async function (url: string) {
    const wrapper = getWrapper(this);
    await wrapper.navigateTo(url);
    // close cookie/modal if present — try common close selectors
    const closeBtn = wrapper.page.locator('button[aria-label="Close"], .modal-close, .cookie-close, .close');
    try {
        await wrapper.page.waitForTimeout(1000);
        if (await closeBtn.isVisible({ timeout: 3000 })) {
            await closeBtn.click();
        }
    } catch (e) { /* ignore */ }
    logger.info(`Navigated to ${url}`);
});

When('user clicks on Register Your Event button', async function () {
    const wrapper = getWrapper(this);
    // use POM to click the register link on main page
    const regPage = new RegisterEventPage(wrapper);
    await regPage.clickRegisterLink();
    logger.info('Clicked Register Your Event (by xpath)');
 
});
 
When('user switches to new tab', async function () {
    const wrapper = getWrapper(this);
    const context = wrapper.page.context();
    // Wait for a new page to open (tab/window) with a short timeout, then fall back
    let newPage = null;
    try {
        newPage = await context.waitForEvent('page', { timeout: 10000 });
    } catch (e) {
        // no new page event fired within timeout — fallback to last page in context
        const pages = context.pages();
        if (pages.length > 0) newPage = pages[pages.length - 1];
    }
 
    if (!newPage) {
        throw new Error('Failed to find new tab/page after clicking register link');
    }
 
    // Prefer waiting for DOMContentLoaded which is more reliable than networkidle on pages with analytics
    await newPage.waitForLoadState('domcontentloaded');
 
    // check for known industry dropdown from the registration page object
    const regPage = new RegisterEventPage(getWrapper(this));
    const industry = newPage.locator(regPage.industryTypeDropdown);
    if (await industry.count() > 0) {
        await industry.waitFor({ state: 'visible', timeout: 8000 });
    }
 
    this.page = newPage; // update world page reference
    // initialize the page object for registration flows
    const wrapperForNew = getWrapper(this);
    this.registerEventPage = new RegisterEventPage(wrapperForNew);
    logger.info('Switched to new tab');
});
 
When('user selects the type of {string} from Industry drop down', async function (industry: string) {
    const page = this.registerEventPage || new RegisterEventPage(getWrapper(this));
    const map: Record<string, string> = {
        consulting: '1',
        energy: '2',
        finance: '3',
    };
 
    const key = industry.trim().toLowerCase();
    const value = map[key];
    if (value) await page.selectIndustryByValue(value);
    else await page.selectIndustryByLabel(industry);
    logger.info(`Selected industry: ${industry}`);
});
 
When('user selects {string} from title dropdown', async function (title: string) {
    const page = this.registerEventPage || new RegisterEventPage(getWrapper(this));
    const map: Record<string, string> = { mr: '1', mrs: '2' };
    const key = title.trim().toLowerCase();
    const value = map[key];
    if (value) await page.selectTitleByValue(value);
    else await page.selectTitleByValue('1');
    logger.info(`Selected title: ${title}`);
});
 
When('user enters {string} in first name textfield', async function (firstName: string) {
    const page = this.registerEventPage || new RegisterEventPage(getWrapper(this));
    await page.fillFirstName(firstName);
    logger.info(`Entered first name: ${firstName}`);
});
 
When('user enters {string} in last name textfield', async function (lastName: string) {
    const page = this.registerEventPage || new RegisterEventPage(getWrapper(this));
    await page.fillLastName(lastName);
    logger.info(`Entered last name: ${lastName}`);
});
 
When('user enters {string} in email address textfield', async function (email: string) {
    const page = this.registerEventPage || new RegisterEventPage(getWrapper(this));
    await page.fillEmail(email);
    logger.info(`Entered email: ${email}`);
});
 
When('user enters {string} in mailing address textfield', async function (address: string) {
    const page = this.registerEventPage || new RegisterEventPage(getWrapper(this));
    await page.fillAddress(address);
    logger.info(`Entered address: ${address}`);
});
 
When('user enters {string} in telephone textfield', async function (phone: string) {
    const page = this.registerEventPage || new RegisterEventPage(getWrapper(this));
    await page.fillTelephone(phone);
    logger.info(`Entered telephone: ${phone}`);
});
 
When('user enters {string} in event name textfield', async function (eventName: string) {
    const page = this.registerEventPage || new RegisterEventPage(getWrapper(this));
    await page.fillEventName(eventName);
    logger.info(`Entered event name: ${eventName}`);
});
 
When('user selects {string} from event city drop down', async function (city: string) {
    const page = this.registerEventPage || new RegisterEventPage(getWrapper(this));
    await page.fillCity(city);
    await page.wrapper.page.waitForTimeout(500);
    logger.info('Keyboard action: pressing ArrowDown to navigate city options');
    await page.wrapper.page.keyboard.press('ArrowDown');
    await page.wrapper.page.waitForTimeout(200);
    logger.info('Keyboard action: pressing Enter to select city');
    await page.wrapper.page.keyboard.press('Enter');
    logger.info(`Entered city: ${city}`);
});
 
When('user clicks on Start Date calendar option', async function () {
    const page = this.registerEventPage || new RegisterEventPage(getWrapper(this));
    await page.clickStartDate();
    (this as any)._lastClickedCalendar = 'start';
    logger.info('Opened start date picker');
});
 
When('user selects {string} from start calendar option', async function (dateStr: string) {
    const page = this.registerEventPage || new RegisterEventPage(getWrapper(this));
    const world = this as any;
    const last = world._lastClickedCalendar;
    if (last === 'end') {
        await page.fillEndDate(dateStr);
        logger.info(`Entered end date: ${dateStr}`);
    } else {
        await page.fillStartDate(dateStr);
        logger.info(`Entered start date: ${dateStr}`);
    }
    world._lastClickedCalendar = undefined;
});
 
When('user clicks on End Date calendar option', async function () {
    const page = this.registerEventPage || new RegisterEventPage(getWrapper(this));
    await page.clickEndDate();
    (this as any)._lastClickedCalendar = 'end';
    logger.info('Opened end date picker');
});
 
When('user selects {string} from end calendar option', async function (dateStr: string) {
    const page = this.registerEventPage || new RegisterEventPage(getWrapper(this));
    await page.fillEndDate(dateStr);
    logger.info(`Entered end date: ${dateStr}`);
});
 
When('user enters {string} in number of passengers textfield', async function (count: string) {
    const page = this.registerEventPage || new RegisterEventPage(getWrapper(this));
    await page.fillPassengers(count);
    logger.info(`Entered passengers: ${count}`);
});
 
When('user checks on Terms and Conditions checkbox', async function () {
    const page = this.registerEventPage || new RegisterEventPage(getWrapper(this));
    await page.checkTerms();
    logger.info('Clicked Terms and Conditions checkbox');
});
 
When('user clicks on Continue', async function () {
    const page = this.registerEventPage || new RegisterEventPage(getWrapper(this));
    await page.wrapper.page.waitForTimeout(10000);
    await page.clickContinue();
    logger.info('Clicked Continue');
});
 
When('user clicks on Confirm Registration', async function () {
    const page = this.registerEventPage || new RegisterEventPage(getWrapper(this));
    await page.clickConfirm();
    logger.info('Clicked Confirm Registration');
});
 
Then('user clicks on Done', async function () {
    const page = this.registerEventPage || new RegisterEventPage(getWrapper(this));
    await page.clickDone();
    logger.info('Clicked Done');
});

