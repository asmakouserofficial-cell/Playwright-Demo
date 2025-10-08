
import { Given, When, Then } from '@cucumber/cucumber';
import { PlaywrightWrapper } from '../utils/wrapper';
import { createLogger } from '../utils/logger';
import { Selectors } from './selectors';
import { RegisterEventPage } from '../pages/pom/RegisterEventPage';
 
const logger = createLogger('register-event-steps');
const selectors = new Selectors();
 
const getWrapper = (world: any): PlaywrightWrapper => new PlaywrightWrapper(world.page);
 
Given('user navigates to {string} of the Air Canada event registration page', async function (url: string) {
    const wrapper = getWrapper(this);
    await wrapper.navigateTo(url);
    // close cookie/modal if present
    const closeBtn = wrapper.page.locator(selectors.closeicon);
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
 
    // Wait for a known element on the registration page (industry dropdown) if present
    try {
        const industry = newPage.locator(selectors.industryTypeDropdown);
        if (await industry.count() > 0) {
            await industry.waitFor({ state: 'visible', timeout: 8000 });
        }
    } catch (e) {
        // ignore and proceed — page may use different structure
    }
 
    this.page = newPage; // update world page reference
    // initialize the page object for registration flows
    const wrapperForNew = getWrapper(this);
    this.registerEventPage = new RegisterEventPage(wrapperForNew);
    logger.info('Switched to new tab');
});
 
// When('user clicks on Type of Industry dropdown', async function () {
//   const wrapper = getWrapper(this);
//   await wrapper.click(selectors.industryTypeDropdown);
//   logger.info('Clicked Industry Type dropdown');
 
//   // Experiment: directly select option on the industry dropdown (can be removed easily)
//   //await wrapper.page.locator('//select[@id="industryType"]').selectOption({ value: '1' });
 
//   // If you prefer the exact form you provided and have a `page` variable in scope, uncomment:
//   // await page.locator('//select[@id="industryType"]').selectOption({ value: '1' });
// });
 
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
 
// city selection step is intentionally left commented out in the feature; keep the existing implementation available
When('user selects {string} from event city drop down', async function (city: string) {
    const page = this.registerEventPage || new RegisterEventPage(getWrapper(this));
    await page.fillCity(city);
    await page.wrapper.page.waitForTimeout(3000);
    await page.wrapper.page.keyboard.press('Enter');
    logger.info(`Entered city: ${city}`);
});
 
When('user clicks on Start Date calendar option', async function () {
    const page = this.registerEventPage || new RegisterEventPage(getWrapper(this));
    await page.clickStartDate();
    (this as any)._lastClickedCalendar = 'start';
    logger.info('Opened start date picker');
});
 
// unified calendar selection handler (disambiguated by last clicked calendar)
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
 
 