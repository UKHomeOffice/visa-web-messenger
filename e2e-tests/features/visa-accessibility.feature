@VisaAccessibilityTest
Feature: VISA web messenger accessibility
  As a user of the UK Visas and Immigration chat service
  I want each page and meaningful journey state to be accessible
  So that I can use the service with assistive technology

  Scenario: Accessibility - Accept analytics cookies
    Given I open the VISA web messenger
    And I should see cookie banner action controls
    And the VISA page or state "Home page with cookie banner" should have no accessibility violations
    When I accept analytics cookies
    Then cookie action buttons should no longer be visible
    And I should see the hide cookie message button
    And the VISA page or state "Home page after accepting cookies" should have no accessibility violations
    When I hide the cookie acceptance message
    Then I should not see the hide cookie message button
    And the VISA page or state "Home page after hiding cookie message" should have no accessibility violations
#**************************************************************************
#
#**************************************************************************

  Scenario: Accessibility - Reject analytics cookies
    Given I open the VISA web messenger
    And I should see cookie banner action controls
    And the VISA page or state "Home page with cookie banner before rejecting" should have no accessibility violations
    When I reject analytics cookies
    Then cookie action buttons should no longer be visible
    And I should see the hide cookie message button
    And the VISA page or state "Home page after rejecting cookies" should have no accessibility violations
    When I hide the cookie acceptance message
    Then I should not see the hide cookie message button
    And the VISA page or state "Home page after hiding rejected-cookie message" should have no accessibility violations
#**************************************************************************
#
#**************************************************************************

  Scenario: Accessibility - Invalid page
    Given I open an invalid VISA page
    Then I should see the page not found heading
    And the VISA page or state "Page not found" should have no accessibility violations
#**************************************************************************
#
#**************************************************************************

  Scenario: Accessibility - Work quick replies, chat, and end chat
    Given I open the VISA web messenger
    And I dismiss cookies by accepting
    Then I should see the following quick reply buttons
      | Work          |
      | Something Else |
    And the VISA page or state "Home page with initial quick replies" should have no accessibility violations
    When I click the quick reply button "Work"
    Then I should see the following quick reply buttons
      | Outside the UK |
      | Within the UK  |
    And the VISA page or state "Work journey - country options" should have no accessibility violations
    When I click the quick reply button "Outside the UK"
    Then I should see the following quick reply buttons
      | About Skilled Worker Visa |
      | Eligibility                |
    And the VISA page or state "Work journey - topic options" should have no accessibility violations
    When I click the quick reply button "About Skilled Worker Visa"
    Then I should see the following quick reply buttons
      | Yes |
      | No  |
    And the VISA page or state "Work journey - continuation question" should have no accessibility violations
    When I click the quick reply button "Yes"
    Then I should see the assistant message containing "How can we help you today? Please enter your query"
    And I should see chat controls
    And the VISA page or state "Chat input after quick-reply journey" should have no accessibility violations
    When I send the message "Accessibility journey test"
    Then I should see my message "Accessibility journey test"
    And I should receive one more assistant response
    And the VISA page or state "Chat after user and assistant messages" should have no accessibility violations
    When I open the end chat dialog
    Then I should see end chat confirmation controls
    And the VISA page or state "End chat confirmation dialog" should have no accessibility violations
    When I choose to keep chatting
    And the VISA page or state "Chat after cancelling end chat" should have no accessibility violations
    When I open the end chat dialog
    Then I should see end chat confirmation controls
    And the VISA page or state "End chat confirmation dialog before ending chat" should have no accessibility violations
    When I confirm ending the chat
    Then I should see the chat ended page
    And the VISA page or state "Chat ended page" should have no accessibility violations
#**************************************************************************
#
#**************************************************************************

  Scenario: Accessibility - Accessibility statement
    Given I open the VISA web messenger
    And I dismiss cookies by accepting
    When I open the accessibility statement from the footer
    Then I should see the VISA accessibility statement
    And the VISA page or state "Accessibility statement page" should have no accessibility violations
#**************************************************************************
#
#**************************************************************************

  Scenario: Accessibility - Cookies page and return to chat
    Given I open the VISA web messenger
    And I dismiss cookies by accepting
    When I open the cookies page from the footer
    Then I should see the cookies page
    And the VISA page or state "Cookies page" should have no accessibility violations
    When I navigate back in the browser
    Then I should see chat input
    And the VISA page or state "Chat page after returning from cookies" should have no accessibility violations
#**************************************************************************
#
#**************************************************************************

  Scenario: Accessibility - Offline and reconnected chat
    Given I open the VISA web messenger
    And I dismiss cookies by accepting
    When I click the quick reply button "Work"
    And I click the quick reply button "Outside the UK"
    And I click the quick reply button "About Skilled Worker Visa"
    And I click the quick reply button "Yes"
    Then I should see the assistant message containing "How can we help you today? Please enter your query"
    And chat controls should be enabled
    And the VISA page or state "Chat page before going offline" should have no accessibility violations
    When I set network offline
    Then I should see the offline banner
    And chat controls should be disabled
    And the VISA page or state "Chat page while offline" should have no accessibility violations
    When I reconnect network with retry
    Then I should see the online banner
    And chat controls should be enabled
    And the VISA page or state "Chat page after reconnecting" should have no accessibility violations
