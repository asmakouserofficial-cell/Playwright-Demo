export interface TestStep {
    name: string;
    status: string;
    timestamp: string;
    action?: string;
    value?: string;
    screenshot?: string;
    screenshotData?: string;
    comment?: string;
}