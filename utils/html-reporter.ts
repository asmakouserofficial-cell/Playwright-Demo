
import * as fs from 'fs';
import * as path from 'path';
 
interface TestStep {
    name: string;
    status: string;
    timestamp: string;
    action?: string;
    value?: string;
    screenshot?: string;
    screenshotData?: string;
    comment?: string;
    subSteps?: TestStep[];
}
 
interface VideoFile {
    name: string;
    time: number;
}
 
export class HTMLReporter {
    private steps: TestStep[] = [];
    private reportPath: string = 'reports/simple-report.html';
    private scenarioName: string = '';
    private featureName: string = '';
    private featureFileName: string = '';
    private startTime: Date = new Date();
    private endTime: Date = new Date();
    private recordingPath: string = '';
 
    constructor(reportPath: string = 'reports/simple-report.html') {
        this.reportPath = reportPath;
        // Try to find video right away
        this.setRecordingPath('');
    }
 
    public setScenarioName(name: string): void {
        this.scenarioName = name;
    }
 
    public setFeatureName(name: string, fileName?: string): void {
        this.featureName = name;
        if (fileName) {
            // Extract just the base filename without extension
            const baseName = path.basename(fileName, '.feature');
            this.featureFileName = baseName;
        }
    }
 
    public setStartTime(time: Date): void {
        this.startTime = time;
    }

    public setEndTime(time: Date): void {
        this.endTime = time;
    }
 
    private findLatestVideo(): string {
        try {
            const videosDir = path.resolve(process.cwd(), 'reports', 'videos');
           
            if (!fs.existsSync(videosDir)) {
                return '';
            }
 
            const files = fs.readdirSync(videosDir)
                .filter((file: string) => file.endsWith('.webm'))
                .map((file: string) => ({
                    name: file,
                    fullPath: path.join(videosDir, file),
                    time: fs.statSync(path.join(videosDir, file)).mtime.getTime()
                }))
                .sort((a: VideoFile, b: VideoFile) => b.time - a.time);
 
            if (files.length > 0) {
                // Just return the filename - no directories
                // The HTML template will handle the path correctly
                return files[0].name;
            }
            return '';
        } catch (error) {
            console.error('Error finding latest video:', error);
            return '';
        }
    }
 
    public setRecordingPath(_path: string): void {
        try {
            const latestVideo = this.findLatestVideo();
            if (latestVideo) {
                this.recordingPath = latestVideo;
                console.log('Found video recording:', this.recordingPath);
            }
        } catch (error) {
            console.error('Error setting video path:', error);
        }
    }
 
    public getSteps(): TestStep[] {
        return this.steps;
    }

    public addStep(
        stepName: string,
        status: string,
        action?: string,
        value?: string,
        comment?: string,
        screenshotData?: string
    ): void {
        if (status === 'PASSED' || status === 'FAILED') {
            const stepObj: TestStep = {
                name: stepName,
                status: status,
                timestamp: new Date().toLocaleTimeString('en-US', { hour12: false }),
                action: action,
                value: value,
                comment: comment || (status === 'FAILED' ? 'Step execution failed' : ''),
                screenshotData: screenshotData
            };
            this.steps.push(stepObj);
            // Removed setStepsRef call (not needed)
        }
    }
 
    private getOverallStatus(): string {
        return this.steps.some(step => step.status === 'FAILED') ? 'FAILED' : 'PASSED';
    }

    private getProcessedSteps(): TestStep[] {
        // Get the sub-step reporter to process steps
        const { enhanceStepsWithSubSteps } = require('./reporter-integration');
        return enhanceStepsWithSubSteps(this.steps);
    }

    public generateReport(): string {
        const overallStatus = this.getOverallStatus();
        const executionDate = this.startTime.toISOString().split('T')[0];
        const executionStartTime = this.startTime.toLocaleTimeString('en-US', { hour12: false });
        const duration = Math.ceil((this.endTime.getTime() - this.startTime.getTime()) / 1000);
 
        return `<!DOCTYPE html>
<html>
<head>
    <title>Test Execution Report</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 0; padding: 20px; background-color: #f5f5f5; }
        .header {
            background-color: #1a365d;
            color: white;
            padding: 20px;
            margin: -20px -20px 20px -20px;
        }
        .toggle-substeps {
            cursor: pointer;
            margin-right: 5px;
            display: inline-block;
            width: 20px;
            text-align: center;
        }
        .toggle-icon {
            display: inline-block;
            transition: transform 0.2s;
            font-size: 12px;
        }
        .toggle-icon.expanded {
            transform: rotate(90deg);
        }
        .sub-step {
            background-color: #f8f9fa;
        }
        .sub-step-indent {
            display: inline-block;
            width: 20px;
        }
        .has-sub-steps {
            font-weight: normal;
        }
        .toggle-substeps {
            font-weight: bold;
        }
        .header h1 {
            margin: 0 0 20px 0;
            font-size: 24px;
            font-weight: normal;
            text-align: center;
        }
        .info-section {
            display: flex;
            flex-direction: column;
            gap: 15px;
        }
        .execution-info {
            display: flex;
            gap: 10px;
            justify-content: center;
        }
        .test-details {
            display: flex;
            flex-direction: column;
            gap: 10px;
            padding: 15px;
            background-color: rgba(255, 255, 255, 0.1);
            border-radius: 4px;
        }
        .detail-item {
            display: flex;
            align-items: center;
            gap: 10px;
        }
        .detail-label {
            font-weight: 500;
            min-width: 100px;
        }
        .execution-badge {
            padding: 5px 10px;
            border-radius: 3px;
            font-size: 12px;
        }
        .date-badge {
            background-color: #4CAF50;
            color: white;
        }
        .time-badge {
            background-color: #f44336;
            color: white;
        }
        .feature-info {
            display: flex;
            align-items: center;
            gap: 15px;
            margin-bottom: 20px;
            padding: 10px;
            background-color: #f8f9fa;
            border-radius: 4px;
        }
        .info-item {
            font-size: 16px;
            color: #333;
            font-weight: 500;
        }
        .status-badge {
            display: inline-block;
            padding: 4px 8px;
            border-radius: 3px;
            font-size: 12px;
            font-weight: 600;
        }
        .passed { background-color: #4CAF50; color: white; }
        .failed { background-color: #f44336; color: white; }
        .step-table {
            width: 100%;
            border-collapse: collapse;
            background: white;
            box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        }
        .step-table th, .step-table td {
            padding: 12px;
            text-align: left;
            border: 1px solid #ddd;
        }
        .step-table th {
            background-color: #f8f9fa;
            font-weight: 600;
        }
        .comments-cell {
            max-width: 300px;
            color: #666;
        }
        .value-cell {
            max-width: 250px;
            white-space: pre-wrap;
            word-break: break-word;
        }
        .failed-comment {
            color: #d32f2f;
        }
        .sub-step {
            padding-left: 30px;
            background-color: #f8f9fa;
        }
        .view-image-link {
            color: #007bff;
            text-decoration: none;
            cursor: pointer;
        }
        .view-image-link:hover {
            text-decoration: underline;
        }
        #screenshot-modal {
            display: none;
            position: fixed;
            z-index: 1000;
            left: 0;
            top: 0;
            width: 100%;
            height: 100%;
            background-color: rgba(0,0,0,0.9);
        }
        .modal-content {
            margin: auto;
            display: block;
            max-width: 90%;
            max-height: 90%;
            position: relative;
            top: 50%;
            transform: translateY(-50%);
        }
        .modal-close {
            position: absolute;
            right: 20px;
            top: 10px;
            color: #f1f1f1;
            font-size: 40px;
            font-weight: bold;
            cursor: pointer;
        }
        .executed-info {
            margin-top: 20px;
            text-align: center;
            color: #666;
            font-size: 14px;
        }
        .execution-summary {
            margin-bottom: 15px;
        }
        .summary-item {
            font-weight: 500;
            color: #333;
        }
        .separator {
            margin: 0 10px;
            color: #999;
        }
        .recording-section {
            margin-top: 15px;
            text-align: center;
        }
        .recording-link {
            display: inline-flex;
            align-items: center;
            padding: 8px 16px;
            background-color: #007bff;
            color: white;
            text-decoration: none;
            border-radius: 4px;
            font-weight: 500;
            gap: 8px;
        }
        .recording-link:hover {
            background-color: #0056b3;
        }
        .video-icon {
            width: 16px;
            height: 16px;
            fill: currentColor;

        }
    </style>
</head>
<body>
    <div class="header">
        <h1>Test Execution Report</h1>
        <div class="info-section">
            <div class="execution-info">
                <span class="execution-badge date-badge">Execution date: ${executionDate}</span>
                <span class="execution-badge time-badge">Execution start time: ${executionStartTime}</span>
            </div>
            <div class="test-details">
                <div class="detail-item">
                    <span class="detail-label">Status: </span>
                    <span class="status-badge ${overallStatus.toLowerCase()}">${overallStatus}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">Feature file: </span>
                    <span>${this.featureName}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">Scenario: </span>
                    <span>${this.scenarioName}</span>
                </div>
            </div>
        </div>
    </div>
 
    <table class="step-table">
        <thead>
            <tr>
                <th>Step</th>
                <th>Description</th>
                <th>Action</th>
                <th>Value</th>
                <th>Status</th>
                <th>Screenshot</th>
                <th>Comments</th>
                <th>Time</th>
            </tr>
        </thead>
        <tbody>
            ${this.getProcessedSteps().map((step, index) => {
                const norm = (v?: string) => !v || v === '-' ? 'NA' : v;
                const commentClass = step.status === 'FAILED' ? 'failed-comment' : '';
                const subSteps = step.subSteps || [];
                const hasSubSteps = subSteps.length > 0;
                const stepId = `step-${index}`;
                const mainRow = `
            <tr class="${hasSubSteps ? 'has-sub-steps' : ''}">
                <td>
                    ${hasSubSteps 
                        ? `<span class="toggle-substeps" onclick="toggleSubSteps(&quot;${stepId}&quot;)">
                             <span class="toggle-icon">▶</span>
                           </span>`
                        : ''}
                    ${index + 1}
                </td>
                <td>${norm(step.name)}</td>
                <td>${norm(step.action)}</td>
                <td class="value-cell">${step.value ? norm(step.value.toString().replace(/\n/g, '<br>')) : 'NA'}</td>
                <td><span class="status-badge ${step.status.toLowerCase()}">${step.status}</span></td>
                <td>
                    ${step.screenshotData
                        ? `<a class="view-image-link" onclick="showScreenshot('data:image/png;base64,${step.screenshotData}')" href="javascript:void(0);">View Screenshot</a>`
                        : 'N/A'}
                </td>
                <td class="comments-cell ${commentClass}">${norm(step.comment)}</td>
                <td>${step.timestamp}</td>
            </tr>`;
                
                const subStepsRows = hasSubSteps ? subSteps.map((subStep, subIndex) => `
            <tr class="sub-step" data-parent="${stepId}" style="display: none;">
                <td><span class="sub-step-indent"></span>${index + 1}.${subIndex + 1}</td>
                <td>${norm(subStep.name)}</td>
                <td>${norm(subStep.action)}</td>
                <td class="value-cell">${subStep.value ? norm(subStep.value.toString().replace(/\n/g, '<br>')) : 'NA'}</td>
                <td><span class="status-badge ${subStep.status.toLowerCase()}">${subStep.status}</span></td>
                <td>
                    ${subStep.screenshotData
                        ? `<a class="view-image-link" onclick="showScreenshot('data:image/png;base64,${subStep.screenshotData}')" href="javascript:void(0);">View Screenshot</a>`
                        : 'N/A'}
                </td>
                <td class="comments-cell">${norm(subStep.comment)}</td>
                <td>${subStep.timestamp}</td>
            </tr>`).join('') : '';
                
                return mainRow + subStepsRows;
            }).join('')}
        </tbody>
    </table>
 
    <div class="executed-info">
        <div class="execution-summary">
            <span class="summary-item">Executed steps: ${this.steps.length}</span>
            <span class="separator">|</span>
            <span class="summary-item">Test duration: ${duration}s</span>
        </div>
        ${this.recordingPath ? `
        <div class="recording-section">
            <video width="320" height="240" controls>
                <source src="videos/${this.recordingPath}" type="video/webm">
                Your browser does not support the video tag.
            </video>
            <br/>
            <a href="videos/${this.recordingPath}" class="recording-link" target="_blank" title="Open test recording video">
                <svg class="video-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16">
                    <path fill="currentColor" d="M0 5a2 2 0 0 1 2-2h7.5a2 2 0 0 1 1.983 1.738l3.11-1.382A1 1 0 0 1 16 4.269v7.462a1 1 0 0 1-1.406.913l-3.111-1.382A2 2 0 0 1 9.5 13H2a2 2 0 0 1-2-2V5z"/>
                </svg>
                Download Test Recording
            </a>
        </div>
        ` : ''}
    </div>
 
    <div id="screenshot-modal">
        <span class="modal-close" onclick="closeModal()">&times;</span>
        <img class="modal-content" id="modal-img">
    </div>
 
    <script>
        function showScreenshot(src) {
            const modal = document.getElementById('screenshot-modal');
            const modalImg = document.getElementById('modal-img');
            modal.style.display = "block";
            modalImg.src = src;
        }
 
        function closeModal() {
            document.getElementById('screenshot-modal').style.display = "none";
        }
 
        document.getElementById('screenshot-modal').onclick = function(e) {
            if (e.target === this) {
                closeModal();
            }
        }

        function toggleSubSteps(stepId) {
            const subSteps = document.querySelectorAll('tr[data-parent="' + stepId + '"]');
            const toggleBtn = document.querySelector('.toggle-substeps[onclick="toggleSubSteps(&quot;' + stepId + '&quot;)"]');
            const toggleIcon = toggleBtn ? toggleBtn.querySelector('.toggle-icon') : null;
            
            let isExpanded = subSteps[0] && subSteps[0].style.display !== 'none';
            
            subSteps.forEach(function(subStep) {
                subStep.style.display = isExpanded ? 'none' : 'table-row';
            });
            
            if (toggleIcon) {
                toggleIcon.style.transform = isExpanded ? 'rotate(0deg)' : 'rotate(90deg)';
            }
        }
    </script>
</body>
</html>`;
    }
 
    public async saveReport(): Promise<void> {
        try {
            // Use feature file name for the report name if available
            // otherwise fallback to the feature name
            let reportName = this.featureFileName || this.featureName;
            // Sanitize the name
            reportName = reportName.replace(/[^a-zA-Z0-9_-]/g, '_');
            const reportFileName = `${reportName}.html`;
            const reportDir = path.resolve(process.cwd(), 'reports');
            const reportPath = path.join(reportDir, reportFileName);
 
            // Ensure the reports directory exists
            if (!fs.existsSync(reportDir)) {
                fs.mkdirSync(reportDir, { recursive: true });
            }
 
            // Refresh video path before saving
            this.setRecordingPath('');
 
            // Generate and write the report
            const reportContent = this.generateReport();
            fs.writeFileSync(reportPath, reportContent, 'utf8');
 
            console.log(`Report saved to: ${reportPath}`);
            if (this.recordingPath) {
                console.log(`Video recording linked: ${this.recordingPath}`);
            }
        } catch (error) {
            console.error('Error saving report:', error);
            throw error;
        }
    }
}
 
 //////////////////////////////////////////////////////

// import * as fs from 'fs';
// import * as path from 'path';
 
// interface TestStep {
//     name: string;
//     status: string;
//     timestamp: string;
//     action?: string;
//     value?: string;
//     screenshot?: string;
//     screenshotData?: string;
//     comment?: string;
//     attachment?: { label: string; path: string };
// }
 
// interface VideoFile {
//     name: string;
//     time: number;
// }
 
// export class HTMLReporter {
//     private steps: TestStep[] = [];
//     private reportPath: string = 'reports/simple-report.html';
//     private scenarioName: string = '';
//     private featureName: string = '';
//     private startTime: Date = new Date();
//     private endTime: Date = new Date();
//     private recordingPath: string = '';
 
//     constructor(reportPath: string = 'reports/simple-report.html') {
//         this.reportPath = reportPath;
//         // Try to find video right away
//         this.setRecordingPath('');
//     }
 
//     public setScenarioName(name: string): void {
//         this.scenarioName = name;
//     }
 
//     public setFeatureName(name: string): void {
//         this.featureName = name;
//     }
 
//     public setStartTime(time: Date): void {
//         this.startTime = time;
//     }
 
//     public setEndTime(time: Date): void {
//         this.endTime = time;
//     }
 
//     private findLatestVideo(): string {
//         try {
//             const videosDir = path.resolve(process.cwd(), 'reports', 'videos');
           
//             if (!fs.existsSync(videosDir)) {
//                 return '';
//             }
 
//             const files = fs.readdirSync(videosDir)
//                 .filter((file: string) => file.endsWith('.webm'))
//                 .map((file: string) => ({
//                     name: path.join(videosDir, file),
//                     time: fs.statSync(path.join(videosDir, file)).mtime.getTime()
//                 }))
//                 .sort((a: VideoFile, b: VideoFile) => b.time - a.time);
 
//             return files.length > 0 ? files[0].name : '';
//         } catch (error) {
//             console.error('Error finding latest video:', error);
//             return '';
//         }
//     }
 
//     public setRecordingPath(_path: string): void {
//         try {
//             const latestVideo = this.findLatestVideo();
//             if (latestVideo) {
//                 this.recordingPath = latestVideo;
//                 console.log('Found video recording:', this.recordingPath);
//             }
//         } catch (error) {
//             console.error('Error setting video path:', error);
//         }
//     }
 
//     public attachFileToStep(attachment: { label: string; path: string }) {
//     if (this.steps.length === 0) return;
//     this.steps[this.steps.length - 1].attachment = attachment;
// }
//     public addStep(
//         stepName: string,
//         status: string,
//         action?: string,
//         value?: string,
//         comment?: string,
//         screenshotData?: string,
//         attachment?: { label: string; path: string }
//     ): void {
//         if (status === 'PASSED' || status === 'FAILED') {
//             this.steps.push({
//                 name: stepName,
//                 status: status,
//                 timestamp: new Date().toLocaleTimeString('en-US', { hour12: false }),
//                 action: action,
//                 value: value,
//                 comment: comment || (status === 'FAILED' ? 'Step execution failed' : ''),
//                 screenshotData: screenshotData,
//                  attachment: attachment
//             });
//         }
//     }
 
//     private getOverallStatus(): string {
//         return this.steps.some(step => step.status === 'FAILED') ? 'FAILED' : 'PASSED';
//     }
 
//     public generateReport(): string {
//         const overallStatus = this.getOverallStatus();
//         const executionDate = this.startTime.toISOString().split('T')[0];
//         const executionStartTime = this.startTime.toLocaleTimeString('en-US', { hour12: false });
//         const duration = Math.ceil((this.endTime.getTime() - this.startTime.getTime()) / 1000);
 
//         return `<!DOCTYPE html>
// <html>
// <head>
//     <title>Test Execution Report</title>
//     <style>
//         body { font-family: Arial, sans-serif; margin: 0; padding: 20px; background-color: #f5f5f5; }
//         .header {
//             background-color: #1a365d;
//             color: white;
//             padding: 20px;
//             margin: -20px -20px 20px -20px;
//         }
//         .header h1 {
//             margin: 0 0 20px 0;
//             font-size: 24px;
//             font-weight: normal;
//             text-align: center;
//         }
//         .info-section {
//             display: flex;
//             flex-direction: column;
//             gap: 15px;
//         }
//         .execution-info {
//             display: flex;
//             gap: 10px;
//             justify-content: center;
//         }
//         .test-details {
//             display: flex;
//             flex-direction: column;
//             gap: 10px;
//             padding: 15px;
//             background-color: rgba(255, 255, 255, 0.1);
//             border-radius: 4px;
//         }
//         .detail-item {
//             display: flex;
//             align-items: center;
//             gap: 10px;
//         }
//         .detail-label {
//             font-weight: 500;
//             min-width: 100px;
//         }
//         .execution-badge {
//             padding: 5px 10px;
//             border-radius: 3px;
//             font-size: 12px;
//         }
//         .date-badge {
//             background-color: #4CAF50;
//             color: white;
//         }
//         .time-badge {
//             background-color: #f44336;
//             color: white;
//         }
//         .feature-info {
//             display: flex;
//             align-items: center;
//             gap: 15px;
//             margin-bottom: 20px;
//             padding: 10px;
//             background-color: #f8f9fa;
//             border-radius: 4px;
//         }
//         .info-item {
//             font-size: 16px;
//             color: #333;
//             font-weight: 500;
//         }
//         .status-badge {
//             display: inline-block;
//             padding: 4px 8px;
//             border-radius: 3px;
//             font-size: 12px;
//             font-weight: 600;
//         }
//         .passed { background-color: #4CAF50; color: white; }
//         .failed { background-color: #f44336; color: white; }
//         .step-table {
//             width: 100%;
//             border-collapse: collapse;
//             background: white;
//             box-shadow: 0 1px 3px rgba(0,0,0,0.1);
//         }
//         .step-table th, .step-table td {
//             padding: 12px;
//             text-align: left;
//             border: 1px solid #ddd;
//         }
//         .step-table th {
//             background-color: #f8f9fa;
//             font-weight: 600;
//         }
//         .comments-cell {
//             max-width: 300px;
//             color: #666;
//         }
//         .value-cell {
//             max-width: 250px;
//             white-space: pre-wrap;
//             word-break: break-word;
//         }
//         .failed-comment {
//             color: #d32f2f;
//         }
//         .view-image-link {
//             color: #007bff;
//             text-decoration: none;
//             cursor: pointer;
//         }
//         .view-image-link:hover {
//             text-decoration: underline;
//         }
//         #screenshot-modal {
//             display: none;
//             position: fixed;
//             z-index: 1000;
//             left: 0;
//             top: 0;
//             width: 100%;
//             height: 100%;
//             background-color: rgba(0,0,0,0.9);
//         }
//         .modal-content {
//             margin: auto;
//             display: block;
//             max-width: 90%;
//             max-height: 90%;
//             position: relative;
//             top: 50%;
//             transform: translateY(-50%);
//         }
//         .modal-close {
//             position: absolute;
//             right: 20px;
//             top: 10px;
//             color: #f1f1f1;
//             font-size: 40px;
//             font-weight: bold;
//             cursor: pointer;
//         }
//         .executed-info {
//             margin-top: 20px;
//             text-align: center;
//             color: #666;
//             font-size: 14px;
//         }
//         .execution-summary {
//             margin-bottom: 15px;
//         }
//         .summary-item {
//             font-weight: 500;
//             color: #333;
//         }
//         .separator {
//             margin: 0 10px;
//             color: #999;
//         }
//         .recording-section {
//             margin-top: 15px;
//             text-align: center;
//         }
//         .recording-link {
//             display: inline-flex;
//             align-items: center;
//             padding: 8px 16px;
//             background-color: #007bff;
//             color: white;
//             text-decoration: none;
//             border-radius: 4px;
//             font-weight: 500;
//             gap: 8px;
//         }
//         .recording-link:hover {
//             background-color: #0056b3;
//         }
//         .video-icon {
//             width: 16px;
//             height: 16px;
//             fill: currentColor;
//         }
//     </style>
// </head>
// <body>
//     <div class="header">
//         <h1>Test Execution Report</h1>
//         <div class="info-section">
//             <div class="execution-info">
//                 <span class="execution-badge date-badge">Execution date: ${executionDate}</span>
//                 <span class="execution-badge time-badge">Execution start time: ${executionStartTime}</span>
//             </div>
//             <div class="test-details">
//                 <div class="detail-item">
//                     <span class="detail-label">Status: </span>
//                     <span class="status-badge ${overallStatus.toLowerCase()}">${overallStatus}</span>
//                 </div>
//                 <div class="detail-item">
//                     <span class="detail-label">Feature file: </span>
//                     <span>${this.featureName}</span>
//                 </div>
//                 <div class="detail-item">
//                     <span class="detail-label">Scenario: </span>
//                     <span>${this.scenarioName}</span>
//                 </div>
//             </div>
//         </div>
//     </div>
 
//     <table class="step-table">
//         <thead>
//             <tr>
//                 <th>Step</th>
//                 <th>Description</th>
//                 <th>Action</th>
//                 <th>Value</th>
//                 <th>Status</th>
//                 <th>Screenshot</th>
//                 <th>Attachment</th>
//                 <th>Comments</th>
//                 <th>Time</th>
//             </tr>
//         </thead>
//         <tbody>
//             ${this.steps.map((step, index) => {
//                 const commentClass = step.status === 'FAILED' ? 'failed-comment' : '';
//                 return `
//             <tr>
//                 <td>${index + 1}</td>
//                 <td>${step.name}</td>
//                 <td>${step.action || '-'}</td>
//                 <td class="value-cell">${step.value ? step.value.toString().replace(/\n/g, '<br>') : '-'}</td>
//                 <td><span class="status-badge ${step.status.toLowerCase()}">${step.status}</span></td>
//                 <td>
//                     ${step.screenshotData
//                         ? `<a class="view-image-link"
//                              onclick="showScreenshot('data:image/png;base64,${step.screenshotData}')"
//                              href="javascript:void(0);">View Screenshot</a>`
//                         : 'N/A'}
//                 </td>
//                 <td>
//     ${step.attachment
//         ? `<a class="view-image-link" href="${step.attachment.path}" target="_blank">${step.attachment.label}</a>`
//         : '-'}
// </td>
//                 <td class="comments-cell ${commentClass}">${step.comment || '-'}</td>
//                 <td>${step.timestamp}</td>
//             </tr>`;
//             }).join('')}
//         </tbody>
//     </table>
 
//     <div class="executed-info">
//         <div class="execution-summary">
//             <span class="summary-item">Executed steps: ${this.steps.length}</span>
//             <span class="separator">|</span>
//             <span class="summary-item">Test duration: ${duration}s</span>
//         </div>
//         ${this.recordingPath ? `
//         <div class="recording-section">
//             <video width="320" height="240" controls>
//                 <source src="file:///${this.recordingPath.replace(/\\/g, '/')}" type="video/webm">
//                 Your browser does not support the video tag.
//             </video>
//             <br/>
//             <a href="file:///${this.recordingPath.replace(/\\/g, '/')}" class="recording-link" target="_blank" title="Open test recording video">
//                 <svg class="video-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16">
//                     <path fill="currentColor" d="M0 5a2 2 0 0 1 2-2h7.5a2 2 0 0 1 1.983 1.738l3.11-1.382A1 1 0 0 1 16 4.269v7.462a1 1 0 0 1-1.406.913l-3.111-1.382A2 2 0 0 1 9.5 13H2a2 2 0 0 1-2-2V5z"/>
//                 </svg>
//                 Download Test Recording
//             </a>
//         </div>
//         ` : ''}
//     </div>
 
//     <div id="screenshot-modal">
//         <span class="modal-close" onclick="closeModal()">&times;</span>
//         <img class="modal-content" id="modal-img">
//     </div>
 
//     <script>
//         function showScreenshot(src) {
//             const modal = document.getElementById('screenshot-modal');
//             const modalImg = document.getElementById('modal-img');
//             modal.style.display = "block";
//             modalImg.src = src;
//         }
 
//         function closeModal() {
//             document.getElementById('screenshot-modal').style.display = "none";
//         }
 
//         document.getElementById('screenshot-modal').onclick = function(e) {
//             if (e.target === this) {
//                 closeModal();
//             }
//         }
//     </script>
// </body>
// </html>`;
//     }
 
//     public async saveReport(): Promise<void> {
//         try {
//             // Ensure the reports directory exists
//             const dir = path.dirname(this.reportPath);
//             if (!fs.existsSync(dir)) {
//                 fs.mkdirSync(dir, { recursive: true });
//             }
 
//             // Refresh video path before saving
//             this.setRecordingPath('');
 
//             // Generate and write the report
//             const reportContent = this.generateReport();
//             fs.writeFileSync(this.reportPath, reportContent, 'utf8');
           
//             console.log(`Report saved to: ${this.reportPath}`);
//             if (this.recordingPath) {
//                 console.log(`Video recording linked: ${this.recordingPath}`);
//             }
//         } catch (error) {
//             console.error('Error saving report:', error);
//             throw error;
//         }
//     }
// }