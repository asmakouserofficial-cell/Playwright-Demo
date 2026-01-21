import { BasePage } from '../base/BasePage';
import { PlaywrightWrapper } from '../../utils/wrapper';

export class ContactListPage extends BasePage {
  emailField = "//input[@id='email']";
  passwordField = "//input[@id='password']";
  loginButton = "//button[@id='submit']";
  tableLocator = "//table[@id='myTable']";

  constructor(wrapper: PlaywrightWrapper) {
    super(wrapper);
  }

  async navigate(url: string) {
    await this.wrapper.navigateTo(url);
  }

  async fillEmail(email: string) {
    await this.wrapper.fill(this.emailField, email);
  }

  async fillPassword(password: string) {
    await this.wrapper.fill(this.passwordField, password);
  }

  async clickLogin() {
    await this.wrapper.click(this.loginButton);
  }

  /**
   * Convenience: perform the UI login flow (fill email, fill password, click login)
   */
  async login(email: string, password: string) {
    await this.fillEmail(email);
    await this.fillPassword(password);
    await this.clickLogin();
    // small wait to allow table to render if the app navigates/updates the page
    await this.wrapper.page.waitForTimeout(500);
  }

  // Extract contact rows from the UI table and return as array of objects
  async extractContacts(): Promise<Record<string, string>[]> {
    const logger = console; // small fallback logger - main tests use custom logger
    const tableLocator = this.wrapper.page.locator(this.tableLocator);

    try {
      await tableLocator.waitFor({ state: 'visible', timeout: 5000 });
    } catch (e) {
      logger.info('Table not found or not visible');
      return [];
    }

    let headers: string[] = [];
    const ths = tableLocator.locator('xpath=.//thead//th');
    if ((await ths.count()) > 0) {
      headers = await ths.allTextContents();
    } else {
      const firstRow = tableLocator.locator('xpath=.//tr').first();
      const firstRowCells = firstRow.locator('xpath=.//th | .//td');
      if ((await firstRowCells.count()) > 0) {
        headers = await firstRowCells.allTextContents();
      }
    }

    headers = headers.map(h => (h || '').trim()).filter(Boolean);

    const rowsLocator = tableLocator.locator('xpath=.//tr[contains(@class, "contactTableBodyRow")]');
    const rowCount = await rowsLocator.count();
    const contacts: Record<string, string>[] = [];

    for (let i = 0; i < rowCount; i++) {
      const row = rowsLocator.nth(i);
      const cells = await row.locator('xpath=.//td[not(@hidden)]').allTextContents();
      const normalizedCells = cells.map(c => (c || '').trim());

      if (headers.length && normalizedCells.length) {
        const obj: Record<string, string> = {};
        for (let j = 0; j < normalizedCells.length; j++) {
          const key = headers[j] || `col_${j}`;
          obj[key] = normalizedCells[j] || '';
        }
        contacts.push(obj);
      } else {
        const raw = (await row.innerText()).trim();
        contacts.push({ raw });
      }
    }

    return contacts;
  }
}
