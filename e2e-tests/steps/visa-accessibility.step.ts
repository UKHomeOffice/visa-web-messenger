import { createBdd } from 'playwright-bdd';
import { test } from '../fixture/fixtures';

const { Then } = createBdd(test);

Then('the VISA page or state {string} should have no accessibility violations', async ({ pages }, pageOrState) => {
      await pages.basePage.assertAccessibility(pageOrState);
});
