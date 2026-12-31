import { test as base, createBdd } from 'playwright-bdd';
import { VisaMessengerPage } from '../pages/visa-messenger-page';

type VisaFixtures = {
  visaPage: VisaMessengerPage;
};

const test = base.extend<VisaFixtures>({
  visaPage: async ({ page, context }, use) => {
    await use(new VisaMessengerPage(page, context));
  }
});

export const { Given, When, Then } = createBdd(test);

export { test };
