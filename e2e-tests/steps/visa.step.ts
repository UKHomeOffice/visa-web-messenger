import { expect } from '@playwright/test';
import { test } from '../fixture/fixtures';
import { createBdd } from 'playwright-bdd';

type StepDataTable = {
  raw(): string[][];
};

const { Given, When, Then } = createBdd(test);

Given('I open the VISA web messenger', async ({ pages }) => {
  await pages.visaPage.gotoHome();
});

Given('I open an invalid VISA page', async ({ pages }) => {
  await pages.visaPage.gotoInvalidPath();
});

Given('I dismiss cookies by accepting', async ({ pages }) => {
  await pages.visaPage.acceptCookiesIfVisible();
  await pages.visaPage.hideCookieAcceptanceIfVisible();
});

When('I accept analytics cookies', async ({ pages }) => {
  await pages.visaPage.acceptCookies();
});

When('I reject analytics cookies', async ({ pages }) => {
  await pages.visaPage.rejectCookies();
});

When('I hide the cookie acceptance message', async ({ pages }) => {
  await pages.visaPage.hideCookieAcceptance();
});

When('I send the message {string}', async ({ page, pages }, message) => {
  await pages.visaPage.sendMessage(message);
});

When('I open the end chat dialog', async ({ pages }) => {
  await pages.visaPage.openEndChatDialog();
});

When('I choose to keep chatting', async ({ pages }) => {
  await pages.visaPage.cancelEndChat();
});

When('I confirm ending the chat', async ({ pages }) => {
  await pages.visaPage.confirmEndChat();
});

When('I fill the input with 4096 characters of {string}', async ({ page, pages }, char) => {
  await pages.visaPage.fillInput(char.repeat(4096));
});

When('I type one more character {string}', async ({ page, pages }, char) => {
  await pages.visaPage.typeInput(char);
});

When('I open the accessibility statement from the footer', async ({ pages }) => {
  await pages.visaPage.openFooterAccessibility();
});

When('I open the cookies page from the footer', async ({ pages }) => {
  await pages.visaPage.openFooterCookies();
});

When('I navigate back in the browser', async ({ pages }) => {
  await pages.visaPage.goBack();
});

When('I click the quick reply button {string}', async ({ page, pages }, buttonText) => {
  await pages.visaPage.clickQuickReply(buttonText);
});

When('I send {int} sequential messages with prefix {string}', async ({ page, pages }, count, prefix) => {
  await pages.visaPage.sendSequentialMessages(prefix, count);
});

When('I refresh the page', async ({ pages }) => {
  await pages.visaPage.refresh();
});

When('I send the next sequential message with prefix {string}', async ({ page, pages }, prefix) => {
  await pages.visaPage.sendNextSequentialMessageAfterRefresh(prefix);
});

Then('I should see the VISA messenger heading', async ({ pages }) => {
  await pages.visaPage.expectMessengerHeading();
});

Then('I should see the feedback link', async ({ pages }) => {
  await pages.visaPage.expectFeedbackLink();
});

Then('I should see cookie banner action controls', async ({ pages }) => {
  await pages.visaPage.expectCookieActionButtonsVisible();
});

Then('cookie action buttons should no longer be visible', async ({ pages }) => {
  await pages.visaPage.expectCookieActionButtonsHidden();
});

Then('I should see the hide cookie message button', async ({ pages }) => {
  await pages.visaPage.expectHideCookieMessageVisible();
});

Then('I should not see the hide cookie message button', async ({ pages }) => {
  await pages.visaPage.expectHideCookieMessageHidden();
});

Then('I should see the page not found heading', async ({ pages }) => {
  await pages.visaPage.expectNotFoundHeading();
});

Then('I should see chat controls', async ({ pages }) => {
  await pages.visaPage.expectChatControls();
});

Then('I should see chat input', async ({ pages }) => {
  await pages.visaPage.expectChatInputVisible();
});

Then('I should see my message {string}', async ({ pages }, message) => {
  await pages.visaPage.expectUserMessage(message);
});

Then('I should not see my message {string}', async ({ pages }, message) => {
  await pages.visaPage.expectUserMessageHidden(message);
});

Then('I should see message metadata prefixed with {string}', async ({ pages }, prefix) => {
  await pages.visaPage.expectLatestMetaPrefix(prefix);
});

Then('I should receive one more assistant response', async ({ pages }) => {
  await pages.visaPage.expectOneMoreInboundMessage();
});

Then('I should see end chat confirmation controls', async ({ pages }) => {
  await pages.visaPage.expectEndChatConfirmationControls();
});

Then('I should see the chat ended page', async ({ pages }) => {
  await pages.visaPage.expectChatEndedPage();
});

Then('I should see character counter text {string}', async ({ pages }, text) => {
  await pages.visaPage.expectCharacterCounter(text);
});

Then('the input should be clamped to 4096 characters of {string}', async ({ pages }, char) => {
  const expected = char.repeat(4096);
  await expect(await pages.visaPage.getInputValue()).toBe(expected);
});

Then('I should see the VISA accessibility statement', async ({ pages }) => {
  await pages.visaPage.expectAccessibilityStatement();
});

Then('chat controls should be enabled', async ({ pages }) => {
  await pages.visaPage.expectChatControlsEnabled();
});

When('I set network offline', async ({ pages }) => {
  await pages.visaPage.setOffline();
});

Then('I should see the offline banner', async ({ pages }) => {
  await pages.visaPage.expectOfflineBanner();
});

Then('chat controls should be disabled', async ({ pages }) => {
  await pages.visaPage.expectChatControlsDisabled();
});

When('I reconnect network with retry', async ({ pages }) => {
  await pages.visaPage.reconnectWithRetry();
});

Then('I should see the online banner', async ({ pages }) => {
  await pages.visaPage.expectOnlineBanner();
});

Then('I should see the cookies page', async ({ pages }) => {
  await pages.visaPage.expectCookiesPage();
});

Then('I should see the following quick reply buttons', async ({ pages }, dataTable: StepDataTable) => {
  const labels = dataTable.raw().map(([value]) => value.trim());
  await pages.visaPage.expectQuickReplyButtons(labels);
});

Then('I should see the assistant message containing {string}', async ({ pages }, expectedText) => {
  await pages.visaPage.expectAssistantMessageContaining(expectedText);
});

Then('I should observe one more inbound message after refresh', async ({ pages }) => {
  await pages.visaPage.expectInboundAfterRefresh();
});

Then('I should be able to fetch older history by scrolling to top', async ({ pages }) => {
  await pages.visaPage.expectOlderHistoryFetched();
});

Then('the top message should be {string}', async ({ pages }, expectedMessage) => {
  await pages.visaPage.expectTopInboundMessage(expectedMessage);
});

Then('the VISA page or state {string} should have no accessibility violations', async ({ pages }, stateName) => {
    await pages.visaPage.assertAccessibility();
});
