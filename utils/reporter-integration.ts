import { subStepReporter } from './sub-step-reporter';

export function enhanceStepsWithSubSteps(steps: any[]): any[] {
    // Get enhanced steps array with sub-steps injected
    return subStepReporter.injectSubSteps(steps);
}

// Wrapper for HTMLReporter's addStep method
// onStepAdded is now a no-op (sub-step grouping is automatic)
export function onStepAdded(stepIndex: number): void {
    // Explicitly set the parent step for sub-step grouping
    const { subStepReporter } = require('./sub-step-reporter');
    subStepReporter.setParentStep(stepIndex - 1); // stepIndex is 1-based, array is 0-based
}

// Wrapper for scenario start/end
export function onScenarioStart(): void {
    subStepReporter.clearSubSteps();
}