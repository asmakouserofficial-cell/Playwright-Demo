import { BasePage } from '../base/BasePage';
import { PlaywrightWrapper } from '../../utils/wrapper';

export class RegisterEventPage extends BasePage {
  // locators (copied from selectors)
  registerEventLink = '//a[text()="Register your event"]';
  industryTypeDropdown = '//select[@id="industryType"]';
  titleDropdown = '//select[@id="tittleselect"]';
  firstNameInput = '//input[@name="strContactFirstName"]';
  lastNameInput = '//input[@name="strContactLastName"]';
  emailInput = '//input[@name="strEmailAddress"]';
  addressInput = '//input[@name="strAddress1"]';
  telephoneInput = '//input[@name="strTelephone"]';
  eventNameInput = '//input[@name="strMeetingName"]';
  cityInput = '//input[@name="strMeetingCity"]';
  startDateInput = '//input[@id="startdate"]';
  endDateInput = '//input[@id="enddate"]';
  passengersInput = '//input[@name="strAllocation"]';
  termsCheckbox = '//input[@name="blConfirmInformation"]';
  continueButton = '//input[@name="continue"]';
  confirmButton = '//button[contains(normalize-space(.),"Confirm Registration") or contains(normalize-space(.),"Confirm")]';
  doneButton = '//button[contains(normalize-space(.),"Done") or contains(normalize-space(.),"Finish")]';

  constructor(wrapper: PlaywrightWrapper) {
    super(wrapper);
  }

  async clickRegisterLink() {
    await this.wrapper.click(this.registerEventLink);
  }

  async selectIndustryByValue(value: string) {
    await this.wrapper.page.locator(this.industryTypeDropdown).selectOption({ value });
  }

  async selectIndustryByLabel(label: string) {
    await this.wrapper.page.locator(this.industryTypeDropdown).selectOption({ label });
  }

  async selectTitleByValue(value: string) {
    await this.wrapper.page.locator(this.titleDropdown).selectOption({ value });
  }

  async fillFirstName(name: string) { await this.wrapper.fill(this.firstNameInput, name); }
  async fillLastName(name: string) { await this.wrapper.fill(this.lastNameInput, name); }
  async fillEmail(email: string) { await this.wrapper.fill(this.emailInput, email); }
  async fillAddress(addr: string) { await this.wrapper.fill(this.addressInput, addr); }
  async fillTelephone(phone: string) { await this.wrapper.fill(this.telephoneInput, phone); }
  async fillEventName(name: string) { await this.wrapper.fill(this.eventNameInput, name); }
  async fillCity(city: string) {
    await this.wrapper.fill(this.cityInput, city);
    // focus the city input, then press ArrowDown and Enter to pick an autocomplete suggestion
    await this.wrapper.page.locator(this.cityInput).focus();
    await this.wrapper.page.keyboard.press('ArrowDown');
    console.log('Pressed ArrowDown on city input');
    await this.wrapper.page.keyboard.press('Enter');
    console.log('Pressed Enter on city input');
  }
  async clickStartDate() { await this.wrapper.click(this.startDateInput); }
  async clickEndDate() { await this.wrapper.click(this.endDateInput); }
  async fillStartDate(dateStr: string) { await this.wrapper.fill(this.startDateInput, dateStr); }
  async fillEndDate(dateStr: string) { await this.wrapper.fill(this.endDateInput, dateStr); }
  async fillPassengers(count: string) { await this.wrapper.fill(this.passengersInput, count); }
  async checkTerms() { await this.wrapper.click(this.termsCheckbox); }
  async clickContinue() { await this.wrapper.click(this.continueButton); }
  async clickConfirm() { await this.wrapper.click(this.confirmButton); }
  async clickDone() { await this.wrapper.click(this.doneButton); }
}
