Feature: Verify Air Canada flight status for a valid route
 
  
  Scenario Outline: Positive Scenario
    Given user navigates to "<url>" of the Air Canada web page
    When user clicks on Flight status
    And user clicks on Find by Routes
    And user enters "<departure_location>" in the from field
    And user enters "<arrival_location>" in the to field
    And user clicks on the departure date dropdown
    And user chooses the date of the flight
    And user clicks on the Search button
    And user verifies that the entered departure and arrival location are accurately reflected on the flight status page
    And user re-enters "<reentered departure_location>" in the from field of flight status page
    And user re-enters "<reentered arrival_location>" in the to field of flight status page
    And user clicks on the Search button on the flight status page
    And user verifies that the entered departure and arrival location are  reflected on the flight status page
    And user clicks on the Stops dropdown
    And user selects the No stops option
    And user clicks on the target flight
    And user verifies that the flight status is "<Accepted flight_status>" displayed based on its current state
    And user records the duration of the flight
   Then user verifies the baggage carousel information
 
 
  Examples:
    | url                                                                 | departure_location | arrival_location | reentered departure_location | reentered arrival_location | Accepted flight_status |
    | https://www.aircanada.com/home/ca/en/aco/flight-status               | YYZ                | YUL              | YUL                         | CNF                       | On time/Early/Delayed/Cancelled/Scheduled |