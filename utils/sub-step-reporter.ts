

interface SubStep extends TestStep {
    isSubStep: boolean;
    parentStepIndex: number;
}
// Patch: Always include optional subSteps in TestStep
export interface TestStep {
    name: string;
    status: string;
    timestamp: string;
    action?: string;
    value?: string;
    screenshot?: string;
    screenshotData?: string;
    comment?: string;
    subSteps?: TestStep[];
    isSubStep?: boolean;
}


export class SubStepReporter {
    private subSteps: { [parentIndex: number]: TestStep[] } = {};
    private currentParentIndex: number = -1;

    public setParentStep(parentStepIndex: number): void {
        this.currentParentIndex = parentStepIndex;
    }

    public addSubStep(
        stepName: string,
        status: string,
        action?: string,
        value?: string,
        comment?: string,
        screenshotData?: string
    ): void {
        if (this.currentParentIndex === -1) {
            console.warn('No parent step set for sub-step:', stepName);
            return;
        }
        if (!this.subSteps[this.currentParentIndex]) {
            this.subSteps[this.currentParentIndex] = [];
        }
        // Normalize '-' to 'NA' for action, value, and comment
        const norm = (v?: string) => (typeof v === 'string' && v.trim() === '-') ? 'NA' : v;
        this.subSteps[this.currentParentIndex].push({
            name: `→ ${stepName}`,
            status: status || 'undefined',
            timestamp: new Date().toLocaleTimeString('en-US', { hour12: false }),
            action: norm(action),
            value: norm(value),
            comment: norm(comment || (status === 'FAILED' ? 'Sub-step execution failed' : '')),
            screenshotData,
            isSubStep: true
        });
    }

    public getSubStepsForParent(parentIndex: number): TestStep[] {
        return this.subSteps[parentIndex] || [];
    }

    public clearSubSteps(): void {
        this.subSteps = {};
        this.currentParentIndex = -1;
    }

    public injectSubSteps(steps: TestStep[]): TestStep[] {
        return steps.map((step, idx) => {
            const subSteps = this.getSubStepsForParent(idx);
            if (subSteps.length > 0) {
                return { ...step, subSteps };
            }
            return step;
        });
    }
}

// Create a singleton instance
export const subStepReporter = new SubStepReporter();