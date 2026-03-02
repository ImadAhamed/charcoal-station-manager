import fs from 'fs';
import path from 'path';

const DATA_DIR = path.join(process.cwd(), 'data');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

export interface CSVRow {
  [key: string]: string;
}

/**
 * Generates a unique ID
 */
export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Parses a CSV line considering quoted fields
 */
function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  
  result.push(current);
  return result;
}

/**
 * Escapes a field for CSV
 */
function escapeCSVField(field: string): string {
  if (field.includes(',') || field.includes('"') || field.includes('\n')) {
    return `"${field.replace(/"/g, '""')}"`;
  }
  return field;
}

/**
 * Reads a CSV file and returns parsed data
 */
export function readCSV(filename: string): CSVRow[] {
  const filePath = path.join(DATA_DIR, filename);
  
  if (!fs.existsSync(filePath)) {
    return [];
  }
  
  const content = fs.readFileSync(filePath, 'utf-8');
  const lines = content.trim().split('\n');
  
  if (lines.length === 0) {
    return [];
  }
  
  const headers = parseCSVLine(lines[0]);
  const rows: CSVRow[] = [];
  
  for (let i = 1; i < lines.length; i++) {
    if (lines[i].trim()) {
      const values = parseCSVLine(lines[i]);
      const row: CSVRow = {};
      
      headers.forEach((header, index) => {
        row[header] = values[index] || '';
      });
      
      rows.push(row);
    }
  }
  
  return rows;
}

/**
 * Writes data to a CSV file (overwrites existing content)
 */
export function writeCSV(filename: string, data: CSVRow[]): void {
  const filePath = path.join(DATA_DIR, filename);
  
  if (data.length === 0) {
    // Write empty file with no content
    fs.writeFileSync(filePath, '');
    return;
  }
  
  const headers = Object.keys(data[0]);
  const lines: string[] = [headers.join(',')];
  
  data.forEach(row => {
    const values = headers.map(header => escapeCSVField(row[header] || ''));
    lines.push(values.join(','));
  });
  
  fs.writeFileSync(filePath, lines.join('\n') + '\n', 'utf-8');
}

/**
 * Appends a single row to a CSV file
 */
export function appendToCSV(filename: string, row: CSVRow): void {
  const filePath = path.join(DATA_DIR, filename);
  
  // Check if file exists and has content
  let headers: string[] = [];
  let fileExists = false;
  
  if (fs.existsSync(filePath)) {
    const content = fs.readFileSync(filePath, 'utf-8');
    if (content.trim()) {
      headers = parseCSVLine(content.split('\n')[0]);
      fileExists = true;
    }
  }
  
  if (!fileExists) {
    // Create new file with headers from row
    headers = Object.keys(row);
    fs.writeFileSync(filePath, headers.join(',') + '\n', 'utf-8');
  }
  
  // Append the row
  const values = headers.map(header => escapeCSVField(row[header] || ''));
  fs.appendFileSync(filePath, values.join(',') + '\n', 'utf-8');
}

/**
 * Gets the headers of a CSV file
 */
export function getCSVHeaders(filename: string): string[] {
  const filePath = path.join(DATA_DIR, filename);
  
  if (!fs.existsSync(filePath)) {
    return [];
  }
  
  const content = fs.readFileSync(filePath, 'utf-8');
  const lines = content.trim().split('\n');
  
  if (lines.length === 0) {
    return [];
  }
  
  return parseCSVLine(lines[0]);
}

/**
 * Updates a row in a CSV file by matching a field
 */
export function updateCSVRow(
  filename: string, 
  matchField: string, 
  matchValue: string, 
  updates: Partial<CSVRow>
): boolean {
  const data = readCSV(filename);
  let found = false;
  
  const updatedData = data.map(row => {
    if (row[matchField] === matchValue) {
      found = true;
      return { ...row, ...updates };
    }
    return row;
  });
  
  if (found) {
    writeCSV(filename, updatedData);
  }
  
  return found;
}

/**
 * Deletes a row from a CSV file by matching a field
 */
export function deleteCSVRow(
  filename: string,
  matchField: string,
  matchValue: string
): boolean {
  const data = readCSV(filename);
  const initialLength = data.length;
  
  const filteredData = data.filter(row => row[matchField] !== matchValue);
  
  if (filteredData.length < initialLength) {
    writeCSV(filename, filteredData);
    return true;
  }
  
  return false;
}
