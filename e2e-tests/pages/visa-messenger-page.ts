import { expect } from '@playwright/test';
import type { BrowserContext, Locator, Page } from '@playwright/test';
import { basePage } from './base-page';

export class VisaMessengerPage extends basePage {
  readonly context: BrowserContext;
  readonly acceptCookiesButton: Locator;
  readonly rejectCookiesButton: Locator;
  readonly hideCookiesMessage: Locator;
  readonly viewCookiesLink: Locator;
  readonly messageInput: Locator;
  readonly sendButton: Locator;
  readonly endChatButton: Locator;
  readonly inboundMessageWrapper: Locator;
  readonly outboundMessageWrapper: Locator;
  readonly messageMetadata: Locator;
  readonly bannerMessage: Locator;
  readonly endChatModal: Locator;
  readonly closeEndChatButton: Locator;
  readonly confirmEndChatButton: Locator;
  readonly characterCounter: Locator;
  readonly notFoundHeading: Locator;
  readonly footerAccessibilityLink: Locator;
  readonly footerCookiesLink: Locator;
  readonly messengerHeading: Locator;
  readonly feedbackLink: Locator;
  readonly endChatModalHeading: Locator;
  readonly confirmEndChatDialogButton: Locator;
  readonly cancelEndChatDialogButton: Locator;
  readonly chatEndedHeading: Locator;
  readonly accessibilityStatementHeading: Locator;
  readonly cookiesHeading: Locator;
  readonly chatMessages: Locator;
  readonly offlineBannerText = 'You are currently offline. Messages cannot be sent until reconnected to the internet.';
  readonly onlineBannerText = 'You are now online. Messages can now be sent.';
  private lastOutboundCount = 0;
  private lastInboundCountAfterRefresh = 0;
  private sequentialMessageIndex = 0;
  private sequentialPrefix = '';

  constructor(page: Page, context: BrowserContext) {
    super(page);
    this.context = context;
    this.acceptCookiesButton = page.locator('#cookies-accept');
    this.rejectCookiesButton = page.locator('#cookies-reject');
    this.hideCookiesMessage = page.locator('#hide-accept-message');
    this.viewCookiesLink = page.locator('a:has-text("View cookies")');
    this.messageInput = page.locator('[data-testid="message-input"]');
    this.sendButton = page.locator('[data-testid="send-message-button"]');
    this.endChatButton = page.locator('[data-testid="end-chat-button"]');
    this.inboundMessageWrapper = page.locator('[data-testid="inbound-message-wrapper"]');
    this.outboundMessageWrapper = page.locator('[data-testid="outbound-message-wrapper"]');
    this.messageMetadata = page.locator('[data-testid="message-metadata"]');
    this.bannerMessage = page.locator('[data-testid="banner-message"]');
    this.endChatModal = page.locator('[data-testid="end-chat-modal"]');
    this.closeEndChatButton = page.locator('[data-testid="close-end-chat-modal-button"]');
    this.confirmEndChatButton = page.locator('[data-testid="confirm-end-chat-button"]');
    this.characterCounter = page.locator('[data-testid="character-counter"]');
    this.notFoundHeading = page.getByRole('heading', { name: 'Page not found' });
    this.footerAccessibilityLink = page.getByTestId('footer-accessibilty-statement-link');
    this.footerCookiesLink = page.getByTestId('footer-cookies-link');
    this.messengerHeading = page.getByRole('heading', { name: 'Home Office UK Visas and Immigration Chat' });
    this.feedbackLink = page.getByRole('link', { name: 'give your feedback (opens in new tab)' });
    this.endChatModalHeading = page.getByTestId('end-chat-modal-heading');
    this.confirmEndChatDialogButton = page.getByRole('button', { name: 'Yes, end chat' });
    this.cancelEndChatDialogButton = page.getByRole('button', { name: 'No, keep chatting' });
    this.chatEndedHeading = page.getByRole('heading', { name: 'Your chat has ended' });
    this.accessibilityStatementHeading = page.getByRole('heading', { name: 'Accessibility statement for Visa' });
    this.cookiesHeading = page.getByRole('heading', { name: 'Cookies', exact: true });
    this.chatMessages = page.locator('.chat-messages');
  }

  async gotoHome() {
    await this.page.goto('/');
  }

  async gotoInvalidPath() {
    await this.page.goto('/invalid-path-for-visa');
  }

  async acceptCookies() {
    await this.click(this.acceptCookiesButton);
  }

  async rejectCookies() {
    await this.click(this.rejectCookiesButton);
  }

  async hideCookieAcceptance() {
    await this.click(this.hideCookiesMessage);
  }

  async acceptCookiesIfVisible() {
    if (await this.acceptCookiesButton.count()) {
      await this.acceptCookies();
    }
  }

  async hideCookieAcceptanceIfVisible() {
    if (await this.hideCookiesMessage.count()) {
      await this.hideCookieAcceptance();
    }
  }

  async sendMessage(message: string) {
    this.lastOutboundCount = await this.outboundMessageWrapper.count();
    const messageInput = this.messageInput;
    const sendButton = this.sendButton;

    for (let attempt = 1; attempt <= 4; attempt += 1) {
      await this.waitForChatReadyOrJourney();

      if (!(await this.isComposerReady())) {
        continue;
      }

      try {
        await this.type(messageInput, message, { timeout: 3_000 });
      } catch {
        continue;
      }

      // Journey quick replies can re-disable composer right after fill; recover and retry.
      if (!(await sendButton.isEnabled().catch(() => false))) {
        continue;
      }

      if (await sendButton.isEnabled().catch(() => false)) {
        try {
          await this.click(sendButton, { timeout: 3_000 });
          return;
        } catch {
          // Send can be disabled again during UI transitions; retry the flow.
        }
      }
    }

    await this.waitForChatReadyOrJourney();
    await this.type(messageInput, message, { timeout: 3_000 });
    await expect(sendButton).toBeEnabled({ timeout: 10_000 });
    await this.click(sendButton, { timeout: 3_000 });
  }

  async openEndChatDialog() {
    await this.click(this.endChatButton);
  }

  async cancelEndChat() {
    await this.click(this.closeEndChatButton);
  }

  async confirmEndChat() {
    await this.click(this.confirmEndChatButton);
  }

  async fillInput(value: string) {
    await this.type(this.messageInput, value);
  }

  async typeInput(value: string) {
    await this.messageInput.type(value);
  }

  async getInputValue() {
    return this.messageInput.inputValue();
  }

  async openFooterAccessibility() {
    await this.click(this.footerAccessibilityLink);
  }

  async openFooterCookies() {
    await this.click(this.footerCookiesLink);
  }

  async goBack() {
    await this.page.goBack();
  }

  async clickQuickReply(buttonText: string) {
    await this.click(this.page.getByRole('button', { name: buttonText, exact: true }).first());
  }

  async waitForChatReadyOrJourney() {
    const messageInput = this.messageInput;
    const sendButton = this.sendButton;
    for (let attempt = 1; attempt <= 10; attempt += 1) {
      if (await this.isComposerReady()) {
        return;
      }

      await this.tryJourneyRecoveryClick('Something Else');
      await this.tryJourneyRecoveryClick('Travel To The UK');

      if (await this.isComposerReady()) {
        return;
      }

      await this.page.waitForTimeout(300);
    }

    await expect.poll(async () => {
      return this.isComposerReady();
    }, {
      timeout: 30_000,
      intervals: [300, 600, 1000]
    }).toBe(true);

    await expect(messageInput).toBeEnabled({ timeout: 10_000 });
    await expect(sendButton).toBeEnabled({ timeout: 10_000 });
  }

  async isComposerReady() {
    const inputEnabled = await this.messageInput.isEnabled().catch(() => false);
    const sendEnabled = await this.sendButton.isEnabled().catch(() => false);
    return inputEnabled && sendEnabled;
  }

  async tryJourneyRecoveryClick(label: string): Promise<boolean> {
    const quickReply = this.page.getByRole('button', { name: label, exact: true }).first();
    if (!(await quickReply.isVisible().catch(() => false))) {
      return false;
    }

    try {
      await this.click(quickReply, { timeout: 2_000 });
      return true;
    } catch {
      return false;
    }
  }

  async refresh() {
    await this.page.reload();
    await this.expectChatInputVisible();
    await this.waitForChatReadyOrJourney();

    if (this.sequentialPrefix && this.sequentialMessageIndex > 0) {
      await expect.poll(async () => {
        return this.inboundMessageWrapper.filter({
          hasText: `${this.sequentialPrefix} ${this.sequentialMessageIndex}`
        }).count();
      }, {
        timeout: 60_000,
        intervals: [500, 1000, 2000]
      }).toBeGreaterThan(0);
    }

    this.lastInboundCountAfterRefresh = await this.inboundMessageWrapper.count();
  }

  async sendSequentialMessages(prefix: string, count: number) {
    this.sequentialPrefix = prefix;
    for (let index = 1; index <= count; index += 1) {
      const message = `${prefix} ${index}`;

      await this.sendMessage(message);
      await expect.poll(async () => {
        return this.inboundMessageWrapper.filter({
          hasText: message
        }).count();
      }, {
        timeout: 45_000,
        intervals: [500, 1000, 2000]
      }).toBeGreaterThan(0);

      this.sequentialMessageIndex = index;
    }

    await this.expectUserMessage(`${prefix} ${count}`);
  }

  async sendNextSequentialMessageAfterRefresh(prefix: string) {
    if (!this.sequentialPrefix) {
      this.sequentialPrefix = prefix;
    }

    const nextIndex = this.sequentialMessageIndex + 1;
    const nextMessage = `${this.sequentialPrefix} ${nextIndex}`;

    await this.sendMessage(nextMessage);
    await expect.poll(async () => {
      return this.inboundMessageWrapper.filter({
        hasText: nextMessage
      }).count();
    }, {
      timeout: 45_000,
      intervals: [500, 1000, 2000]
    }).toBeGreaterThan(0);

    this.sequentialMessageIndex = nextIndex;
  }

  async expectMessengerHeading() {
    await expect(this.messengerHeading).toBeVisible();
  }

  async expectFeedbackLink() {
    await expect(this.feedbackLink).toBeVisible();
    await expect(this.feedbackLink).toHaveAttribute('href', 'https://ukhomeoffice.qualtrics.com/jfe/form/SV_ehDrH6eJrtGBFMW');
    await expect(this.feedbackLink).toHaveAttribute('target', '_blank');
  }

  async expectCookieActionButtonsVisible() {
    await expect(this.acceptCookiesButton).toBeVisible();
    await expect(this.rejectCookiesButton).toBeVisible();
    await expect(this.viewCookiesLink).toBeVisible();
  }

  async expectCookieActionButtonsHidden() {
    await expect(this.acceptCookiesButton).toHaveCount(0);
    await expect(this.rejectCookiesButton).toHaveCount(0);
  }

  async expectHideCookieMessageVisible() {
    await expect(this.hideCookiesMessage).toBeVisible();
  }

  async expectHideCookieMessageHidden() {
    await expect(this.hideCookiesMessage).toHaveCount(0);
  }

  async expectNotFoundHeading() {
    await expect(this.notFoundHeading).toBeVisible();
  }

  async expectChatControls() {
    await this.expectChatInputVisible();
    await expect(this.sendButton).toBeVisible();
    await expect(this.endChatButton).toBeVisible();
  }

  async expectChatControlsEnabled() {
    await expect(this.messageInput).toBeEnabled();
    await expect(this.sendButton).toBeEnabled();
    await expect(this.endChatButton).toBeEnabled();
  }

  async expectChatControlsDisabled() {
    await expect(this.messageInput).toBeDisabled();
    await expect(this.sendButton).toBeDisabled();
    await expect(this.endChatButton).toBeDisabled();
  }

  async expectChatInputVisible() {
    await expect(this.messageInput).toBeVisible();
  }

  async expectUserMessage(message: string) {
    await expect(this.inboundMessageWrapper.filter({ hasText: message }).first()).toBeVisible();
  }

  async expectUserMessageHidden(message: string) {
    await expect(this.inboundMessageWrapper.filter({ hasText: message })).toHaveCount(0);
  }

  async expectLatestMetaPrefix(prefix: string) {
    const metadata = this.messageMetadata.filter({ hasText: prefix });
    await expect(metadata.first()).toBeVisible();
    await expect(metadata.first()).toContainText(/\d{2}:\d{2}/);
  }

  async expectOneMoreInboundMessage() {
    await expect.poll(async () => {
      return this.outboundMessageWrapper.count();
    }, {
      timeout: 30_000,
      intervals: [500, 1000, 2000]
    }).toBeGreaterThan(this.lastOutboundCount);
  }

  async expectEndChatConfirmationControls() {
    await expect(this.endChatModal).toBeVisible();
    await expect(this.endChatModalHeading).toContainText('Do you want to end the chat?');
    await expect(this.confirmEndChatDialogButton).toBeVisible();
    await expect(this.cancelEndChatDialogButton).toBeVisible();
  }

  async expectChatEndedPage() {
    await expect(this.chatEndedHeading).toBeVisible();
  }

  async expectCharacterCounter(text: string) {
    await expect(this.characterCounter).toContainText(text);
  }

  async expectAccessibilityStatement() {
    await expect(this.page).toHaveURL(/\/accessibility$/);
    await expect(this.accessibilityStatementHeading).toBeVisible();
  }

  async setOffline() {
    await this.context.setOffline(true);
  }

  async expectOfflineBanner() {
    await expect(this.bannerMessage.filter({ hasText: this.offlineBannerText }).first()).toBeVisible();
  }

  async reconnectWithRetry() {
    let reconnected = false;

    for (let attempt = 1; attempt <= 3; attempt += 1) {
      await this.context.setOffline(false);

      try {
        await expect.poll(async () => {
          return this.bannerMessage.filter({ hasText: this.onlineBannerText }).first().isVisible();
        }, {
          timeout: 10_000
        }).toBe(true);

        reconnected = true;
        break;
      } catch {
        await this.context.setOffline(true);
        await this.expectOfflineBanner();
      }
    }

    expect(reconnected).toBe(true);
  }

  async expectOnlineBanner() {
    await expect(this.bannerMessage.filter({ hasText: this.onlineBannerText }).first()).toBeVisible();
  }

  async expectCookiesPage() {
    await expect(this.page).toHaveURL(/\/cookies$/);
    await expect(this.cookiesHeading).toBeVisible();
  }

  async expectQuickReplyButtons(labels: string[]) {
    for (const label of labels) {
      await expect(this.page.getByRole('button', { name: label, exact: true }).first()).toBeVisible();
    }
  }

  async expectAssistantMessageContaining(text: string) {
    await expect(this.outboundMessageWrapper.filter({ hasText: text }).first()).toBeVisible();
  }

  async expectInboundAfterRefresh() {
    await expect.poll(async () => {
      return this.inboundMessageWrapper.count();
    }, {
      timeout: 20_000,
      intervals: [500, 1000, 2000]
    }).toBeGreaterThan(this.lastInboundCountAfterRefresh);

    await this.expectUserMessage(`${this.sequentialPrefix} ${this.sequentialMessageIndex}`);
  }

  async expectOlderHistoryFetched() {
    const firstMessage = this.inboundMessageWrapper.filter({
      has: this.page.getByText(`${this.sequentialPrefix} 1`, { exact: true })
    });

    await expect.poll(async () => {
      if (await firstMessage.count() > 0) {
        return 1;
      }

      await this.chatMessages.evaluate((el: HTMLElement) => {
        el.scrollTop = 24;
        el.dispatchEvent(new Event('scroll', { bubbles: true }));
        el.scrollTop = 0;
        el.dispatchEvent(new Event('scroll', { bubbles: true }));
      });

      return await firstMessage.count();
    }, {
      timeout: 30_000,
      intervals: [500]
    }).toBeGreaterThan(0);

    await firstMessage.evaluate((message) => {
      const container = message.closest<HTMLElement>('.chat-messages');
      if (!container) {
        throw new Error('Chat message is not inside the chat messages container.');
      }
      const offset = message.getBoundingClientRect().top - container.getBoundingClientRect().top;
      container.scrollTop += offset;
      container.dispatchEvent(new Event('scroll', { bubbles: true }));
    });
  }

  async expectTopInboundMessage(expectedMessage: string) {
    const expected = this.inboundMessageWrapper.filter({
      has: this.page.getByText(expectedMessage, { exact: true })
    });

    await expect(expected).toBeVisible();
    await expect.poll(async () => expected.evaluate((message) => {
      const container = message.closest<HTMLElement>('.chat-messages');
      if (!container) {
        throw new Error('Chat message is not inside the chat messages container.');
      }
      return Math.abs(message.getBoundingClientRect().top - container.getBoundingClientRect().top);
    })).toBeLessThanOrEqual(2);
  }
}
