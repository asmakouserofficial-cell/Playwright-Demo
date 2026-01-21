import { Given, When, Then } from '@cucumber/cucumber';
import { expect } from 'chai';
import * as path from 'path';
import { PlaywrightWrapper } from '../utils/wrapper';
import { createLogger } from '../utils/logger';
import { FlightStatusPage } from '../pages/pom/FlightStatusPage';
import { logSubStep } from '../utils/step-helpers';
import { onStepAdded } from '../utils/reporter-integration';
import * as ExcelJS from 'exceljs';
import { dataPaths } from '../config/config';

const logger = createLogger('flightstatus-steps');

const getWrapper = (world: any): PlaywrightWrapper => new PlaywrightWrapper(world.page);

// Helper function to take screenshots and return base64 data
const takeScreenshot = async (wrapper: PlaywrightWrapper, filename: string): Promise<string> => {
  const screenshotPath = path.join(process.cwd(), 'reports', 'screenshots', filename);
  const base64Data = await wrapper.takeScreenshotBase64();
  await wrapper.takeScreenshot(screenshotPath); // Still save to file for reference
  return base64Data;
};

// --- Excel data loader helpers ---
async function loadTestCaseFromExcel(testCaseId: string): Promise<Record<string, any>> {
  const excelDir = dataPaths && dataPaths.excel ? dataPaths.excel : './test-data/';
  const candidateFiles = [
    path.join(excelDir, 'FlightStatus.xlsx'),
    path.join(excelDir, 'FlightStatus.xls'),
    path.join(excelDir, 'testdata.xlsx'),
    path.join(excelDir, 'testdata.xls')
  ];

  let workbook = new ExcelJS.Workbook();
  let loaded = false;
  let lastErr: any = null;
  for (const f of candidateFiles) {
    try {
      await workbook.xlsx.readFile(f);
      loaded = true;
      logger.info(`Loaded test data from Excel: ${f}`);
      break;
    } catch (e) {
      lastErr = e;
      // try next
    }
  }
  if (!loaded) throw new Error(`Unable to load Excel test data. Tried: ${candidateFiles.join(', ')}. Last error: ${lastErr}`);

  const sheet = workbook.worksheets[0];
  if (!sheet) throw new Error('No worksheet found in Excel test data');

  // Read header row
  const headerRow = sheet.getRow(1).values as any[];
  // headerRow[0] is empty based on exceljs spec
  const headers = headerRow.slice(1).map((h: any) => (h || '').toString().trim());

  // Find matching row by test_case column (case-insensitive header)
  const testCaseColIndex = headers.findIndex(h => h.toLowerCase() === 'test_case') + 1; // +1 for exceljs 1-based

  for (let r = 2; r <= sheet.rowCount; r++) {
    const row = sheet.getRow(r);
    if (!row) continue;
    const values = row.values as any[];
    // build object
    const obj: Record<string, any> = {};
    for (let i = 1; i <= headers.length; i++) {
      const key = headers[i - 1] || `col${i}`;
      const val = values[i] !== undefined && values[i] !== null ? values[i] : '';
      obj[key] = typeof val === 'string' ? val.trim() : val;
    }
    if (testCaseColIndex > 0) {
      const cellVal = values[testCaseColIndex];
      if (cellVal && cellVal.toString().trim() === testCaseId) return obj;
    } else {
      // If no explicit test_case header, try match on first column
      const firstVal = values[1];
      if (firstVal && firstVal.toString().trim() === testCaseId) return obj;
    }
  }
  throw new Error(`Test case '${testCaseId}' not found in Excel test data`);
}

function dataTableToObject(dataTable: any): Record<string, any> {
  if (!dataTable) return {};
  try {
    const map = dataTable.rowsHash ? dataTable.rowsHash() : {};
    // normalize keys (trim)
    const result: Record<string, any> = {};
    Object.keys(map).forEach(k => { result[k.trim()] = (map as any)[k]; });
    return result;
  } catch (e) {
    // fallback to raw parsing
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

async function resolveTestData(dataTable: any, world: any): Promise<Record<string, any>> {
  // If a DataTable is supplied and it contains a test_case entry, load from Excel
  if (dataTable) {
    const dt = dataTableToObject(dataTable);
    if (dt.test_case || dt['test_case']) {
      const id = dt.test_case || dt['test_case'];
      const loaded = await loadTestCaseFromExcel(id);
      world.currentTestData = loaded;
      return loaded;
    }
    // otherwise use inline table
    return dt;
  }
  // If no dataTable, attempt to use previously loaded test data on world
  if (world.currentTestData) return world.currentTestData;
  return {};
}

// --- New thin steps to match refactored feature (use inline DataTables) ---
Given('User opens the Air Canada flight status page', async function (this: any, dataTable?: any) {
  const world = this as any;
  onStepAdded(1);
  await logSubStep('Started step: User opens the Air Canada flight status page');

  // Resolve test data (from DataTable or Excel)
  const testData = await resolveTestData(dataTable, world);
  let url = '';
  if (testData && (testData.url || testData['url'])) {
    url = testData.url || testData['url'];
  } else {
    // fallback to previous inline parsing for backwards compat
    const raw = dataTable ? dataTable.raw() : [];
    if (raw && raw.length >= 2 && raw[0].length === 1) {
      url = raw[1][0];
    }
  }

  const wrapper = getWrapper(world);
  const page = world.flightStatusPage || new FlightStatusPage(wrapper);
  // Navigate to the flight status page
  if (!url) {
    // use base url from config if nothing provided
    const { BASE_URL } = require('../config/config');
    url = BASE_URL ? BASE_URL : 'https://www.aircanada.com/home/ca/en/aco/flight-status';
  }
  await page.navigate(url);
  await logSubStep('Navigate to flight status page', wrapper, 'navigate', url);
  // store page and test data on world for later steps
  world.flightStatusPage = page;
  world.currentTestData = testData;
  // close any modal/popups that block flow (best-effort)
  try {
    const closeBtn = wrapper.page.locator('//button[@aria-label="Close"]');
    if (await closeBtn.count() > 0 && await closeBtn.isVisible()) await closeBtn.click();
  } catch (e) {}
});

When('User searches flights by route', async function (this: any, dataTable?: any) {
  const world = this as any;
  onStepAdded(2);
  await logSubStep('Started step: User searches flights by route');
  const wrapper = getWrapper(world);
  const page = world.flightStatusPage || new FlightStatusPage(wrapper);

  const testData = await resolveTestData(dataTable, world);
  let from = testData.departure_location || testData['departure_location'] || testData.from || testData['from'] || '';
  let to = testData.arrival_location || testData['arrival_location'] || testData.to || testData['to'] || '';

  // If still empty, try parsing inline table (backwards compat)
  if (!from && dataTable) {
    const raw = dataTable.raw();
    if (raw.length >= 2 && raw[0].length === 2) {
      from = raw[1][0];
      to = raw[1][1];
    }
  }

  // 2.1 Open flight status navigation
  await page.openFlightStatusNav();
  await logSubStep('Open flight status navigation', wrapper, 'click', 'Flight Status Navigation');
  // 2.2 Click on Routes button
  await page.clickFindByRoutes();
  await logSubStep('Click "Find by Routes" option', wrapper, 'click', 'Routes Button');
  // 2.3 Enter departure location
  const fromResult = await page.enterFrom(from);
  await logSubStep(`Enter departure location: ${from}`, wrapper, 'fill', from);
  // 2.4 Enter arrival location
  const toResult = await page.enterTo(to);
  await logSubStep(`Enter arrival location: ${to}`, wrapper, 'fill', to);
  // 2.5 Select date
  await page.openDatePicker();
  await logSubStep('Open date picker', wrapper, 'click', 'Date Picker');
  await page.chooseDate();
  await logSubStep('Select date', wrapper, 'click', 'Date Option');
  // 2.6 Search flights
  await page.clickSearch();
  await logSubStep('Click search button', wrapper, 'click', 'Search Button');
  world.departureLocation = from;
  world.arrivalLocation = to;
});

When('User re-enters route on the results page', async function (this: any, dataTable?: any) {
  const world = this as any;
  // Mark this as step 3 for correct grouping
  onStepAdded(3);
  await logSubStep('Started step: User re-enters route on the results page');
  const wrapper = getWrapper(world);
  const page = world.flightStatusPage || new FlightStatusPage(wrapper);

  const testData = await resolveTestData(dataTable, world);
  let from = testData.reentered_departure_location || testData['reentered_departure_location'] || testData.reenter_from || testData['reenter_from'] || testData.from || testData['from'] || '';
  let to = testData.reentered_arrival_location || testData['reentered_arrival_location'] || testData.reenter_to || testData['reenter_to'] || testData.to || testData['to'] || '';

  // fallback to inline table parsing if provided
  if (!from && dataTable) {
    const raw = dataTable.raw();
    if (raw.length >= 2 && raw[0].length === 2) {
      from = raw[1][0];
      to = raw[1][1];
    }
  }

  await page.reenterFrom(from);
  const fromScreenshotBase64 = await wrapper.takeScreenshotBase64();
  await wrapper.takeScreenshot(`reports/screenshots/reenter-departure-${from}.png`);
  await logSubStep('Re-enter departure location', wrapper, 'fill', from);
  
  await page.reenterTo(to);
  const toScreenshotBase64 = await wrapper.takeScreenshotBase64();
  await wrapper.takeScreenshot(`reports/screenshots/reenter-arrival-${to}.png`);
  await logSubStep('Re-enter arrival location', wrapper, 'fill', to);
  
  await page.clickSearchNewPage();
  const searchScreenshotBase64 = await wrapper.takeScreenshotBase64();
  await wrapper.takeScreenshot('reports/screenshots/reenter-search-click.png');
  await logSubStep('Click search on new page', wrapper, 'click', 'Search Button');
  
  world.departureLocation = from;
  world.arrivalLocation = to;
});

When('User filters results to show only non-stop flights', async function (this: any, dataTable?: any) {
  const world = this as any;
  const page = world.flightStatusPage || new FlightStatusPage(getWrapper(world));
  const wrapper = getWrapper(world);
  try {
    const stopsLocator = wrapper.page.locator(page.stopsDropdown);
    const count = await stopsLocator.count();
    if (count === 0) {
      logger.info('Stops dropdown not present on page — skipping stops filter and opening flight details');
      await page.clickTargetFlight();
      return;
    }
 
    if (await stopsLocator.isVisible({ timeout: 2000 })) {
      await stopsLocator.click({ timeout: 5000 });
      const noStopsLocator = wrapper.page.locator(page.allStopsOptionText);
      if (await noStopsLocator.count() > 0) {
        await noStopsLocator.first().click({ timeout: 5000 });
        try { await wrapper.page.click(page.closeicon, { timeout: 2000 }); } catch (e) {}
        logger.info('Applied No stops filter');
      } else {
        logger.info('No-stops option not found after opening dropdown — continuing without filter');
      }
    } else {
      logger.info('Stops dropdown present in DOM but not visible — skipping stops filter');
    }
  } catch (err) {
    logger.warn('Error while applying stops filter — skipping and continuing', err);
    await logSubStep('Apply stops filter', wrapper, 'verify', 'Error applying non-stop filter', 'error'); // No '-' in this value, so no change
  }
 
  // In all cases, attempt to open the flight details view
  await page.clickTargetFlight();
});

When('User opens a flight details view', async function (this: any, dataTable?: any) {
  const world = this as any;
  onStepAdded(5);
  await logSubStep('Started step: User opens a flight details view');
  const page = world.flightStatusPage || new FlightStatusPage(getWrapper(world));
  await page.clickTargetFlight();
});

When('User opens a flight details view and verifies the flight status and baggage information', async function (this: any, dataTable?: any) {
  const world = this as any;
  onStepAdded(6);
  await logSubStep('Started step: User opens a flight details view and verifies the flight status and baggage information');
  const page = world.flightStatusPage || new FlightStatusPage(getWrapper(world));
  const wrapper = getWrapper(world);
  // try to open details if present
  try {
    const target = wrapper.page.locator(page.targetflight).first();
    if (await target.count() > 0 && await target.isVisible({ timeout: 2000 })) {
      await page.clickTargetFlightAndWait();
      await wrapper.takeScreenshot('reports/screenshots/flight-details-click.png');
      await logSubStep('Click on flight details', wrapper, 'click', 'Flight Row');
    } else {
      logger.info('No flight result visible to open; proceeding to verification');
      await wrapper.takeScreenshot('reports/screenshots/no-flight-results.png');
      await logSubStep('No flight result visible to open', wrapper, 'verify', 'Flight Row', 'warn');
    }
  } catch (err) {
    logger.warn('Error trying to open flight details; proceeding to verification', err);
    await wrapper.takeScreenshot('reports/screenshots/flight-details-error.png');
    await logSubStep('Error opening flight details', wrapper, 'verify', 'Flight Row', 'error');
  }

  // perform verification using provided table or loaded Excel data
  const testData = await resolveTestData(dataTable, world);
  let accepted = '';
  if (testData && (testData['Accepted flight_status'] || testData.accepted || testData['accepted'])) {
    accepted = testData['Accepted flight_status'] || testData.accepted || testData['accepted'];
  } else {
    const raw = dataTable ? dataTable.raw() : [];
    if (raw.length >= 2 && raw[0].length >= 1) {
      accepted = raw[1][0];
    }
  }

  const obtainedStatus = (await page.getFlightStatusText() || '').toLowerCase();
  const expectedList = accepted.split('/').map((s: string) => s.trim().toLowerCase());
  const matched = expectedList.some((e: string) => obtainedStatus.includes(e));
  
  await wrapper.takeScreenshot('reports/screenshots/flight-status.png');
  if (!matched) {
    await wrapper.takeScreenshot('reports/screenshots/flight-status-fail.png');
    await logSubStep('Verify flight status', wrapper, 'verify', `Expected one of [${expectedList.join(',')}], got '${obtainedStatus}'`, 'fail');
    throw new Error(`Flight status '${obtainedStatus}' not in expected [${expectedList.join(',')}]`);
  } else {
    await wrapper.takeScreenshot('reports/screenshots/flight-status-pass.png');
    await logSubStep('Verify flight status', wrapper, 'verify', `Status '${obtainedStatus}' matches expected [${expectedList.join(',')}]`, 'pass');
  }

  const baggage = (await page.getBaggageCarouselText() || '').toLowerCase();
  await wrapper.takeScreenshot('reports/screenshots/baggage-info.png');
  await logSubStep('Get baggage carousel info', wrapper, 'verify', `Baggage: ${baggage}`);
  
  if (obtainedStatus.includes('arrived') || obtainedStatus.includes('early')) {
    if (isNaN(Number(baggage))) {
      await wrapper.takeScreenshot('reports/screenshots/baggage-number-fail.png');
      await logSubStep('Verify baggage carousel number', wrapper, 'verify', `Expected numeric value, got '${baggage}'`, 'fail');
      throw new Error(`Expected numeric baggage carousel for status ${obtainedStatus}, got '${baggage}'`);
    } else {
      await wrapper.takeScreenshot('reports/screenshots/baggage-number-pass.png');
      await logSubStep('Verify baggage carousel number', wrapper, 'verify', `Carousel number: ${baggage}`, 'pass');
    }
  } else {
    if (baggage !== 'n/a') {
      await wrapper.takeScreenshot('reports/screenshots/baggage-na-fail.png');
      await logSubStep('Verify baggage information', wrapper, 'verify', `Expected 'N/A', got '${baggage}'`, 'fail');
      throw new Error(`Expected 'N/A' baggage for status ${obtainedStatus}, got '${baggage}'`);
    } else {
      await wrapper.takeScreenshot('reports/screenshots/baggage-na-pass.png');
      await logSubStep('Verify baggage information', wrapper, 'verify', 'Correctly shows N/A', 'pass'); // Already N/A, so no change
    }
  }
});

Then('User verifies the flight status and baggage information', async function (this: any, dataTable?: any) {
  const world = this as any;
  onStepAdded(8);
  await logSubStep('Started step: User verifies the flight status and baggage information');
  const wrapper = getWrapper(world);

  const testData = await resolveTestData(dataTable, world);
  let accepted = '';
  await wrapper.takeScreenshot(`reports/screenshots/Verfies.png`);
  await logSubStep('Verifying Status and baggage', wrapper, 'vefify', 'NA');
  if (testData && (testData['Accepted flight_status'] || testData.accepted || testData['accepted'])) {
    accepted = testData['Accepted flight_status'] || testData.accepted || testData['accepted'];
  } else {
    const raw = dataTable ? dataTable.raw() : [];
    if (raw.length >= 2 && raw[0].length === 1) {
      accepted = raw[1][0];
    } else if (raw.length >= 2 && raw[0].length >= 1) {
      accepted = raw[1][0];
    } else {
      const map = dataTable && dataTable.rowsHash ? dataTable.rowsHash() : {};
      accepted = map['Accepted flight_status'] || map.Accepted || '';
    }
  }

  const page = world.flightStatusPage || new FlightStatusPage(getWrapper(world));
  const obtainedStatus = (await page.getFlightStatusText() || '').toLowerCase();
  const expectedList = accepted.split('/').map((s: string) => s.trim().toLowerCase());
  const matched = expectedList.some((e: string) => obtainedStatus.includes(e));
  
  if (!matched) throw new Error(`Flight status '${obtainedStatus}' not in expected [${expectedList.join(',')}]`);

  const baggage = (await page.getBaggageCarouselText() || '').toLowerCase();
  
  if (obtainedStatus.includes('arrived') || obtainedStatus.includes('early')) {
    if (isNaN(Number(baggage))) throw new Error(`Expected numeric baggage carousel for status ${obtainedStatus}, got '${baggage}'`);
  } else {
    if (baggage !== 'n/a') throw new Error(`Expected 'N/A' baggage for status ${obtainedStatus}, got '${baggage}'`);
  }
});

