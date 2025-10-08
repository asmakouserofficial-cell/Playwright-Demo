import { PlaywrightWrapper } from '../../utils/wrapper';

export class BasePage {
  protected wrapper: PlaywrightWrapper;

  constructor(wrapper: PlaywrightWrapper) {
    this.wrapper = wrapper;
  }

  async navigate(url: string) {
    return this.wrapper.navigateTo(url);
  }

  async click(selector: string) {
    return this.wrapper.click(selector);
  }

  async fill(selector: string, value: string) {
    return this.wrapper.fill(selector, value);
  }

  async getText(selector: string) {
    return this.wrapper.getText(selector);
  }

  async waitForVisible(selector: string, timeout?: number) {
    return this.wrapper.waitForVisible(selector, timeout);
  }
}
