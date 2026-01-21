import { SubStep } from './step-decorator';
import { PlaywrightWrapper } from './wrapper';

/**
 * Logs a sub-step with description, action, value, and automatically attaches a screenshot if a wrapper is provided.
 * @param description - Description of the sub-step
 * @param wrapper - PlaywrightWrapper instance (optional, for screenshot)
 * @param action - Action performed (optional)
 * @param value - Value used (optional)
 * @param status - Step status (default 'PASSED')
 * @param comment - Additional comment (optional)
 */
export async function logSubStep(
  description: string,
  wrapper?: PlaywrightWrapper,
  action?: string,
  value?: string,
  status: string = 'PASSED',
  comment?: string
) {
  // Normalize all '-' string arguments to 'NA'
  const norm = (v?: string) => (typeof v === 'string' && v.trim() === '-') ? 'NA' : v;
  const normDescription = norm(description);
  const normAction = norm(action);
  const normValue = norm(value);
  const normStatus = norm(status);
  const normComment = norm(comment);
  let screenshotData: string | undefined = undefined;
  if (wrapper) {
    try {
      screenshotData = await wrapper.takeScreenshotBase64();
    } catch (e) {
      // ignore screenshot errors
    }
  }
  SubStep(
    normDescription ?? '',
    normStatus ?? '',
    normAction ?? '',
    normValue ?? '',
    normComment ?? '',
    screenshotData
  );
}
