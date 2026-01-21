Feature: Flight status — search by route and verify details

  Scenario: Positive scenario — search route and validate flight details (data-driven from Excel)
    Given User opens the Air Canada flight status page
    | test_case |
    | FS_Positive_01 |

    When User searches flights by route
    | test_case |
    | FS_Positive_01 |

    And User re-enters route on the results page
    | test_case |
    | FS_Positive_01 |


   And User filters results to show only non-stop flights
   | test_case |
   | FS_Positive_01 |

   Then User verifies the flight status and baggage information
   | test_case |
   | FS_Positive_01 |
  