
import { Before, After, BeforeAll, AfterAll, Status, setDefaultTimeout, ITestCaseHookParameter } from '@cucumber/cucumber';
import { chromium, firefox, webkit } from '@playwright/test';
import fs from 'fs-extra';
import path from 'path';
import { STEP_TIMEOUT, browserOptions, screenshotOptions, videoOptions, traceOptions } from '../config/config';
import { createLogger } from '../utils/logger';
import { CustomWorld } from './custom-world';
import { HTMLReporter } from '../utils/html-reporter';
import { onScenarioStart, onStepAdded } from '../utils/reporter-integration';

 
const logger = createLogger('hooks');
/* export interface CustomWorld extends World {
  browser: Browser | null;
  context: BrowserContext | null;
  page: Page | null;
  testName: string;
  startTime: Date;
  parameters: {
    browser?: string;
  };
} */
 
// Set default timeout
setDefaultTimeout(STEP_TIMEOUT);

// Ensure sub-step grouping is reset for every scenario
Before(function () {
  onScenarioStart();
});
 
BeforeAll(async function () {
  logger.info('Setting up test environment');
  await fs.ensureDir('./reports/screenshots');
  await fs.ensureDir('./reports/videos');
  await fs.ensureDir('./reports/traces');
  await fs.ensureDir('./reports/allure-results');
  await fs.ensureDir('./reports/simple-reports');
  logger.info('Test environment setup complete');
});
 
// Cleanup after all tests
AfterAll(async function () {
  logger.info('Cleaning up test environment');
  logger.info('Test environment cleanup complete');
});
 
// Initialize browser before each scenario
Before(async function (this: CustomWorld, { pickle, gherkinDocument }: ITestCaseHookParameter) {
  this.startTime = new Date();
  this.testName = pickle.name.replace(/\s+/g, '-');
  onScenarioStart();
  // Get feature file name from URI and use it for both the reporter name and feature name
  const featureFilePath = gherkinDocument.uri || '';
  const featureFileName = path.basename(featureFilePath);
 
  // Initialize reporter with feature file name
  const bareFeatureName = featureFileName.replace(/\.feature$/i, '');
  this.htmlReporter = new HTMLReporter(`reports/${bareFeatureName}.html`);
 
  this.htmlReporter.setScenarioName(pickle.name);
  this.htmlReporter.setFeatureName(gherkinDocument.feature?.name || 'Test Feature', featureFileName);
  this.htmlReporter.setStartTime(this.startTime);
 
  // Store step parameters in the world object for use in step hooks
  this.stepParameters = new Map<string, string>();
  pickle.steps.forEach(step => {
    if (step.argument) {
      if ('content' in step.argument && typeof step.argument.content === 'string') {
        this.stepParameters.set(step.text, step.argument.content);
      }
    }
  });
 
  // Video path will be set in After hook when video is available
 
  logger.info(`Starting scenario: ${this.testName}`);
 
  // Get browser type from parameter or default to chromium
  const browserType = this.parameters.browser || "chrome";
  logger.info(`Using browser: ${browserType}`);
  switch (browserType) {
    case 'chrome':
      this.browser = await chromium.launch(browserOptions.chrome);
      break;
    case 'msedge':
      this.browser = await chromium.launch(browserOptions.msedge);
      break;
    case 'firefox':
      this.browser = await firefox.launch(browserOptions.firefox);
      break;
    case 'webkit':
      this.browser = await webkit.launch(browserOptions.webkit);
      break;
    default:
      throw new Error(`Unsupported browser type: ${browserType}`);
  }
 
  const browser: any = this.parameters.browser;
  const shouldSetViewportNull = ["chrome", "msedge", "chromium", "firefox"].includes(browser);
 
  const videoDir = path.resolve('reports/videos');
  const contextOptions: any = {
    recordVideo: videoOptions.enabled ? { dir: videoDir } : undefined,
    ...(shouldSetViewportNull ? { viewport: null } : {})
  };
 
  this.context = await this.browser.newContext(contextOptions);
 
  if (traceOptions.enabled) {
    await this.context.tracing.start({
      screenshots: true,
      snapshots: true,
    });
  }
 
  this.page = await this.context.newPage();
  
  // Initialize page objects on the world if available
  try {
    if (typeof (this as any).initPages === 'function') {
      (this as any).initPages(this.page);
    }
  } catch (error) {
    logger.warn('world.initPages failed or not present', error);
  }
});
 
// Cleanup after each scenario
import { BeforeStep, AfterStep } from '@cucumber/cucumber';
 
// Add step tracking hooks
BeforeStep(function (this: CustomWorld, { pickleStep }) {
  // We don't add steps in BeforeStep anymore since we want to capture action and value
});
 
AfterStep(async function (this: CustomWorld, { result, pickleStep }) {
  const status = result?.status === Status.PASSED ? 'PASSED' :
                 result?.status === Status.FAILED ? 'FAILED' : 'SKIPPED';

  // Extract action and value from the step text and arguments
  const stepParts = pickleStep.text.split(' ');
  let action = '', value = '';

  if (stepParts[0].toLowerCase() === 'user') {
    action = stepParts[1] || '';
    const paramMatch = pickleStep.text.match(/\<([^>]+)\>/);
    if (paramMatch && this.parameters && paramMatch[1] in this.parameters) {
      const paramValue = (this.parameters as Record<string, string>)[paramMatch[1]];
      if (typeof paramValue === 'string') {
        value = paramValue;
      }
    } else if (pickleStep.argument) {
      if ('content' in pickleStep.argument && typeof pickleStep.argument.content === 'string') {
        value = pickleStep.argument.content;
      }
    } else {
      const matches = pickleStep.text.match(/"([^"]+)"/);
      if (matches) {
        value = matches[1];
      }
    }
  }

  // Always try to capture screenshot for parent step (if possible)
  let screenshotData = '';
  if (this.page) {
    try {
      const buffer = await this.page.screenshot();
      screenshotData = buffer.toString('base64');
    } catch (error) {
      logger.error('Failed to capture screenshot:', error);
    }
  }

  let comment = '';
  if (status === 'FAILED') {
    if (result && result.exception) {
      if (typeof result.exception === 'string') {
        comment = result.exception;
      } else if (result.exception && result.exception.message) {
        comment = result.exception.message;
      } else {
        comment = 'Step execution failed. Check test logs for details.';
      }
    } else {
      comment = 'Step execution failed. Check test logs for details.';
    }
    // Add error as a sub-step for this parent step, with screenshot
    const { SubStep } = require('../utils/step-decorator');
    SubStep('FAILED: ' + (comment || 'Step execution failed'), 'FAILED', undefined, undefined, comment, screenshotData);
  }

  // Add the step and notify the sub-step reporter (parent always gets screenshot)
  this.htmlReporter.addStep(pickleStep.text, status, action, value, comment, screenshotData);
  onStepAdded(this.htmlReporter.getSteps().length - 1);
});

After(async function (this: CustomWorld, scenario) {
  this.htmlReporter.setEndTime(new Date());
  logger.info(`Finishing scenario: ${this.testName}`);

  // If scenario failed in After, patch last step to FAILED
  if (scenario.result?.status === Status.FAILED && this.htmlReporter.getSteps().length > 0) {
    const steps = this.htmlReporter.getSteps();
    const lastStep = steps[steps.length - 1];
    if (lastStep.status !== 'FAILED') {
      lastStep.status = 'FAILED';
      let errMsg = 'Scenario failed in After hook.';
      if (scenario.result?.exception) {
        if (typeof scenario.result.exception === 'string') errMsg = scenario.result.exception;
        else if (scenario.result.exception && scenario.result.exception.message) errMsg = scenario.result.exception.message;
      }
      lastStep.comment = errMsg;
    }
  }

  // Get the most recent video file
  const videoDir = 'reports/videos';
  try {
    const files = await fs.readdir(videoDir);
    const videoFiles = files.filter(file => file.endsWith('.webm'));
    if (videoFiles.length > 0) {
      const mostRecentVideo = videoFiles
        .map(file => ({ file, mtime: fs.statSync(`${videoDir}/${file}`).mtime }))
        .sort((a, b) => b.mtime.getTime() - a.mtime.getTime())[0].file;
      this.htmlReporter.setRecordingPath(`${videoDir}/${mostRecentVideo}`);
      logger.info(`Video path set to: ${videoDir}/${mostRecentVideo}`);
    }
  } catch (error) {
    logger.error('Error finding video file:', error);
  }
 
  await this.htmlReporter.saveReport();
 
  if (scenario.result?.status === Status.FAILED || screenshotOptions.takeOnFailure) {
    if (this.page) {
      const timeStamp = Date.now();
      const screenshotPath = `${screenshotOptions.path}${this.testName}${timeStamp}-failure.png`;
      await this.page.screenshot({ path: screenshotPath, fullPage: false });
      const screenshot = fs.readFileSync(screenshotPath);
      this.attach(screenshot, 'image/png');
 
      logger.info(`Screenshot saved to: ${screenshotPath}`);
    }
  }
 
 
  if (traceOptions.enabled && this.context) {
    const timeStamp = Date.now();
    const tracePath = `${traceOptions.path}${this.testName}${timeStamp}.zip`;
    await this.context.tracing.stop({ path: tracePath });
    // For Allure reporting, attach the trace to the scenario result
    // This uses built-in cucumber attachment mechanism which Allure reporter picks up
    const trace = fs.readFileSync(tracePath);
    this.attach(trace, 'application/zip');
    logger.info(`Trace saved to: ${tracePath}`);
  }
 
  if (this.browser) {
    await this.browser.close();
  }
 
  const endTime = new Date();
  const duration = endTime.getTime() - this.startTime.getTime();
  logger.info(`Scenario completed in ${duration}ms`);
});