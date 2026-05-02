const fs = require('fs');
const path = require('path');

const dataPath = path.join(process.cwd(), '..', 'datasets', '25e80bf3-f107-4ab4-89ef-251b5b9374e9.tsv');
const content = fs.readFileSync(dataPath, 'utf8');
const lines = content.split(/\r?\n/).filter((line) => line.length > 0);

if (lines.length === 0) {
  throw new Error('TSV file is empty');
}

const header = lines.shift().split('\t').map((field) => field.trim());
const reservedFieldMap = {
  index: 'index_num',
};
const fields = header.map((field) => reservedFieldMap[field] || field);

console.log(`Loaded header with ${fields.length} columns.`);
console.log(`Loaded ${lines.length} data rows.`);

function parseCell(value) {
  if (value === '') {
    return 'NULL';
  }
  if (value === '""') {
    return "''";
  }
  if (value.startsWith('"') && value.endsWith('"')) {
    const inner = value.slice(1, -1).replace(/""/g, '"');
    return `'${inner.replace(/'/g, "''")}'`;
  }
  return `'${value.replace(/'/g, "''")}'`;
}

const inserts = lines.map((line, rowIndex) => {
  const cols = line.split('\t');
  if (cols.length !== header.length) {
    throw new Error(`Line ${rowIndex + 2}: expected ${header.length} fields but got ${cols.length}`);
  }
  const values = cols.map((cell) => parseCell(cell));
  return `INSERT INTO businesses (${fields.join(', ')}) VALUES (${values.join(', ')});`;
});

console.log(`Generated ${inserts.length} INSERT statements.`);
fs.writeFileSync('load_data.sql', inserts.join('\n'));
console.log('SQL file written to load_data.sql');
