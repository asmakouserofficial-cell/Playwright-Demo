import { World, IWorldOptions } from '@cucumber/cucumber';
import { Browser, BrowserContext, Page } from '@playwright/test';
import { HTMLReporter } from '../utils/html-reporter';
import { PlaywrightWrapper } from '../utils/wrapper';
import { FlightStatusPage } from '../pages/pom/FlightStatusPage';

export interface ICustomWorld extends World {
    browser: Browser | null;
    context: BrowserContext | null;
    page: Page | null;
    testName: string;
    startTime: Date;
    htmlReporter: HTMLReporter;
    parameters: {
        browser?: string;
    };
    stepParameters: Map<string, string>;

    // Page objects
    flightStatusPage?: FlightStatusPage;

    // helper to initialize page objects after Playwright page is created
    initPages?: (page: Page) => void;
}

export class CustomWorld {
    // World props
    parameters: { browser?: string } = {};
    browser: Browser | null = null;
    context: BrowserContext | null = null;
    page: Page | null = null;
    testName = '';
    startTime: Date = new Date();
    htmlReporter!: HTMLReporter;
    stepParameters: Map<string, string> = new Map();

    // Page objects
    flightStatusPage?: FlightStatusPage;

    // cucumber world fields (stubbed)
    attach: any = () => {};
    parametersAny: any = {};

    constructor(options?: IWorldOptions) {
        // keep cucumber World behavior
        Object.assign(this, options || {} as any);
    }

    initPages(page: Page) {
        this.page = page;
        const wrapper = new PlaywrightWrapper(page);
        this.flightStatusPage = new FlightStatusPage(wrapper);
    }
}

export type CustomWorldType = CustomWorld;