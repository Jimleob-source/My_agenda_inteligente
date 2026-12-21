import { requireSupabaseClient } from '@/lib/supabase'
import type { Database } from '@/lib/supabase/types'

export type FinancialAccount = Database['public']['Tables']['financial_accounts']['Row']
export type FinancialAccountInsert = Database['public']['Tables']['financial_accounts']['Insert']
export type FinancialAccountUpdate = Database['public']['Tables']['financial_accounts']['Update']

export type AccountPocket = Database['public']['Tables']['account_pockets']['Row']
export type AccountPocketInsert = Database['public']['Tables']['account_pockets']['Insert']
export type AccountPocketUpdate = Database['public']['Tables']['account_pockets']['Update']

export interface FinancialAccountWithBalance extends FinancialAccount {
  current_balance: number
  total_income: number
  total_expenses: number
  pockets: AccountPocket[]
  pockets_balance: number
  free_balance: number
}

export type FinancialCategory = Database['public']['Tables']['financial_categories']['Row']
export type FinancialCategoryInsert = Database['public']['Tables']['financial_categories']['Insert']

export type FinancialTransaction = Database['public']['Tables']['financial_transactions']['Row']
export type FinancialTransactionInsert =
  Database['public']['Tables']['financial_transactions']['Insert']
export type FinancialTransactionUpdate =
  Database['public']['Tables']['financial_transactions']['Update']

export type MonthlyBudget = Database['public']['Tables']['monthly_budgets']['Row']
export type BudgetCategory = Database['public']['Tables']['budget_categories']['Row']
export type SavingsGoal = Database['public']['Tables']['savings_goals']['Row']

export interface TransactionWithDetails extends FinancialTransaction {
  category?: FinancialCategory | null
  account?: FinancialAccount | null
}

export interface BudgetWithCategories extends MonthlyBudget {
  categories?: (BudgetCategory & { category?: FinancialCategory | null })[]
}

export interface FinancialSummary {
  incomeThisMonth: number
  expensesThisMonth: number
  netBalance: number
  totalAccountsBalance: number
  monthlyBudgetLimit: number
  budgetSpent: number
  expensesByCategory: Record<string, number>
}

export interface MonthlyExpenseItem {
  id: string
  source: 'transaction' | 'credit_card'
  description: string
  amount: number
  date: string
  category_id: string | null
  category_name: string | null
  source_name: string
}

// ==========================================
// 1. CUENTAS FINANCIERAS
// ==========================================

export async function getUserAccounts(userId: string): Promise<FinancialAccountWithBalance[]> {
  const supabase = requireSupabaseClient()
  const { data: accounts, error } = await supabase
    .from('financial_accounts')
    .select('*')
    .eq('user_id', userId)
    .eq('active', true)
    .order('name', { ascending: true })

  if (error) throw new Error(error.message)
  if (!accounts || accounts.length === 0) return []

  const accountIds = accounts.map((a) => a.id)
  const [txRes, pocketsRes] = await Promise.all([
    supabase
      .from('financial_transactions')
      .select('account_id, amount, transaction_type')
      .eq('user_id', userId)
      .in('account_id', accountIds),
    supabase
      .from('account_pockets')
      .select('*')
      .eq('user_id', userId)
      .eq('active', true)
      .in('account_id', accountIds)
      .order('name', { ascending: true }),
  ])

  if (txRes.error) throw new Error(txRes.error.message)

  const totalsByAccount = new Map<string, { income: number; expenses: number }>()
  for (const tx of txRes.data || []) {
    if (!tx.account_id) continue
    const prev = totalsByAccount.get(tx.account_id) ?? { income: 0, expenses: 0 }
    if (tx.transaction_type === 'income') {
      prev.income += Number(tx.amount)
    } else if (tx.transaction_type === 'expense') {
      prev.expenses += Number(tx.amount)
    }
    totalsByAccount.set(tx.account_id, prev)
  }

  const pocketsByAccount = new Map<string, AccountPocket[]>()
  if (!pocketsRes.error && pocketsRes.data) {
    for (const pocket of pocketsRes.data) {
      const list = pocketsByAccount.get(pocket.account_id) || []
      list.push(pocket)
      pocketsByAccount.set(pocket.account_id, list)
    }
  }

  return accounts.map((acc) => {
    const totals = totalsByAccount.get(acc.id) ?? { income: 0, expenses: 0 }
    const initial = Number(acc.initial_balance || 0)
    const currentBalance = initial + totals.income - totals.expenses
    const pockets = pocketsByAccount.get(acc.id) || []
    const pocketsBalance = pockets.reduce((sum, p) => sum + Number(p.balance || 0), 0)

    return {
      ...acc,
      total_income: totals.income,
      total_expenses: totals.expenses,
      current_balance: currentBalance,
      pockets,
      pockets_balance: pocketsBalance,
      free_balance: currentBalance - pocketsBalance,
    }
  })
}

export async function createAccountPocket(pocket: AccountPocketInsert): Promise<AccountPocket> {
  const supabase = requireSupabaseClient()
  const { data, error } = await supabase.from('account_pockets').insert(pocket).select().single()
  if (error) throw new Error(error.message)
  return data
}

export async function updateAccountPocket(
  id: string,
  updates: AccountPocketUpdate,
): Promise<AccountPocket> {
  const supabase = requireSupabaseClient()
  const { data, error } = await supabase
    .from('account_pockets')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single()
  if (error) throw new Error(error.message)
  return data
}

export async function deleteAccountPocket(id: string): Promise<void> {
  const supabase = requireSupabaseClient()
  const { error } = await supabase.from('account_pockets').delete().eq('id', id)
  if (error) throw new Error(error.message)
}

export async function transferBetweenAccounts(params: {
  userId: string
  fromAccountId: string
  fromAccountName: string
  toAccountId: string
  toAccountName: string
  amount: number
  date: string
  notes?: string
}): Promise<void> {
  const supabase = requireSupabaseClient()
  const noteSuffix = params.notes?.trim() ? ` (${params.notes.trim()})` : ''

  const { error } = await supabase.from('financial_transactions').insert([
    {
      user_id: params.userId,
      account_id: params.fromAccountId,
      transaction_type: 'expense',
      amount: params.amount,
      transaction_date: params.date,
      description: `Transferencia a ${params.toAccountName}${noteSuffix}`,
      is_transfer: true,
      notes: params.notes?.trim() || null,
    },
    {
      user_id: params.userId,
      account_id: params.toAccountId,
      transaction_type: 'income',
      amount: params.amount,
      transaction_date: params.date,
      description: `Transferencia desde ${params.fromAccountName}${noteSuffix}`,
      is_transfer: true,
      notes: params.notes?.trim() || null,
    },
  ])

  if (error) throw new Error(error.message)
}

export async function createFinancialAccount(
  account: FinancialAccountInsert,
): Promise<FinancialAccount> {
  const supabase = requireSupabaseClient()
  const { data, error } = await supabase
    .from('financial_accounts')
    .insert(account)
    .select()
    .single()

  if (error) throw new Error(error.message)
  return data
}

export async function updateFinancialAccount(
  id: string,
  updates: FinancialAccountUpdate,
): Promise<FinancialAccount> {
  const supabase = requireSupabaseClient()
  const { data, error } = await supabase
    .from('financial_accounts')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single()

  if (error) throw new Error(error.message)
  return data
}

// ==========================================
// 2. CATEGORÍAS FINANCIERAS
// ==========================================

export async function getUserCategories(userId: string): Promise<FinancialCategory[]> {
  const supabase = requireSupabaseClient()
  const { data, error } = await supabase
    .from('financial_categories')
    .select('*')
    .eq('user_id', userId)
    .order('name', { ascending: true })

  if (error) throw new Error(error.message)
  return data || []
}

export async function createFinancialCategory(
  category: FinancialCategoryInsert,
): Promise<FinancialCategory> {
  const supabase = requireSupabaseClient()
  const { data, error } = await supabase
    .from('financial_categories')
    .insert(category)
    .select()
    .single()

  if (error) throw new Error(error.message)
  return data
}

const DEFAULT_EXPENSE_CATEGORIES = [
  { name: 'Alimentación', color: '#10b981' },
  { name: 'Vivienda y arriendo', color: '#3b82f6' },
  { name: 'Transporte', color: '#f59e0b' },
  { name: 'Servicios públicos', color: '#06b6d4' },
  { name: 'Salud', color: '#ef4444' },
  { name: 'Entretenimiento', color: '#8b5cf6' },
  { name: 'Educación', color: '#ec4899' },
  { name: 'Otros gastos', color: '#64748b' },
] as const

export async function createDefaultExpenseCategories(userId: string): Promise<FinancialCategory[]> {
  const supabase = requireSupabaseClient()
  const payload: FinancialCategoryInsert[] = DEFAULT_EXPENSE_CATEGORIES.map((cat) => ({
    user_id: userId,
    name: cat.name,
    transaction_type: 'expense',
    color: cat.color,
    is_default: true,
  }))

  const { data, error } = await supabase.from('financial_categories').insert(payload).select()

  if (error) throw new Error(error.message)
  return data || []
}

// ==========================================
// 3. TRANSACCIONES (INGRESOS Y GASTOS)
// ==========================================

export interface GetTransactionsFilters {
  accountId?: string
  startDate?: string
  endDate?: string
  transactionType?: 'income' | 'expense'
}

export async function getUserTransactions(
  userId: string,
  limit = 50,
  filters?: GetTransactionsFilters,
): Promise<TransactionWithDetails[]> {
  const supabase = requireSupabaseClient()

  let query = supabase
    .from('financial_transactions')
    .select('*')
    .eq('user_id', userId)

  if (filters?.accountId) {
    query = query.eq('account_id', filters.accountId)
  }

  if (filters?.startDate) {
    query = query.gte('transaction_date', filters.startDate)
  }

  if (filters?.endDate) {
    query = query.lte('transaction_date', filters.endDate)
  }

  if (filters?.transactionType) {
    query = query.eq('transaction_type', filters.transactionType)
  }

  const { data: txs, error: txError } = await query
    .order('transaction_date', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(limit)

  if (txError) throw new Error(txError.message)
  if (!txs || txs.length === 0) return []

  // Traer cuentas y categorías para enriquecer
  const catIds = Array.from(new Set(txs.map((t) => t.category_id).filter(Boolean))) as string[]
  const accIds = Array.from(new Set(txs.map((t) => t.account_id).filter(Boolean))) as string[]

  let categoriesMap = new Map<string, FinancialCategory>()
  if (catIds.length > 0) {
    const { data: cats } = await supabase.from('financial_categories').select('*').in('id', catIds)
    if (cats) categoriesMap = new Map(cats.map((c) => [c.id, c]))
  }

  let accountsMap = new Map<string, FinancialAccount>()
  if (accIds.length > 0) {
    const { data: accs } = await supabase.from('financial_accounts').select('*').in('id', accIds)
    if (accs) accountsMap = new Map(accs.map((a) => [a.id, a]))
  }

  return txs.map((t) => ({
    ...t,
    category: t.category_id ? categoriesMap.get(t.category_id) || null : null,
    account: t.account_id ? accountsMap.get(t.account_id) || null : null,
  }))
}

export async function createFinancialTransaction(
  tx: FinancialTransactionInsert,
): Promise<FinancialTransaction> {
  const supabase = requireSupabaseClient()
  const { data, error } = await supabase.from('financial_transactions').insert(tx).select().single()

  if (error) throw new Error(error.message)
  return data
}

export async function updateFinancialTransaction(
  id: string,
  updates: FinancialTransactionUpdate,
): Promise<FinancialTransaction> {
  const supabase = requireSupabaseClient()
  const { data, error } = await supabase
    .from('financial_transactions')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single()

  if (error) throw new Error(error.message)
  return data
}

export async function deleteFinancialTransaction(id: string): Promise<void> {
  const supabase = requireSupabaseClient()
  const { error } = await supabase.from('financial_transactions').delete().eq('id', id)
  if (error) throw new Error(error.message)
}

// ==========================================
// 4. PRESUPUESTOS MENSUALES
// ==========================================

/**
 * Normaliza un mes en formato "YYYY-MM" o "YYYY-MM-DD" a fechas válidas de PostgreSQL (`date`).
 */
function getMonthDateBounds(monthStr: string): {
  monthDate: string
  startOfMonth: string
  endOfMonth: string
} {
  const [yearPart, monthPart] = monthStr.slice(0, 7).split('-')
  const year = Number(yearPart)
  const month = Number(monthPart)
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    throw new Error(`Formato de mes inválido: "${monthStr}"`)
  }
  const monthPadded = String(month).padStart(2, '0')
  const lastDay = new Date(year, month, 0).getDate()
  const firstDayStr = `${yearPart}-${monthPadded}-01`
  return {
    monthDate: firstDayStr,
    startOfMonth: firstDayStr,
    endOfMonth: `${yearPart}-${monthPadded}-${String(lastDay).padStart(2, '0')}`,
  }
}

export async function getMonthlyBudget(
  userId: string,
  monthStr: string, // YYYY-MM
): Promise<BudgetWithCategories | null> {
  const supabase = requireSupabaseClient()
  const { monthDate } = getMonthDateBounds(monthStr)

  const { data: budget, error } = await supabase
    .from('monthly_budgets')
    .select('*')
    .eq('user_id', userId)
    .eq('month', monthDate)
    .maybeSingle()

  if (error) throw new Error(error.message)
  if (!budget) return null

  const { data: cats } = await supabase
    .from('budget_categories')
    .select('*')
    .eq('budget_id', budget.id)

  const catIds = (cats || []).map((c) => c.category_id)
  let categoriesMap = new Map<string, FinancialCategory>()
  if (catIds.length > 0) {
    const { data: catList } = await supabase
      .from('financial_categories')
      .select('*')
      .in('id', catIds)
    if (catList) categoriesMap = new Map(catList.map((c) => [c.id, c]))
  }

  return {
    ...budget,
    categories: (cats || []).map((c) => ({
      ...c,
      category: categoriesMap.get(c.category_id) || null,
    })),
  }
}

export async function saveMonthlyBudget(
  userId: string,
  monthStr: string,
  name: string,
  totalAmount: number,
  categoryAllocations: { categoryId: string; amount: number }[] = [],
): Promise<MonthlyBudget> {
  const supabase = requireSupabaseClient()
  const { monthDate } = getMonthDateBounds(monthStr)

  // Upsert en monthly_budgets
  const { data: existing, error: lookupError } = await supabase
    .from('monthly_budgets')
    .select('id')
    .eq('user_id', userId)
    .eq('month', monthDate)
    .maybeSingle()

  if (lookupError) throw new Error(lookupError.message)

  let budget: MonthlyBudget

  if (existing) {
    const { data, error } = await supabase
      .from('monthly_budgets')
      .update({
        name,
        total_amount: totalAmount,
        updated_at: new Date().toISOString(),
      })
      .eq('id', existing.id)
      .select()
      .single()

    if (error) throw new Error(error.message)
    budget = data
  } else {
    const { data, error } = await supabase
      .from('monthly_budgets')
      .insert({
        user_id: userId,
        month: monthDate,
        name,
        total_amount: totalAmount,
      })
      .select()
      .single()

    if (error) throw new Error(error.message)
    budget = data
  }

  // Sincronizar categorías asignadas (siempre limpiar primero para reflejar eliminaciones)
  const { error: delError } = await supabase
    .from('budget_categories')
    .delete()
    .eq('budget_id', budget.id)

  if (delError) throw new Error(delError.message)

  const uniqueAllocations = new Map<string, number>()
  for (const allocation of categoryAllocations) {
    if (allocation.categoryId) {
      uniqueAllocations.set(allocation.categoryId, allocation.amount)
    }
  }

  if (uniqueAllocations.size > 0) {
    const catPayloads = Array.from(uniqueAllocations.entries()).map(([categoryId, amount]) => ({
      budget_id: budget.id,
      category_id: categoryId,
      allocated_amount: amount,
    }))

    const { error: insError } = await supabase.from('budget_categories').insert(catPayloads)
    if (insError) throw new Error(insError.message)
  }

  return budget
}

// ==========================================
// 5. METAS DE AHORRO
// ==========================================

export async function getUserSavingsGoals(userId: string): Promise<SavingsGoal[]> {
  const supabase = requireSupabaseClient()
  const { data, error } = await supabase
    .from('savings_goals')
    .select('*')
    .eq('user_id', userId)
    .eq('active', true)
    .order('target_date', { ascending: true })

  if (error) throw new Error(error.message)
  return data || []
}

export async function createSavingsGoal(
  goal: Database['public']['Tables']['savings_goals']['Insert'],
): Promise<SavingsGoal> {
  const supabase = requireSupabaseClient()
  const { data, error } = await supabase.from('savings_goals').insert(goal).select().single()

  if (error) throw new Error(error.message)
  return data
}

export async function updateSavingsGoal(
  id: string,
  updates: Database['public']['Tables']['savings_goals']['Update'],
): Promise<SavingsGoal> {
  const supabase = requireSupabaseClient()
  const { data, error } = await supabase
    .from('savings_goals')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single()

  if (error) throw new Error(error.message)
  return data
}

// ==========================================
// 6. RESUMEN FINANCIERO DEL MES (Métricas reales)
// ==========================================

export async function getFinancialOverviewSummary(
  userId: string,
  monthStr: string, // YYYY-MM
): Promise<FinancialSummary> {
  const supabase = requireSupabaseClient()

  const { monthDate, startOfMonth, endOfMonth } = getMonthDateBounds(monthStr)

  // Transacciones y compras con tarjeta de crédito del mes
  const [{ data: txs }, { data: cardPurchases }] = await Promise.all([
    supabase
      .from('financial_transactions')
      .select('amount, transaction_type, is_transfer, category_id, related_card_purchase_id')
      .eq('user_id', userId)
      .gte('transaction_date', startOfMonth)
      .lte('transaction_date', endOfMonth),
    supabase
      .from('credit_card_purchases')
      .select('id, total_amount, category_id')
      .eq('user_id', userId)
      .gte('purchase_date', startOfMonth)
      .lte('purchase_date', endOfMonth),
  ])

  let incomeThisMonth = 0
  let expensesThisMonth = 0
  const expensesByCategory: Record<string, number> = {}
  const linkedCardPurchaseIds = new Set<string>()

  for (const t of txs || []) {
    if (t.related_card_purchase_id) {
      linkedCardPurchaseIds.add(t.related_card_purchase_id)
    }
    if (t.is_transfer) continue
    if (t.transaction_type === 'income') {
      incomeThisMonth += Number(t.amount)
    } else if (t.transaction_type === 'expense') {
      const amount = Number(t.amount)
      expensesThisMonth += amount
      if (t.category_id) {
        expensesByCategory[t.category_id] = (expensesByCategory[t.category_id] || 0) + amount
      }
    }
  }

  for (const cp of cardPurchases || []) {
    if (linkedCardPurchaseIds.has(cp.id)) continue
    const amount = Number(cp.total_amount)
    expensesThisMonth += amount
    if (cp.category_id) {
      expensesByCategory[cp.category_id] = (expensesByCategory[cp.category_id] || 0) + amount
    }
  }

  // Saldo real consolidado en cuentas activas (saldo inicial + ingresos - gastos)
  const accountsWithBalances = await getUserAccounts(userId)
  const totalAccountsBalance = accountsWithBalances.reduce(
    (acc, a) => acc + Number(a.current_balance),
    0,
  )

  // Presupuesto del mes
  const { data: budget } = await supabase
    .from('monthly_budgets')
    .select('total_amount')
    .eq('user_id', userId)
    .eq('month', monthDate)
    .maybeSingle()

  const monthlyBudgetLimit = budget ? Number(budget.total_amount) : 0

  return {
    incomeThisMonth,
    expensesThisMonth,
    netBalance: incomeThisMonth - expensesThisMonth,
    totalAccountsBalance,
    monthlyBudgetLimit,
    budgetSpent: expensesThisMonth,
    expensesByCategory,
  }
}

export async function getMonthlyExpensesBreakdown(
  userId: string,
  monthStr: string,
): Promise<MonthlyExpenseItem[]> {
  const supabase = requireSupabaseClient()
  const { startOfMonth, endOfMonth } = getMonthDateBounds(monthStr)

  const [txsRes, cardsPurchasesRes, categoriesRes, accountsRes, cardsRes] = await Promise.all([
    supabase
      .from('financial_transactions')
      .select('id, description, amount, transaction_date, category_id, account_id, related_card_purchase_id')
      .eq('user_id', userId)
      .eq('transaction_type', 'expense')
      .eq('is_transfer', false)
      .gte('transaction_date', startOfMonth)
      .lte('transaction_date', endOfMonth),
    supabase
      .from('credit_card_purchases')
      .select('id, description, total_amount, purchase_date, category_id, card_id')
      .eq('user_id', userId)
      .gte('purchase_date', startOfMonth)
      .lte('purchase_date', endOfMonth),
    supabase.from('financial_categories').select('id, name').eq('user_id', userId),
    supabase.from('financial_accounts').select('id, name').eq('user_id', userId),
    supabase.from('credit_cards').select('id, name').eq('user_id', userId),
  ])

  if (txsRes.error) throw new Error(txsRes.error.message)
  if (cardsPurchasesRes.error) throw new Error(cardsPurchasesRes.error.message)

  const categoriesMap = new Map((categoriesRes.data || []).map((c) => [c.id, c.name]))
  const accountsMap = new Map((accountsRes.data || []).map((a) => [a.id, a.name]))
  const cardsMap = new Map((cardsRes.data || []).map((c) => [c.id, c.name]))

  const linkedCardPurchaseIds = new Set<string>()
  const items: MonthlyExpenseItem[] = []

  for (const tx of txsRes.data || []) {
    if (tx.related_card_purchase_id) {
      linkedCardPurchaseIds.add(tx.related_card_purchase_id)
    }
    items.push({
      id: `tx-${tx.id}`,
      source: 'transaction',
      description: tx.description,
      amount: Number(tx.amount),
      date: tx.transaction_date,
      category_id: tx.category_id,
      category_name: tx.category_id ? categoriesMap.get(tx.category_id) || null : null,
      source_name: tx.account_id ? accountsMap.get(tx.account_id) || 'Cuenta' : 'General',
    })
  }

  for (const cp of cardsPurchasesRes.data || []) {
    if (linkedCardPurchaseIds.has(cp.id)) continue
    items.push({
      id: `cp-${cp.id}`,
      source: 'credit_card',
      description: cp.description,
      amount: Number(cp.total_amount),
      date: cp.purchase_date,
      category_id: cp.category_id,
      category_name: cp.category_id ? categoriesMap.get(cp.category_id) || null : null,
      source_name: cardsMap.get(cp.card_id) || 'Tarjeta de crédito',
    })
  }

  return items.sort((a, b) => b.date.localeCompare(a.date))
}
