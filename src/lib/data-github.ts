/**
 * Data Management Layer with GitHub Integration
 * 
 * This module provides business logic for all data operations.
 * When GitHub is configured (via environment variables), all data is stored in GitHub.
 * Otherwise, it falls back to local CSV file storage for development.
 * 
 * Uses sequential IDs for better readability (e.g., PRD-00001, SAL-00001)
 */

import * as localCSV from './csv';
import * as github from './github';
import { generateSequentialId, getTimestamp as localGetTimestamp, formatDateISO as localFormatDateISO } from './id-generator';
import { getTimestampSL, formatDateSL, formatDateTimeForCSV } from './date-utils';

// Types
export interface Product {
  id: string;
  name: string;
  price: number;
  created_at: string;
  is_active: string;
}

export interface ProductPriceHistory {
  id: string;
  product_id: string;
  old_price: number;
  new_price: number;
  changed_at: string;
}

export interface ExpenseType {
  id: string;
  name: string;
  created_at: string;
  is_active: string;
}

export interface Sale {
  id: string;
  product_id: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  total_amount: number;
  date: string;
  time: string;
  datetime: string;
  created_at: string;
}

export interface Expense {
  id: string;
  expense_type_id: string;
  expense_type_name: string;
  amount: number;
  description: string;
  date: string;
  created_at: string;
}

export interface Partner {
  id: string;
  name: string;
  percentage: number;
  created_at: string;
  is_active: string;
}

export interface PartnerSplit {
  id: string;
  profit_split_id: string;
  partner_id: string;
  partner_name: string;
  percentage: number;
  amount: number;
  created_at: string;
}

export interface ProfitSplit {
  id: string;
  month: number;
  year: number;
  total_income: number;
  total_expenses: number;
  net_profit: number;
  split_date: string;
  created_at: string;
  partner_splits?: PartnerSplit[];
}

export interface DashboardData {
  totalSales: number;
  totalIncome: number;
  totalExpenses: number;
  netProfit: number;
  salesByProduct: { name: string; value: number }[];
  expensesByType: { name: string; value: number }[];
  monthlySales: { date: string; amount: number }[];
  monthlyIncome: { date: string; amount: number }[];
  monthlyExpenses: { date: string; amount: number }[];
  monthlyProfit: { date: string; amount: number }[];
}

// Helper to determine storage mode
const shouldUseGitHub = () => github.isGitHubConfigured();

// Unified read function
export async function readCSV(filename: string): Promise<localCSV.CSVRow[]> {
  if (shouldUseGitHub()) {
    return await github.readGitHubCSV(filename);
  }
  return localCSV.readCSV(filename);
}

// Unified write function
async function writeCSV(filename: string, data: localCSV.CSVRow[], message?: string): Promise<void> {
  if (shouldUseGitHub()) {
    await github.writeGitHubCSV(filename, data, message);
  } else {
    localCSV.writeCSV(filename, data);
  }
}

// Unified append function
async function appendToCSV(filename: string, row: localCSV.CSVRow, message?: string): Promise<void> {
  if (shouldUseGitHub()) {
    await github.appendToGitHubCSV(filename, row, message);
  } else {
    localCSV.appendToCSV(filename, row);
  }
}

// Unified update function
async function updateCSVRow(
  filename: string,
  matchField: string,
  matchValue: string,
  updates: Partial<localCSV.CSVRow>,
  message?: string
): Promise<boolean> {
  if (shouldUseGitHub()) {
    return await github.updateGitHubCSVRow(filename, matchField, matchValue, updates, message);
  }
  return localCSV.updateCSVRow(filename, matchField, matchValue, updates);
}

// Unified delete function
async function deleteCSVRow(
  filename: string,
  matchField: string,
  matchValue: string,
  message?: string
): Promise<boolean> {
  if (shouldUseGitHub()) {
    return await github.deleteGitHubCSVRow(filename, matchField, matchValue, message);
  }
  return localCSV.deleteCSVRow(filename, matchField, matchValue);
}

// Generate sequential ID
async function generateId(type: 'PRODUCT' | 'SALE' | 'EXPENSE' | 'EXPENSE_TYPE' | 'PROFIT_SPLIT' | 'PRICE_HISTORY' | 'PARTNER'): Promise<string> {
  if (shouldUseGitHub()) {
    return await github.generateSequentialId(type);
  }
  return generateSequentialId(type);
}

// Get timestamp in Sri Lankan time
function getTimestamp(): string {
  return getTimestampSL();
}

// Format date in Sri Lankan timezone
function formatDateISO(date?: Date): string {
  return formatDateSL(date);
}

// ==================== PRODUCTS ====================

/**
 * Returns all active products
 */
export async function getProducts(): Promise<Product[]> {
  const data = await readCSV('products.csv');
  return data
    .filter(row => row.is_active === 'true')
    .map(row => ({
      ...row,
      price: parseFloat(row.price) || 0,
    })) as Product[];
}

/**
 * Returns all products (including inactive)
 */
export async function getAllProducts(): Promise<Product[]> {
  const data = await readCSV('products.csv');
  return data.map(row => ({
    ...row,
    price: parseFloat(row.price) || 0,
  })) as Product[];
}

/**
 * Adds a new product
 */
export async function addProduct(name: string, price: number): Promise<Product> {
  const id = await generateId('PRODUCT');
  const timestamp = getTimestamp();
  
  const product: Product = {
    id,
    name,
    price,
    created_at: timestamp,
    is_active: 'true',
  };

  await appendToCSV('products.csv', {
    id,
    name,
    price: price.toString(),
    created_at: timestamp,
    is_active: 'true',
  }, `Add new product: ${name} (ID: ${id})`);

  return product;
}

/**
 * Updates product price and records history
 */
export async function updateProductPrice(id: string, newPrice: number): Promise<boolean> {
  const products = await readCSV('products.csv');
  const product = products.find(p => p.id === id && p.is_active === 'true');

  if (!product) {
    return false;
  }

  const oldPrice = parseFloat(product.price) || 0;

  // Record price history
  const historyId = await generateId('PRICE_HISTORY');
  await appendToCSV('product_price_history.csv', {
    id: historyId,
    product_id: id,
    old_price: oldPrice.toString(),
    new_price: newPrice.toString(),
    changed_at: getTimestamp(),
  }, `Update price for ${product.name}: $${oldPrice} → $${newPrice}`);

  // Update product price
  await updateCSVRow('products.csv', 'id', id, { price: newPrice.toString() }, 
    `Update product ${id} price to $${newPrice}`);

  return true;
}

/**
 * Deactivates a product
 */
export async function deactivateProduct(id: string): Promise<boolean> {
  return await updateCSVRow('products.csv', 'id', id, { is_active: 'false' }, 
    `Deactivate product ${id}`);
}

/**
 * Gets product by ID
 */
export async function getProductById(id: string): Promise<Product | null> {
  const products = await getProducts();
  return products.find(p => p.id === id) || null;
}

/**
 * Gets price history for a product
 */
export async function getProductPriceHistory(productId: string): Promise<ProductPriceHistory[]> {
  const data = await readCSV('product_price_history.csv');
  return data
    .filter(row => row.product_id === productId)
    .map(row => ({
      ...row,
      old_price: parseFloat(row.old_price) || 0,
      new_price: parseFloat(row.new_price) || 0,
    })) as ProductPriceHistory[];
}

// ==================== EXPENSE TYPES ====================

/**
 * Returns all active expense types
 */
export async function getExpenseTypes(): Promise<ExpenseType[]> {
  const data = await readCSV('expense_types.csv');
  return data.filter(row => row.is_active === 'true') as ExpenseType[];
}

/**
 * Returns all expense types (including inactive)
 */
export async function getAllExpenseTypes(): Promise<ExpenseType[]> {
  const data = await readCSV('expense_types.csv');
  return data as ExpenseType[];
}

/**
 * Adds a new expense type
 */
export async function addExpenseType(name: string): Promise<ExpenseType> {
  const id = await generateId('EXPENSE_TYPE');
  const timestamp = getTimestamp();
  
  const expenseType: ExpenseType = {
    id,
    name,
    created_at: timestamp,
    is_active: 'true',
  };

  await appendToCSV('expense_types.csv', {
    id,
    name,
    created_at: timestamp,
    is_active: 'true',
  }, `Add new expense type: ${name} (ID: ${id})`);

  return expenseType;
}

/**
 * Updates an expense type
 */
export async function updateExpenseType(id: string, name: string): Promise<boolean> {
  return await updateCSVRow('expense_types.csv', 'id', id, { name }, 
    `Update expense type ${id} to ${name}`);
}

/**
 * Deactivates an expense type
 */
export async function deactivateExpenseType(id: string): Promise<boolean> {
  return await updateCSVRow('expense_types.csv', 'id', id, { is_active: 'false' }, 
    `Deactivate expense type ${id}`);
}

/**
 * Gets expense type by ID
 */
export async function getExpenseTypeById(id: string): Promise<ExpenseType | null> {
  const types = await getExpenseTypes();
  return types.find(t => t.id === id) || null;
}

// ==================== SALES ====================

/**
 * Returns sales with optional filters
 */
export async function getSales(filters?: {
  productId?: string;
  startDate?: string;
  endDate?: string;
  month?: number;
  year?: number;
}): Promise<Sale[]> {
  let data = await readCSV('sales.csv');

  data = data.map(row => ({
    ...row,
    quantity: parseInt(row.quantity) || 0,
    unit_price: parseFloat(row.unit_price) || 0,
    total_amount: parseFloat(row.total_amount) || 0,
  })) as Sale[];

  if (filters) {
    if (filters.productId) {
      data = data.filter(s => s.product_id === filters.productId);
    }

    if (filters.startDate) {
      data = data.filter(s => s.date >= filters.startDate!);
    }

    if (filters.endDate) {
      data = data.filter(s => s.date <= filters.endDate!);
    }

    if (filters.month !== undefined && filters.year !== undefined) {
      data = data.filter(s => {
        const saleDate = new Date(s.date);
        return saleDate.getMonth() + 1 === filters.month &&
          saleDate.getFullYear() === filters.year;
      });
    }
  }

  return data.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

/**
 * Adds a new sale with time support
 */
export async function addSale(productId: string, quantity: number, date: string, time?: string): Promise<Sale | null> {
  const product = await getProductById(productId);

  if (!product) {
    return null;
  }

  const id = await generateId('SALE');
  const totalAmount = product.price * quantity;
  const timestamp = getTimestamp();
  
  // Use provided time or current Sri Lankan time
  const saleTime = time || timestamp.split(' ')[1]?.substring(0, 5) || '00:00';
  const datetime = `${date} ${saleTime}:00`;

  const sale: Sale = {
    id,
    product_id: productId,
    product_name: product.name,
    quantity,
    unit_price: product.price,
    total_amount: totalAmount,
    date,
    time: saleTime,
    datetime,
    created_at: timestamp,
  };

  await appendToCSV('sales.csv', {
    id,
    product_id: productId,
    product_name: product.name,
    quantity: quantity.toString(),
    unit_price: product.price.toString(),
    total_amount: totalAmount.toString(),
    date,
    time: saleTime,
    datetime,
    created_at: timestamp,
  }, `Record sale ${id}: ${quantity}x ${product.name} = $${totalAmount}`);

  return sale;
}

// ==================== EXPENSES ====================

/**
 * Returns expenses with optional filters
 */
export async function getExpenses(filters?: {
  expenseTypeId?: string;
  startDate?: string;
  endDate?: string;
  month?: number;
  year?: number;
}): Promise<Expense[]> {
  let data = await readCSV('expenses.csv');

  data = data.map(row => ({
    ...row,
    amount: parseFloat(row.amount) || 0,
  })) as Expense[];

  if (filters) {
    if (filters.expenseTypeId) {
      data = data.filter(e => e.expense_type_id === filters.expenseTypeId);
    }

    if (filters.startDate) {
      data = data.filter(e => e.date >= filters.startDate!);
    }

    if (filters.endDate) {
      data = data.filter(e => e.date <= filters.endDate!);
    }

    if (filters.month !== undefined && filters.year !== undefined) {
      data = data.filter(e => {
        const expenseDate = new Date(e.date);
        return expenseDate.getMonth() + 1 === filters.month &&
          expenseDate.getFullYear() === filters.year;
      });
    }
  }

  return data.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

/**
 * Adds a new expense
 */
export async function addExpense(
  expenseTypeId: string,
  amount: number,
  description: string,
  date: string
): Promise<Expense | null> {
  const expenseType = await getExpenseTypeById(expenseTypeId);

  if (!expenseType) {
    return null;
  }

  const id = await generateId('EXPENSE');
  const timestamp = getTimestamp();

  const expense: Expense = {
    id,
    expense_type_id: expenseTypeId,
    expense_type_name: expenseType.name,
    amount,
    description,
    date,
    created_at: timestamp,
  };

  await appendToCSV('expenses.csv', {
    id,
    expense_type_id: expenseTypeId,
    expense_type_name: expenseType.name,
    amount: amount.toString(),
    description,
    date,
    created_at: timestamp,
  }, `Record expense ${id}: ${expenseType.name} = $${amount}`);

  return expense;
}

// ==================== PARTNERS ====================

/**
 * Returns all active partners
 */
export async function getPartners(): Promise<Partner[]> {
  const data = await readCSV('partners.csv');
  return data
    .filter(row => row.is_active === 'true')
    .map(row => ({
      ...row,
      percentage: parseFloat(row.percentage) || 0,
    })) as Partner[];
}

/**
 * Returns all partners (including inactive)
 */
export async function getAllPartners(): Promise<Partner[]> {
  const data = await readCSV('partners.csv');
  return data.map(row => ({
    ...row,
    percentage: parseFloat(row.percentage) || 0,
  })) as Partner[];
}

/**
 * Adds a new partner
 */
export async function addPartner(name: string, percentage: number): Promise<Partner | null> {
  // Validate total percentage doesn't exceed 100%
  const partners = await getPartners();
  const totalPercentage = partners.reduce((sum, p) => sum + p.percentage, 0);
  
  if (totalPercentage + percentage > 100) {
    return null; // Would exceed 100%
  }

  const id = await generateId('PARTNER');
  const timestamp = getTimestamp();
  
  const partner: Partner = {
    id,
    name,
    percentage,
    created_at: timestamp,
    is_active: 'true',
  };

  await appendToCSV('partners.csv', {
    id,
    name,
    percentage: percentage.toString(),
    created_at: timestamp,
    is_active: 'true',
  }, `Add partner: ${name} (${percentage}%) - ID: ${id}`);

  return partner;
}

/**
 * Updates a partner
 */
export async function updatePartner(id: string, name: string, percentage: number): Promise<boolean> {
  // Validate total percentage doesn't exceed 100%
  const partners = await getPartners();
  const otherPartnersTotal = partners
    .filter(p => p.id !== id)
    .reduce((sum, p) => sum + p.percentage, 0);
  
  if (otherPartnersTotal + percentage > 100) {
    return false; // Would exceed 100%
  }

  return await updateCSVRow('partners.csv', 'id', id, { name, percentage: percentage.toString() }, 
    `Update partner ${id}: ${name} (${percentage}%)`);
}

/**
 * Deactivates a partner
 */
export async function deactivatePartner(id: string): Promise<boolean> {
  return await updateCSVRow('partners.csv', 'id', id, { is_active: 'false' }, 
    `Deactivate partner ${id}`);
}

/**
 * Gets partner by ID
 */
export async function getPartnerById(id: string): Promise<Partner | null> {
  const partners = await getPartners();
  return partners.find(p => p.id === id) || null;
}

// ==================== PROFIT SPLITS ====================

/**
 * Returns all profit splits with partner splits
 */
export async function getProfitSplits(): Promise<ProfitSplit[]> {
  const splitsData = await readCSV('profit_splits.csv');
  const partnerSplitsData = await readCSV('partner_splits.csv');

  const splits = splitsData
    .map(row => ({
      ...row,
      month: parseInt(row.month) || 0,
      year: parseInt(row.year) || 0,
      total_income: parseFloat(row.total_income) || 0,
      total_expenses: parseFloat(row.total_expenses) || 0,
      net_profit: parseFloat(row.net_profit) || 0,
    }))
    .sort((a, b) => {
      if (b.year !== a.year) return b.year - a.year;
      return b.month - a.month;
    }) as ProfitSplit[];

  // Attach partner splits to each profit split
  return splits.map(split => ({
    ...split,
    partner_splits: partnerSplitsData
      .filter(ps => ps.profit_split_id === split.id)
      .map(ps => ({
        ...ps,
        percentage: parseFloat(ps.percentage) || 0,
        amount: parseFloat(ps.amount) || 0,
      })) as PartnerSplit[],
  }));
}

/**
 * Calculates and records profit split for a month with partner distribution
 */
export async function addProfitSplit(month: number, year: number): Promise<ProfitSplit | null> {
  // Check if split already exists for this month/year
  const existingSplits = await getProfitSplits();
  const existing = existingSplits.find(s => s.month === month && s.year === year);

  if (existing) {
    return null; // Already split for this month
  }

  // Get partners
  const partners = await getPartners();
  
  if (partners.length === 0) {
    return null; // No partners configured
  }

  // Calculate totals for the month
  const sales = await getSales({ month, year });
  const expenses = await getExpenses({ month, year });

  const totalIncome = sales.reduce((sum, s) => sum + s.total_amount, 0);
  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  const netProfit = totalIncome - totalExpenses;

  const id = await generateId('PROFIT_SPLIT');
  const splitDate = formatDateISO(new Date());
  const timestamp = getTimestamp();

  // Record main profit split
  await appendToCSV('profit_splits.csv', {
    id,
    month: month.toString(),
    year: year.toString(),
    total_income: totalIncome.toString(),
    total_expenses: totalExpenses.toString(),
    net_profit: netProfit.toString(),
    split_date: splitDate,
    created_at: timestamp,
  }, `Profit split for ${month}/${year}: Income $${totalIncome}, Expenses $${totalExpenses}, Profit $${netProfit}`);

  // Record partner splits
  const partnerSplits: PartnerSplit[] = [];
  
  for (const partner of partners) {
    const partnerAmount = (netProfit * partner.percentage) / 100;
    const partnerSplitId = `${id}-${partner.id}`;
    
    await appendToCSV('partner_splits.csv', {
      id: partnerSplitId,
      profit_split_id: id,
      partner_id: partner.id,
      partner_name: partner.name,
      percentage: partner.percentage.toString(),
      amount: partnerAmount.toString(),
      created_at: timestamp,
    }, `Partner split: ${partner.name} gets $${partnerAmount.toFixed(2)} (${partner.percentage}%)`);

    partnerSplits.push({
      id: partnerSplitId,
      profit_split_id: id,
      partner_id: partner.id,
      partner_name: partner.name,
      percentage: partner.percentage,
      amount: partnerAmount,
      created_at: timestamp,
    });
  }

  return {
    id,
    month,
    year,
    total_income: totalIncome,
    total_expenses: totalExpenses,
    net_profit: netProfit,
    split_date: splitDate,
    created_at: timestamp,
    partner_splits: partnerSplits,
  };
}

// ==================== DASHBOARD ====================

/**
 * Returns aggregated data for dashboard
 */
export async function getDashboardData(month?: number, year?: number): Promise<DashboardData> {
  const now = new Date();
  const targetMonth = month ?? (now.getMonth() + 1);
  const targetYear = year ?? now.getFullYear();

  const sales = await getSales({ month: targetMonth, year: targetYear });
  const expenses = await getExpenses({ month: targetMonth, year: targetYear });

  const totalIncome = sales.reduce((sum, s) => sum + s.total_amount, 0);
  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  const netProfit = totalIncome - totalExpenses;

  // Sales by product
  const salesByProduct: { name: string; value: number }[] = [];
  const productSales: { [key: string]: number } = {};

  sales.forEach(s => {
    productSales[s.product_name] = (productSales[s.product_name] || 0) + s.total_amount;
  });

  Object.entries(productSales).forEach(([name, value]) => {
    salesByProduct.push({ name, value });
  });

  // Expenses by type
  const expensesByType: { name: string; value: number }[] = [];
  const typeExpenses: { [key: string]: number } = {};

  expenses.forEach(e => {
    typeExpenses[e.expense_type_name] = (typeExpenses[e.expense_type_name] || 0) + e.amount;
  });

  Object.entries(typeExpenses).forEach(([name, value]) => {
    expensesByType.push({ name, value });
  });

  // Monthly data for charts (last 6 months)
  const monthlySales: { date: string; amount: number }[] = [];
  const monthlyIncome: { date: string; amount: number }[] = [];
  const monthlyExpenses: { date: string; amount: number }[] = [];
  const monthlyProfit: { date: string; amount: number }[] = [];

  for (let i = 5; i >= 0; i--) {
    const d = new Date(targetYear, targetMonth - 1, 1);
    d.setMonth(d.getMonth() - i);
    const m = d.getMonth() + 1;
    const y = d.getFullYear();

    const monthSales = await getSales({ month: m, year: y });
    const monthExpenses = await getExpenses({ month: m, year: y });

    const income = monthSales.reduce((sum, s) => sum + s.total_amount, 0);
    const exp = monthExpenses.reduce((sum, e) => sum + e.amount, 0);
    const profit = income - exp;

    const dateLabel = `${y}-${String(m).padStart(2, '0')}`;

    monthlySales.push({ date: dateLabel, amount: monthSales.length });
    monthlyIncome.push({ date: dateLabel, amount: income });
    monthlyExpenses.push({ date: dateLabel, amount: exp });
    monthlyProfit.push({ date: dateLabel, amount: profit });
  }

  return {
    totalSales: sales.length,
    totalIncome,
    totalExpenses,
    netProfit,
    salesByProduct,
    expensesByType,
    monthlySales,
    monthlyIncome,
    monthlyExpenses,
    monthlyProfit,
  };
}

// ==================== EXPORT ====================

/**
 * Returns all data for export
 */
export async function getAllDataForExport() {
  return {
    products: await getAllProducts(),
    productPriceHistory: await readCSV('product_price_history.csv'),
    expenseTypes: await getAllExpenseTypes(),
    partners: await getAllPartners(),
    sales: await getSales(),
    expenses: await getExpenses(),
    profitSplits: await getProfitSplits(),
  };
}

/**
 * Check if using GitHub storage
 */
export function isUsingGitHub(): boolean {
  return shouldUseGitHub();
}
