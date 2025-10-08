export class Selectors {
    // Flight search selectors (preserve existing)
    flightStatusNav="//span[text()='Flight status']";
    findByRoutesBtn="//input[@value='route']";
   fromField="//input[@name='abcFormFieldElement40']";
   chooseoptionfromfield="//*[text()='From']//following::div[@class='abc-ripple-wrapper']";
    toField="//input[@id='abcFormFieldElement41']";
    chooseoptiontofield="//*[text()='To']//following::div[@class='abc-ripple-wrapper'][1]";
    dateField="//div[@class='abc-form-element-main abc-form-element-combobox abc-form-element-custom-combobox user-select-none ng-star-inserted option-selected']";
    dateSelectable="//ul[@aria-label='Departure date']//li[7]";
    searchButton="(//span[@class='ac-button-text ng-star-inserted'])[1]";
    verifyfromlocation="//span[@class='airport-name origin']";
    verifytoLocation="//span[@class='airport-name destination']";


    
    reenterfromfield="(//input[contains(@id,'abcFormFieldElement')])[1]";
    chooseoptionreenterfromfield="(//*[text()='From']//following::div[@class='abc-ripple-wrapper'])[2]";
    reentertofield="(//input[contains(@id,'abcFormFieldElement')])[2]";
    chooseoptionreentertofield="(//*[text()='To']//following::div[@class='abc-ripple-wrapper'])[2]";

    stopsDropdown="//div[@aria-label='Stops']";
    allStopsOptionText="(//input[contains(@id,'abcRadioButtonElement')])[1]";
    closeicon="//*[@class='icon icon-close']";
    searchbuttonnewpage="//button[@class='abc-button abc-button-height-default abc-button-theme-blue abc-button-type-primary abc-dir-ltr user-select-none ng-star-inserted']//span[text()=' Search ']"
    //targetflight="(//div[@class='mat-ripple flight-card remove-card-margin radius-card-bottom'])[1]";
    targetflight="//div[@class='flight-cards-wrapper ng-star-inserted']//div[@class='ac-card ng-star-inserted'][1]";
    flightStatusText="//div[@class='flight-statuses column']//h2[@class='ng-star-inserted']";
    baggageCarousel="//span[contains(@class, 'col2') and contains(text(), 'Baggage carousel')]     /following-sibling::span[contains(@class, 'col3')]//span[contains(@class, 'ng-star-inserted')]";

    flightDuration="//span[text()='Duration']";
    flightDistance="//span[text()='Distance']";


//register event page selectors




     registerEventLink = '//a[text()="Register your event"]';
    industryTypeDropdown = '//select[@id="industryType"]';
    consultingOption = '//select[@id="industryType"]/option[@value="1"]|//select[@id="industryType"]/option[text()="Consulting/Engineering                            "]';
    energyOption = '//select[@id="industryType"]/option[@value="2"]';
    financeOption = '//select[@id="industryType"]/option[@value="4"]';
    titleDropdown = '//select[@id="tittleselect"]';
    titleOption = '//select[@id="tittleselect"]//option[@value="1"]';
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

      //api contact list app selectors

          emailField="//input[@id='email']";
          passwordField="//input[@id='password']";
          loginButton="//button[@id='submit']";
    }




