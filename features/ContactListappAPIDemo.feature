Feature: Contact List app - API vs UI validation

  Scenario: Positive scenario - verify contacts from UI match API response
  Given user navigates to website and does login

    When the user extracts the contact information from the UI

    And the user fetches the contact list from the API

    Then the user compares the UI table with the complete API response
