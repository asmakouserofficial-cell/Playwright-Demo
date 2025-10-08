@event-registration
Feature: Event Registration
 
  Scenario Outline: User successfully creates a new event registration
    Given user navigates to "<url>" of the Air Canada event registration page
    When user clicks on Register Your Event button
    And user switches to new tab
    And user selects the type of "<industry>" from Industry drop down
    And user selects "<title>" from title dropdown
    And user enters "<firstName>" in first name textfield
    And user enters "<lastName>" in last name textfield
    And user enters "<email>" in email address textfield
    And user enters "<address>" in mailing address textfield
    And user enters "<phonenumber>" in telephone textfield
    And user enters "<eventName>" in event name textfield
    And user clicks on Start Date calendar option
    And user selects "<startDate>" from start calendar option
    And user clicks on End Date calendar option
    And user selects "<endDate>" from end calendar option
    And user enters "<passengers>" in number of passengers textfield
    And user checks on Terms and Conditions checkbox
    And user clicks on Continue
    And user clicks on Confirm Registration
    Then user clicks on Done
 

 
  Examples:
    | url                                                                                                     | industry   | title | firstName | lastName | email                | address           | phone      | eventName          | city    | startDate  | endDate    | passengers |
    | https://www.aircanada.com/ca/en/aco/home/plan/special-assistance/meetings-and-conventions.html#/        | Consulting | Mr    | John      | Smith    | karthikmanivel4@example.com   | 123 Main Street  | 4165550123 | Annual Conference  | Chennai | 2023-11-15 | 2023-11-18 | 10   |


 
  