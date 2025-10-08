Feature: API validation of Contact List app
  Scenario Outline: Positive Scenario
    Given user navigates to "<url>" of Contact List app
    When user enters the "<email>" in the email field
    And user enters the "<password>" in the password field
    And user clicks on the login button
    And user extracts the contact information from the UI
    Then user compares the UI table with the complete API response
    Examples:
      | url                                                 | email          | password   |
      | https://thinking-tester-contact-list.herokuapp.com/ | asma@gmail.com | myPassword |