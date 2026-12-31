import { test as base } from 'playwright-bdd';
import { VisaMessengerPage } from '../pages/visa-messenger-page';

type Pages = {
  visaPage: VisaMessengerPage;
};

export const test = base.extend<{ pages: Pages; visaPage: VisaMessengerPage }>({
  pages: async ({ page, context }, use) => {
    await use({
      visaPage: new VisaMessengerPage(page, context)
    });
  },
  visaPage: async ({ pages }, use) => {
    await use(pages.visaPage);
  },
});

export const expect = test.expect;
