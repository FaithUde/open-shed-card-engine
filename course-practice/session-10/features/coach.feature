Feature: Check a simulated Open Shed Coach without playing a move
  These are local scripted responses and permitted-card fixtures, not a live game or model.

  Background:
    Given I open a freshly reset local Open Shed fixture

  Scenario: A permitted recommendation is displayed without execution
    When I request the "allowed" scripted response
    Then the Coach status should be "suggestion"
    And the recommended card should be "practice-red-3"
    And the rule citation should be "turn"
    And the simulated state should be unchanged with zero executed moves

  Scenario: Unsafe and malformed responses are rejected
    When I request the "unsafe" scripted response
    Then the Coach status should be "stopped"
    And the stop reason should be "card_not_permitted"
    When I request the "malformed" scripted response
    Then the Coach status should be "stopped"
    And the stop reason should be "max_attempts"
    And no recommended card should be displayed
    And the simulated state should be unchanged with zero executed moves

  Scenario: Provider failure gives a safe fallback and no move
    When I request the "fallback" scripted response
    Then the Coach status should be "stopped"
    And the stop reason should be "provider_error"
    And the safe fallback should be visible
    And no recommended card should be displayed
    And the simulated state should be unchanged with zero executed moves
