import { BasePage } from '../base/BasePage';
import { PlaywrightWrapper } from '../../utils/wrapper';

export class FlightStatusPage extends BasePage {
  // FlightStatus-specific locators (moved from global selectors)
  flightStatusNav = "//span[text()='Flight status']";
  findByRoutesBtn = "//input[@value='route']";
  fromField = "//input[@name='abcFormFieldElement40']";
  chooseoptionfromfield = "//*[text()='From']//following::div[@class='abc-ripple-wrapper']";
  toField = "//input[@id='abcFormFieldElement41']";
  chooseoptiontofield = "//*[text()='To']//following::div[@class='abc-ripple-wrapper'][1]";
  dateField = "//div[@class='abc-form-element-main abc-form-element-combobox abc-form-element-custom-combobox user-select-none ng-star-inserted option-selected']";
  dateSelectable = "//ul[@aria-label='Departure date']//li[7]";
  searchButton = "(//span[@class='ac-button-text ng-star-inserted'])[1]";
  verifyfromlocation = "//span[@class='airport-name origin']";
  verifytoLocation = "//span[@class='airport-name destination']";

  reenterfromfield = "(//input[contains(@id,'abcFormFieldElement')])[1]";
  chooseoptionreenterfromfield = "(//*[text()='From']//following::div[@class='abc-ripple-wrapper'])[2]";
  reentertofield = "(//input[contains(@id,'abcFormFieldElement')])[2]";
  chooseoptionreentertofield = "(//*[text()='To']//following::div[@class='abc-ripple-wrapper'])[2]";

  stopsDropdown = "//div[@aria-label='Stops']";
  allStopsOptionText = "(//input[contains(@id,'abcRadioButtonElement')])[1]";
  closeicon = "//*[@class='icon icon-close']";
  searchbuttonnewpage = "//button[@class='abc-button abc-button-height-default abc-button-theme-blue abc-button-type-primary abc-dir-ltr user-select-none ng-star-inserted']//span[text()=' Search ']";
  //targetflight = "//div[@class='flight-cards-wrapper ng-star-inserted']//div[@class='ac-card ng-star-inserted'][1]//div[@class='flight-cards-container ng-star-inserted'][1]";
  targetflight="((//div[@class='flight-icon'])[1]//preceding::div[@class='flight-number-status'])[1]";
  //targetflight = "//div[@class='flight-cards-wrapper ng-star-inserted']//div[@class='ac-card ng-star-inserted'][1]";
  flightStatusText = "//div[@class='flight-statuses column']//h2[@class='ng-star-inserted']";
  baggageCarousel = "//span[contains(@class, 'col2') and contains(text(), 'Baggage carousel')]     /following-sibling::span[contains(@class, 'col3')]//span[contains(@class, 'ng-star-inserted')]";

  flightDuration = "//span[text()='Duration']";

  constructor(wrapper: PlaywrightWrapper) {
    super(wrapper);
  }

  async navigate(url: string) {
    await this.wrapper.navigateTo(url);
  }

  async openFlightStatusNav() {
    await this.wrapper.click(this.flightStatusNav);
  }

  async clickFindByRoutes() {
    await this.wrapper.click(this.findByRoutesBtn);
  }

  async enterFrom(location: string) {
    await this.wrapper.fill(this.fromField, location);
    await this.wrapper.click(this.chooseoptionfromfield);
    await this.wrapper.page.keyboard.press('Enter');
    this.wrapper.page.waitForTimeout(300);
  }

  async enterTo(location: string) {
    await this.wrapper.fill(this.toField, location);
    await this.wrapper.click(this.chooseoptiontofield);
    await this.wrapper.page.keyboard.press('Enter');
    this.wrapper.page.waitForTimeout(300);
  }

  async openDatePicker() {
    await this.wrapper.click(this.dateField);
  }

  async chooseDate() {
    const dateOpt = this.wrapper.page.locator(this.dateSelectable).first();
    if (await dateOpt.count() > 0) {
      await dateOpt.click();
    } else {
      await this.wrapper.page.keyboard.press('Enter');
    }
  }

  async clickSearch() {
    await this.wrapper.click(this.searchButton);
  }

  async getFromText() {
    return (await this.wrapper.getText(this.verifyfromlocation)).trim();
  }

  async getToText() {
    return (await this.wrapper.getText(this.verifytoLocation)).trim();
  }

  // Additional actions reused later in test
  async reenterFrom(location: string) {
    await this.wrapper.click(this.reenterfromfield);
    await this.wrapper.fill(this.reenterfromfield, '');
    await this.wrapper.fill(this.reenterfromfield, location);
    await this.wrapper.click(this.chooseoptionreenterfromfield);
    await this.wrapper.page.keyboard.press('Enter');
  }

  async reenterTo(location: string) {
    await this.wrapper.click(this.reentertofield);
    await this.wrapper.fill(this.reentertofield, '');
    await this.wrapper.fill(this.reentertofield, location);
    await this.wrapper.click(this.chooseoptionreentertofield);
    await this.wrapper.page.keyboard.press('Enter');
  }

  async clickSearchNewPage() {
    await this.wrapper.click(this.searchbuttonnewpage);
  }

  async openStopsDropdown() {
    try {
      await this.wrapper.click(this.stopsDropdown);
    } catch (e) {
      // ignore if not present
    }
  }

  async selectNoStops() {
    try {
      await this.wrapper.click(this.allStopsOptionText);
      await this.wrapper.click(this.closeicon);
    } catch (e) {
      // ignore
    }
  }

  async clickTargetFlight() {
    const firstResult = this.wrapper.page.locator(this.targetflight);
    await firstResult.waitFor({ state: 'visible', timeout: 10000 });
    await firstResult.click();
  }

  async clickTargetFlightAndWait() {
    // Click the first result and wait for the flight status section to render
    await this.clickTargetFlight();
    try {
      await this.wrapper.page.waitForSelector(this.flightStatusText, { state: 'visible', timeout: 10000 });
    } catch (e) {
      // fallback small wait if selector didn't become visible in time
      await this.wrapper.page.waitForTimeout(500);
    }
  }

  async getFlightStatusText() {
    return (await this.wrapper.getText(this.flightStatusText)).trim();
  }

  async getBaggageCarouselText() {
    return (await this.wrapper.getText(this.baggageCarousel)).trim();
  }

  async recordDuration() {
    await this.wrapper.page.waitForSelector(this.flightDuration, { state: 'visible', timeout: 5000 });
    const raw = await this.wrapper.page.textContent(this.flightDuration);
    return (raw || '').trim();
  }
}
