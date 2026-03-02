/**
 * GitHub API Utility for CSV File Storage
 * 
 * This module provides functions to read and write files directly to a GitHub repository.
 * All data changes are persisted to GitHub, making the repository the single source of truth.
 * Uses sequential IDs for better readability.
 */

// GitHub configuration from environment variables
const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
const GITHUB_REPO = process.env.GITHUB_REPO; // Format: "owner/repo"
const GITHUB_BRANCH = process.env.GITHUB_BRANCH || 'main';
const DATA_PATH = process.env.GITHUB_DATA_PATH || 'data'; // Path to data directory in repo

// GitHub API base URL
const GITHUB_API_BASE = 'https://api.github.com';

// ID prefixes for different entity types
export const ID_PREFIXES = {
  PRODUCT: 'PRD',
  SALE: 'SAL',
  EXPENSE: 'EXP',
  EXPENSE_TYPE: 'ETY',
  PROFIT_SPLIT: 'PFS',
  PRICE_HISTORY: 'PHS',
  PARTNER: 'PTR',
} as const;

type IDType = keyof typeof ID_PREFIXES;

/**
 * Check if GitHub integration is configured
 */
export function isGitHubConfigured(): boolean {
  return !!(GITHUB_TOKEN && GITHUB_REPO);
}

/**
 * Get the full API URL for a file
 */
function getFileUrl(filename: string): string {
  return `${GITHUB_API_BASE}/repos/${GITHUB_REPO}/contents/${DATA_PATH}/${filename}`;
}

/**
 * Headers for GitHub API requests
 */
function getHeaders(): HeadersInit {
  return {
    'Authorization': `Bearer ${GITHUB_TOKEN}`,
    'Accept': 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'Content-Type': 'application/json',
  };
}

/**
 * File content cache with SHA for updates
 */
interface FileCache {
  content: string;
  sha: string;
  timestamp: number;
}

const fileCache: Map<string, FileCache> = new Map();
const CACHE_TTL = 30000; // 30 seconds cache

/**
 * Fetch a file from GitHub repository
 * Returns the file content and SHA for future updates
 */
async function fetchFileFromGitHub(filename: string): Promise<{ content: string; sha: string } | null> {
  // Check cache first
  const cached = fileCache.get(filename);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return { content: cached.content, sha: cached.sha };
  }

  try {
    const response = await fetch(getFileUrl(filename) + `?ref=${GITHUB_BRANCH}`, {
      method: 'GET',
      headers: getHeaders(),
    });

    if (response.status === 404) {
      // File doesn't exist yet
      return null;
    }

    if (!response.ok) {
      const error = await response.text();
      console.error(`GitHub API error fetching ${filename}:`, response.status, error);
      throw new Error(`GitHub API error: ${response.status}`);
    }

    const data = await response.json();
    
    // Decode base64 content
    const content = Buffer.from(data.content, 'base64').toString('utf-8');
    
    // Update cache
    fileCache.set(filename, {
      content,
      sha: data.sha,
      timestamp: Date.now(),
    });

    return { content, sha: data.sha };
  } catch (error) {
    console.error(`Error fetching ${filename} from GitHub:`, error);
    throw error;
  }
}

/**
 * Write a file to GitHub repository
 * Creates the file if it doesn't exist, updates it if it does
 */
async function writeFileToGitHub(
  filename: string, 
  content: string, 
  message: string
): Promise<boolean> {
  try {
    // Get current file SHA (if exists)
    const existingFile = await fetchFileFromGitHub(filename);
    
    const body: Record<string, unknown> = {
      message,
      content: Buffer.from(content).toString('base64'),
      branch: GITHUB_BRANCH,
    };

    if (existingFile) {
      body.sha = existingFile.sha;
    }

    const response = await fetch(getFileUrl(filename), {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const error = await response.text();
      console.error(`GitHub API error writing ${filename}:`, response.status, error);
      throw new Error(`GitHub API error: ${response.status}`);
    }

    // Clear cache for this file
    fileCache.delete(filename);

    return true;
  } catch (error) {
    console.error(`Error writing ${filename} to GitHub:`, error);
    throw error;
  }
}

/**
 * Read CSV file from GitHub
 * Returns parsed CSV data as array of objects
 */
export async function readGitHubCSV(filename: string): Promise<Record<string, string>[]> {
  try {
    const file = await fetchFileFromGitHub(filename);
    
    if (!file) {
      return [];
    }

    return parseCSV(file.content);
  } catch (error) {
    console.error(`Error reading ${filename}:`, error);
    return [];
  }
}

/**
 * Write CSV data to GitHub
 * Overwrites the entire file with new data
 */
export async function writeGitHubCSV(
  filename: string, 
  data: Record<string, string>[],
  commitMessage?: string
): Promise<boolean> {
  try {
    const content = serializeCSV(data);
    const message = commitMessage || `Update ${filename}`;
    
    return await writeFileToGitHub(filename, content, message);
  } catch (error) {
    console.error(`Error writing ${filename}:`, error);
    return false;
  }
}

/**
 * Append a row to a CSV file on GitHub
 */
export async function appendToGitHubCSV(
  filename: string,
  row: Record<string, string>,
  commitMessage?: string
): Promise<boolean> {
  try {
    // Read existing data
    const existingData = await readGitHubCSV(filename);
    
    // Append new row
    existingData.push(row);
    
    // Write back
    const message = commitMessage || `Add record to ${filename}`;
    return await writeGitHubCSV(filename, existingData, message);
  } catch (error) {
    console.error(`Error appending to ${filename}:`, error);
    return false;
  }
}

/**
 * Update a row in a CSV file on GitHub
 */
export async function updateGitHubCSVRow(
  filename: string,
  matchField: string,
  matchValue: string,
  updates: Record<string, string>,
  commitMessage?: string
): Promise<boolean> {
  try {
    const data = await readGitHubCSV(filename);
    let found = false;

    const updatedData = data.map(row => {
      if (row[matchField] === matchValue) {
        found = true;
        return { ...row, ...updates };
      }
      return row;
    });

    if (!found) {
      return false;
    }

    const message = commitMessage || `Update record in ${filename}`;
    return await writeGitHubCSV(filename, updatedData, message);
  } catch (error) {
    console.error(`Error updating ${filename}:`, error);
    return false;
  }
}

/**
 * Delete a row from a CSV file on GitHub
 */
export async function deleteGitHubCSVRow(
  filename: string,
  matchField: string,
  matchValue: string,
  commitMessage?: string
): Promise<boolean> {
  try {
    const data = await readGitHubCSV(filename);
    const initialLength = data.length;

    const filteredData = data.filter(row => row[matchField] !== matchValue);

    if (filteredData.length === initialLength) {
      return false; // No row was deleted
    }

    const message = commitMessage || `Delete record from ${filename}`;
    return await writeGitHubCSV(filename, filteredData, message);
  } catch (error) {
    console.error(`Error deleting from ${filename}:`, error);
    return false;
  }
}

/**
 * Generate a sequential ID with prefix
 * Uses counters file to track sequence
 */
export async function generateSequentialId(type: IDType): Promise<string> {
  const prefix = ID_PREFIXES[type];
  
  // Read counters file
  const countersData = await readGitHubCSV('_counters.csv');
  
  // Find or create counter for this prefix
  let counter = countersData.find(c => c.prefix === prefix);
  let nextNum = 1;
  
  if (counter) {
    nextNum = parseInt(counter.last_number || '0') + 1;
    counter.last_number = nextNum.toString();
  } else {
    countersData.push({ prefix, last_number: '1' });
  }
  
  // Write back counters
  await writeGitHubCSV('_counters.csv', countersData, `Update counter for ${prefix}`);
  
  // Format with leading zeros (5 digits)
  const formattedNum = String(nextNum).padStart(5, '0');
  
  return `${prefix}-${formattedNum}`;
}

/**
 * Parse CSV content into array of objects
 */
function parseCSV(content: string): Record<string, string>[] {
  const lines = content.trim().split('\n');
  
  if (lines.length === 0) {
    return [];
  }

  const headers = parseCSVLine(lines[0]);
  const rows: Record<string, string>[] = [];

  for (let i = 1; i < lines.length; i++) {
    if (lines[i].trim()) {
      const values = parseCSVLine(lines[i]);
      const row: Record<string, string> = {};
      
      headers.forEach((header, index) => {
        row[header] = values[index] || '';
      });
      
      rows.push(row);
    }
  }

  return rows;
}

/**
 * Parse a single CSV line handling quoted fields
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
 * Serialize array of objects to CSV string
 */
function serializeCSV(data: Record<string, string>[]): string {
  if (data.length === 0) {
    return '';
  }

  const headers = Object.keys(data[0]);
  const lines: string[] = [headers.join(',')];

  data.forEach(row => {
    const values = headers.map(header => escapeCSVField(row[header] || ''));
    lines.push(values.join(','));
  });

  return lines.join('\n') + '\n';
}

/**
 * Escape a field for CSV
 */
function escapeCSVField(field: string): string {
  if (field.includes(',') || field.includes('"') || field.includes('\n')) {
    return `"${field.replace(/"/g, '""')}"`;
  }
  return field;
}

/**
 * Get current timestamp in ISO format
 */
export function getTimestamp(): string {
  return new Date().toISOString();
}

/**
 * Format date for ISO (YYYY-MM-DD)
 */
export function formatDateISO(date: Date): string {
  return date.toISOString().split('T')[0];
}
