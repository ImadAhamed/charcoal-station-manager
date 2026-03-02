/**
 * Unified Data Layer
 *
 * This module provides a unified interface for data operations.
 * It automatically switches between Supabase and GitHub/CSV storage
 * based on environment configuration.
 *
 * Priority:
 * 1. Supabase (if NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are set)
 * 2. GitHub (if GITHUB_TOKEN, GITHUB_OWNER, GITHUB_REPO are set)
 * 3. Local CSV files (fallback for development)
 */

import * as supabaseData from './data-supabase';
import * as githubData from './data-github';
import { isSupabaseConfigured } from './supabase';

// Check which storage backend to use
function getStorageBackend(): 'supabase' | 'github' {
  if (isSupabaseConfigured()) {
    return 'supabase';
  }
  return 'github';
}

// Re-export types
export type {
  Product,
  ProductPriceHistory,
  ExpenseType,
  Sale,
  Expense,
  Partner,
  PartnerSplit,
  ProfitSplit,
  DashboardData,
} from './data-supabase';

// ==================== PRODUCTS ====================

export async function getProducts() {
  if (getStorageBackend() === 'supabase') {
    return supabaseData.getProducts();
  }
  return githubData.getProducts();
}

export async function getAllProducts() {
  if (getStorageBackend() === 'supabase') {
    return supabaseData.getAllProducts();
  }
  return githubData.getAllProducts();
}

export async function addProduct(name: string, price: number) {
  if (getStorageBackend() === 'supabase') {
    return supabaseData.addProduct(name, price);
  }
  return githubData.addProduct(name, price);
}

export async function updateProductPrice(id: string, newPrice: number) {
  if (getStorageBackend() === 'supabase') {
    return supabaseData.updateProductPrice(id, newPrice);
  }
  return githubData.updateProductPrice(id, newPrice);
}

export async function deactivateProduct(id: string) {
  if (getStorageBackend() === 'supabase') {
    return supabaseData.deactivateProduct(id);
  }
  return githubData.deactivateProduct(id);
}

export async function getProductById(id: string) {
  if (getStorageBackend() === 'supabase') {
    return supabaseData.getProductById(id);
  }
  return githubData.getProductById(id);
}

export async function getProductPriceHistory(productId: string) {
  if (getStorageBackend() === 'supabase') {
    return supabaseData.getProductPriceHistory(productId);
  }
  return githubData.getProductPriceHistory(productId);
}

// ==================== EXPENSE TYPES ====================

export async function getExpenseTypes() {
  if (getStorageBackend() === 'supabase') {
    return supabaseData.getExpenseTypes();
  }
  return githubData.getExpenseTypes();
}

export async function getAllExpenseTypes() {
  if (getStorageBackend() === 'supabase') {
    return supabaseData.getAllExpenseTypes();
  }
  return githubData.getAllExpenseTypes();
}

export async function addExpenseType(name: string) {
  if (getStorageBackend() === 'supabase') {
    return supabaseData.addExpenseType(name);
  }
  return githubData.addExpenseType(name);
}

export async function updateExpenseType(id: string, name: string) {
  if (getStorageBackend() === 'supabase') {
    return supabaseData.updateExpenseType(id, name);
  }
  return githubData.updateExpenseType(id, name);
}

export async function deactivateExpenseType(id: string) {
  if (getStorageBackend() === 'supabase') {
    return supabaseData.deactivateExpenseType(id);
  }
  return githubData.deactivateExpenseType(id);
}

export async function getExpenseTypeById(id: string) {
  if (getStorageBackend() === 'supabase') {
    return supabaseData.getExpenseTypeById(id);
  }
  return githubData.getExpenseTypeById(id);
}

// ==================== SALES ====================

export async function getSales(filters?: {
  productId?: string;
  startDate?: string;
  endDate?: string;
  month?: number;
  year?: number;
}) {
  if (getStorageBackend() === 'supabase') {
    return supabaseData.getSales(filters);
  }
  return githubData.getSales(filters);
}

export async function addSale(productId: string, quantity: number, date: string, time?: string) {
  if (getStorageBackend() === 'supabase') {
    return supabaseData.addSale(productId, quantity, date, time);
  }
  return githubData.addSale(productId, quantity, date, time);
}

// ==================== EXPENSES ====================

export async function getExpenses(filters?: {
  expenseTypeId?: string;
  startDate?: string;
  endDate?: string;
  month?: number;
  year?: number;
}) {
  if (getStorageBackend() === 'supabase') {
    return supabaseData.getExpenses(filters);
  }
  return githubData.getExpenses(filters);
}

export async function addExpense(
  expenseTypeId: string,
  amount: number,
  description: string,
  date: string
) {
  if (getStorageBackend() === 'supabase') {
    return supabaseData.addExpense(expenseTypeId, amount, description, date);
  }
  return githubData.addExpense(expenseTypeId, amount, description, date);
}

// ==================== PARTNERS ====================

export async function getPartners() {
  if (getStorageBackend() === 'supabase') {
    return supabaseData.getPartners();
  }
  return githubData.getPartners();
}

export async function getAllPartners() {
  if (getStorageBackend() === 'supabase') {
    return supabaseData.getAllPartners();
  }
  return githubData.getAllPartners();
}

export async function addPartner(name: string, percentage: number) {
  if (getStorageBackend() === 'supabase') {
    return supabaseData.addPartner(name, percentage);
  }
  return githubData.addPartner(name, percentage);
}

export async function updatePartner(id: string, name: string, percentage: number) {
  if (getStorageBackend() === 'supabase') {
    return supabaseData.updatePartner(id, name, percentage);
  }
  return githubData.updatePartner(id, name, percentage);
}

export async function deactivatePartner(id: string) {
  if (getStorageBackend() === 'supabase') {
    return supabaseData.deactivatePartner(id);
  }
  return githubData.deactivatePartner(id);
}

export async function getPartnerById(id: string) {
  if (getStorageBackend() === 'supabase') {
    return supabaseData.getPartnerById(id);
  }
  return githubData.getPartnerById(id);
}

// ==================== PROFIT SPLITS ====================

export async function getProfitSplits() {
  if (getStorageBackend() === 'supabase') {
    return supabaseData.getProfitSplits();
  }
  return githubData.getProfitSplits();
}

export async function addProfitSplit(month: number, year: number) {
  if (getStorageBackend() === 'supabase') {
    return supabaseData.addProfitSplit(month, year);
  }
  return githubData.addProfitSplit(month, year);
}

// ==================== DASHBOARD ====================

export async function getDashboardData(month?: number, year?: number) {
  if (getStorageBackend() === 'supabase') {
    return supabaseData.getDashboardData(month, year);
  }
  return githubData.getDashboardData(month, year);
}

// ==================== EXPORT ====================

export async function getAllDataForExport() {
  if (getStorageBackend() === 'supabase') {
    return supabaseData.getAllDataForExport();
  }
  return githubData.getAllDataForExport();
}

// Export storage backend info
export function getStorageInfo() {
  const backend = getStorageBackend();
  return {
    backend,
    isSupabase: backend === 'supabase',
    isGitHub: backend === 'github',
  };
}

// For backward compatibility
export const isUsingGitHub = () => getStorageBackend() === 'github';
export const isUsingSupabase = () => getStorageBackend() === 'supabase';
