import * as path from 'path';
import * as fs from 'fs-extra';
import ExcelJS from 'exceljs';

async function generate() {
  const outDir = path.join(process.cwd(), 'test-data');
  await fs.ensureDir(outDir);

  const filePath = path.join(outDir, 'FlightStatus.xlsx');
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('FlightStatus');

  // Headers
  const headers = [
    'test_case',
    'url',
    'departure_location',
    'arrival_location',
    'reentered_departure_location',
    'reentered_arrival_location',
    'Accepted flight_status'
  ];
  sheet.addRow(headers);

  // Sample test case (FS_Positive_01)
  const sample = [
    'FS_Positive_01',
    'https://www.aircanada.com/home/ca/en/aco/flight-status',
    'YYZ',
    'YUL',
    'YUL',
    'CNF',
    'On time/Early/Delayed/Cancelled/Scheduled'
  ];
  sheet.addRow(sample);

  // Optional: auto width
  headers.forEach((h, i) => {
    const col = sheet.getColumn(i + 1);
    col.width = Math.max(15, (h || '').toString().length + 5);
  });

  await workbook.xlsx.writeFile(filePath);
  console.log(`Generated test data Excel file at: ${filePath}`);
}

generate().catch(err => {
  console.error('Error generating test data Excel file', err);
  process.exit(1);
});
