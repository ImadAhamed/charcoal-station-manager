/**
 * Sequential ID Generator
 * 
 * Generates human-readable IDs with prefixes and sequential numbers.
 * IDs are stored in a counter file to maintain sequence across restarts.
 */

import * as fs from 'fs';
import * as path from 'path';

const DATA_DIR = path.join(process.cwd(), 'data');
const COUNTERS_FILE = path.join(DATA_DIR, '_counters.json');

// ID prefixes for different entity types
export const ID_PREFIXES = {
  PRODUCT: 'PRD',
  SALE: 'SAL',
  EXPENSE: 'EXP',
  EXPENSE_TYPE: 'ETY',
  PROFIT_SPLIT: 'PFS',
  PRICE_HISTORY: 'PHS',
  PARTNER: 'PTR',
  PARTNER_SPLIT: 'PTS',
} as const;

type IDType = keyof typeof ID_PREFIXES;

interface Counters {
  [key: string]: number;
}

/**
 * Load counters from file
 */
function loadCounters(): Counters {
  try {
    if (fs.existsSync(COUNTERS_FILE)) {
      const content = fs.readFileSync(COUNTERS_FILE, 'utf-8');
      return JSON.parse(content);
    }
  } catch (error) {
    console.error('Error loading counters:', error);
  }
  return {};
}

/**
 * Save counters to file
 */
function saveCounters(counters: Counters): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(COUNTERS_FILE, JSON.stringify(counters, null, 2), 'utf-8');
  } catch (error) {
    console.error('Error saving counters:', error);
  }
}

/**
 * Generate a sequential ID with prefix
 * Format: PREFIX-NNNNN (e.g., PRD-00001, SAL-00042)
 */
export function generateSequentialId(type: IDType): string {
  const prefix = ID_PREFIXES[type];
  const counters = loadCounters();
  
  // Get next number for this type
  const currentNum = counters[prefix] || 0;
  const nextNum = currentNum + 1;
  
  // Update counter
  counters[prefix] = nextNum;
  saveCounters(counters);
  
  // Format with leading zeros (5 digits)
  const formattedNum = String(nextNum).padStart(5, '0');
  
  return `${prefix}-${formattedNum}`;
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

/**
 * Initialize counters file if it doesn't exist
 */
export function initializeCounters(): void {
  if (!fs.existsSync(COUNTERS_FILE)) {
    const initialCounters: Counters = {};
    Object.values(ID_PREFIXES).forEach(prefix => {
      initialCounters[prefix] = 0;
    });
    saveCounters(initialCounters);
  }
}

/**
 * Parse an ID to get its components
 */
export function parseId(id: string): { prefix: string; number: number } | null {
  const match = id.match(/^([A-Z]+)-(\d+)$/);
  if (match) {
    return {
      prefix: match[1],
      number: parseInt(match[2], 10),
    };
  }
  return null;
}
