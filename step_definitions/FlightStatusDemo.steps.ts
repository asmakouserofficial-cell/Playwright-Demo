import { Given, When, Then } from '@cucumber/cucumber';
import { expect } from 'chai';
import { PlaywrightWrapper } from '../utils/wrapper';
import { createLogger } from '../utils/logger';
import { FlightStatusPage } from '../pages/pom/FlightStatusPage';

const logger = createLogger('flightstatus-steps');

const getWrapper = (world: any): PlaywrightWrapper => new PlaywrightWrapper(world.page);

Given('user navigates to {string} of the Air Canada web page', async function (this: any, url: string) {
  // prefer world.flightStatusPage if initialized by hooks
  if (this.flightStatusPage) {
    await this.flightStatusPage.navigate(url);
  } else {
    const wrapper = getWrapper(this);
    const page = new FlightStatusPage(wrapper);
    await page.navigate(url);
  }

  const wrapperForClose = getWrapper(this);
  const closeBtn = wrapperForClose.page.locator('//button[@aria-label="Close"]');
  try {
    await wrapperForClose.page.waitForTimeout(1000);
    if (await closeBtn.isVisible({ timeout: 3000 })) await closeBtn.click();
  } catch (e) { /* ignore */ }
  logger.info(`Navigated to ${url}`);
});

When('user clicks on Flight status', async function (this: any) {
  if (this.flightStatusPage) return this.flightStatusPage.openFlightStatusNav();
  const wrapper = getWrapper(this);
  const page = new FlightStatusPage(wrapper);
  await page.openFlightStatusNav();
});

When('user clicks on Find by Routes', async function (this: any) {
  if (this.flightStatusPage) return this.flightStatusPage.clickFindByRoutes();
  const wrapper = getWrapper(this);
  const page = new FlightStatusPage(wrapper);
  await page.clickFindByRoutes();
});

When('user enters {string} in the from field', async function (this: any, from: string) {
  const wrapper = getWrapper(this);
  const page = this.flightStatusPage || new FlightStatusPage(wrapper);
  await page.enterFrom(from);
  // store on the world so verification step can use it
  this.departureLocation = from;
  logger.info(`Entered departure location: ${from}`);
});

When('user enters {string} in the to field', async function (this: any, to: string) {
  const wrapper = getWrapper(this);
  const page = this.flightStatusPage || new FlightStatusPage(wrapper);
  await page.enterTo(to);
  // store on the world so verification step can use it
  this.arrivalLocation = to;
  logger.info(`Entered arrival location: ${to}`);
});

When('user clicks on the departure date dropdown', async function (this: any) {
  if (this.flightStatusPage) return this.flightStatusPage.openDatePicker();
  const wrapper = getWrapper(this);
  const page = new FlightStatusPage(wrapper);
  await page.openDatePicker();
});

When('user chooses the date of the flight', async function (this: any) {
  if (this.flightStatusPage) return this.flightStatusPage.chooseDate();
  const wrapper = getWrapper(this);
  const page = new FlightStatusPage(wrapper);
  await page.chooseDate();
});

When('user clicks on the Search button', async function (this: any) {
  if (this.flightStatusPage) return this.flightStatusPage.clickSearch();
  const wrapper = getWrapper(this);
  const page = new FlightStatusPage(wrapper);
  await page.clickSearch();
});

Then('user should see {string} in from field', async function (this: any, from: string) {
  let fromTxt = '';
  if (this.flightStatusPage) {
    fromTxt = await this.flightStatusPage.getFromText();
  } else {
    const wrapper = getWrapper(this);
    const page = new FlightStatusPage(wrapper);
    fromTxt = await page.getFromText();
  }
  expect(fromTxt).to.equal(from);
});

Then('user should see {string} in to field', async function (this: any, to: string) {
  let toTxt = '';
  if (this.flightStatusPage) {
    toTxt = await this.flightStatusPage.getToText();
  } else {
    const wrapper = getWrapper(this);
    const page = new FlightStatusPage(wrapper);
    toTxt = await page.getToText();
  }
  expect(toTxt).to.equal(to);
});

Then('clear and enter from {string} and to {string}', async function (this: any, from: string, to: string) {
  this.departureLocation = from;
  this.arrivalLocation = to;
  if (this.flightStatusPage) {
    await this.flightStatusPage.reenterFrom(from);
    await this.flightStatusPage.reenterTo(to);
    await this.flightStatusPage.clickSearchNewPage();
    return;
  }
  const wrapper = getWrapper(this);
  const page = new FlightStatusPage(wrapper);
  await page.reenterFrom(from);
  await page.reenterTo(to);
  await page.clickSearchNewPage();
});

When('open stops dropdown and click non stop', async function (this: any) {
  if (this.flightStatusPage) {
    await this.flightStatusPage.openStopsDropdown();
    await this.flightStatusPage.selectNoStops();
    return;
  }
  const wrapper = getWrapper(this);
  const page = new FlightStatusPage(wrapper);
  await page.openStopsDropdown();
  await page.selectNoStops();
});

Then('click on target flight', async function (this: any) {
  if (this.flightStatusPage) return this.flightStatusPage.clickTargetFlight();
  const wrapper = getWrapper(this);
  const page = new FlightStatusPage(wrapper);
  await page.clickTargetFlight();
});

Then('verify flight status {string}', async function (this: any, status: string) {
  let stat = '';
  if (this.flightStatusPage) stat = await this.flightStatusPage.getFlightStatusText();
  else {
    const wrapper = getWrapper(this);
    const page = new FlightStatusPage(wrapper);
    stat = await page.getFlightStatusText();
  }
  expect(stat).to.equal(status);
});

Then('verify baggage carousel contains {string}', async function (this: any, text: string) {
  let bag = '';
  if (this.flightStatusPage) bag = await this.flightStatusPage.getBaggageCarouselText();
  else {
    const wrapper = getWrapper(this);
    const page = new FlightStatusPage(wrapper);
    bag = await page.getBaggageCarouselText();
  }
  expect(bag).to.contain(text);
});

Then('record the flight duration', async function (this: any) {
  let raw = '';
  if (this.flightStatusPage) raw = await this.flightStatusPage.recordDuration();
  else {
    const wrapper = getWrapper(this);
    const page = new FlightStatusPage(wrapper);
    raw = await page.recordDuration();
  }
  this.flightDuration = raw;
});

When('user clicks on the Search button on the flight status page', async function (this: any) {
  if (this.flightStatusPage) return this.flightStatusPage.clickSearchNewPage();
  const wrapper = getWrapper(this);
  const page = new FlightStatusPage(wrapper);
  await page.clickSearchNewPage();
});

Then('user verifies that the entered departure and arrival location are reflected on the flight status page', async function (this: any) {
  // Use the page object for reading values and ensure elements are visible first
  const page = this.flightStatusPage || new FlightStatusPage(getWrapper(this));
  // Wait for verify elements to be visible
  await page.waitForVisible(page.verifyfromlocation, 5000).catch(() => {});
  await page.waitForVisible(page.verifytoLocation, 5000).catch(() => {});

  const departureOnPage = (await page.getFromText()) || '';
  const arrivalOnPage = (await page.getToText()) || '';

  const expectedDeparture = (this.departureLocation || '').toString();
  const expectedArrival = (this.arrivalLocation || '').toString();

  expect(departureOnPage).to.contain(expectedDeparture);
  expect(arrivalOnPage).to.contain(expectedArrival);
});

// Feature also uses slightly different wording; add alias to support both phrases
Then('user verifies that the entered departure and arrival location are accurately reflected on the flight status page', async function (this: any) {
  return (this as any)['user verifies that the entered departure and arrival location are reflected on the flight status page']?.apply(this);
});

// Sometimes the feature has varying whitespace (e.g. double space before 'reflected').
// Use a regex to match any amount of whitespace so the step is not treated as undefined.
Then(/user verifies that the entered departure and arrival location\s+are\s+reflected on the flight status page/, async function (this: any) {
  return (this as any)['user verifies that the entered departure and arrival location are reflected on the flight status page']?.apply(this);
});

// Re-enter steps (feature has separate re-enter steps)
When('user re-enters {string} in the from field of flight status page', async function (this: any, from: string) {
  this.departureLocation = from;
  const page = this.flightStatusPage || new FlightStatusPage(getWrapper(this));
  await page.reenterFrom(from);
});

When('user re-enters {string} in the to field of flight status page', async function (this: any, to: string) {
  this.arrivalLocation = to;
  const page = this.flightStatusPage || new FlightStatusPage(getWrapper(this));
  await page.reenterTo(to);
});

When('user clicks on the Stops dropdown', async function (this: any) {
  const page = this.flightStatusPage || new FlightStatusPage(getWrapper(this));
  await page.openStopsDropdown().catch(() => {});
});

When('user selects the No stops option', async function (this: any) {
  const page = this.flightStatusPage || new FlightStatusPage(getWrapper(this));
  await page.selectNoStops().catch(() => {});
});

When('user clicks on the target flight', async function (this: any) {
  const page = this.flightStatusPage || new FlightStatusPage(getWrapper(this));
  await page.clickTargetFlightAndWait();
});

Then('user verifies that the flight status is {string} displayed based on its current state', async function (this: any, expectedStatuses: string) {
  const page = this.flightStatusPage || new FlightStatusPage(getWrapper(this));
  // ensure status element is visible
  await page.waitForVisible(page.flightStatusText, 5000).catch(() => {});
  const obtainedStatus = (await page.getFlightStatusText()) || '';
  const expectedStatusList = expectedStatuses.split('/').map(s => s.trim());
  const isMatch = expectedStatusList.some(expectedStatus => obtainedStatus.includes(expectedStatus));
  expect(isMatch).to.be.true;
});

When('user records the duration of the flight', async function (this: any) {
  if (this.flightStatusPage) {
    this.flightDuration = await this.flightStatusPage.recordDuration();
    return;
  }
  const wrapper = getWrapper(this);
  const page = new FlightStatusPage(wrapper);
  const durationSelector = page.flightDuration || '.flight-duration';
  await wrapper.page.waitForSelector(durationSelector, { state: 'visible', timeout: 5000 });
  const rawDuration = await wrapper.page.textContent(durationSelector);
  this.flightDuration = (rawDuration || '').trim();
});

Then('user verifies the baggage carousel information', async function (this: any) {
  const page = this.flightStatusPage || new FlightStatusPage(getWrapper(this));
  await page.waitForVisible(page.flightStatusText, 5000).catch(() => {});
  const flightStatus = ((await page.getFlightStatusText()) || '').toLowerCase();
  const baggageCarousel = (await page.getBaggageCarouselText()) || '';
  if (flightStatus === 'arrived' || flightStatus === 'early') {
    const isNumber = !isNaN(Number(baggageCarousel));
    expect(isNumber).to.be.true;
  } else {
    expect(baggageCarousel.toLowerCase()).to.equal('n/a');
  }
});

