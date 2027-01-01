import { test as base } from 'playwright-bdd';
import { VisaMessengerPage } from '../pages/visa-messenger-page';
import { basePage } from '../pages/base-page';

type Pages = {
  basePage: basePage;
  visaPage: VisaMessengerPage;
};

export const test = base.extend<{ pages: Pages}>({
  pages: async ({ page, context }, use) => {
    await use({
      basePage: new basePage(page),
      visaPage: new VisaMessengerPage(page, context)
    });
  },
});

export const expect = test.expect;
