import { subStepReporter } from './sub-step-reporter';

export function SubStep(
    description: string,
    status: string = 'PASSED',
    action?: string,
    value?: string,
    comment?: string,
    screenshotData?: string
): void {
    subStepReporter.addSubStep(
        description,
        status,
        action,
        value,
        comment,
        screenshotData
    );
}

// Helper function to link parent step with its sub-steps
// setParentStep is deprecated and removed in new sub-step logic
// export function setParentStep(stepIndex: number): void {
//     subStepReporter.setParentStep(stepIndex);
// }

// Helper function to clear sub-steps (useful between scenarios)
export function clearSubSteps(): void {
    subStepReporter.clearSubSteps();
}