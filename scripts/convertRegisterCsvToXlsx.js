const fs = require('fs');
const path = require('path');
const ExcelJS = require('exceljs');

(async () => {
  try {
    const repoRoot = path.join(__dirname, '..');
    const csvPath = path.join(repoRoot, 'test-data', 'RegisterEvent.csv');
    const xlsxPath = path.join(repoRoot, 'test-data', 'RegisterEvent.xlsx');

    if (!fs.existsSync(csvPath)) {
      console.error('CSV not found at', csvPath);
      process.exit(1);
    }

    const text = fs.readFileSync(csvPath, 'utf8');
    const lines = text.split(/\r?\n/).filter(l => l.trim() && !l.trim().startsWith('//'));
    if (lines.length < 2) {
      console.error('No CSV data rows found.');
      process.exit(1);
    }

    // basic CSV splitter that handles simple CSV without quoted commas
    const rows = lines.map(l => l.split(',').map(c => c.trim()));
    const header = rows[0];
    const dataRows = rows.slice(1);

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Sheet1');

    sheet.addRow(header);
    for (const r of dataRows) sheet.addRow(r);

    await workbook.xlsx.writeFile(xlsxPath);
    console.log('Created', xlsxPath);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
})();