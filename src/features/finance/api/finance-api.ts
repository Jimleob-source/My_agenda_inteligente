import { requireSupabaseClient } from '@/lib/supabase'
import type { Database } from '@/lib/supabase/types'

export type FinancialAccount = Database['public']['Tables']['financial_accounts']['Row']
export type FinancialAccountInsert = Database['public']['Tables']['financial_accounts']['Insert']

export type FinancialCategory = Database['public']['Tables']['financial_categories']['Row']
export type FinancialCategoryInsert = Database['public']['Tables']['financial_categories']['Insert']

export type FinancialTransaction = Database['public']['Tables']['financial_transactions']['Row']
export type FinancialTransactionInsert =
  Database['public']['Tables']['financial_transactions']['Insert']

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
}

// ==========================================
// 1. CUENTAS FINANCIERAS
// ==========================================

export async function getUserAccounts(userId: string): Promise<FinancialAccount[]> {
  const supabase = requireSupabaseClient()
  const { data, error } = await supabase
    .from('financial_accounts')
    .select('*')
    .eq('user_id', userId)
    .eq('active', true)
    .order('name', { ascending: true })

  if (error) throw new Error(error.message)
  return data || []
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

// ==========================================
// 3. TRANSACCIONES (INGRESOS Y GASTOS)
// ==========================================

export async function getUserTransactions(
  userId: string,
  limit = 50,
): Promise<TransactionWithDetails[]> {
  const supabase = requireSupabaseClient()

  const { data: txs, error: txError } = await supabase
    .from('financial_transactions')
    .select('*')
    .eq('user_id', userId)
    .order('transaction_date', { ascending: false })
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

export async function deleteFinancialTransaction(id: string): Promise<void> {
  const supabase = requireSupabaseClient()
  const { error } = await supabase.from('financial_transactions').delete().eq('id', id)
  if (error) throw new Error(error.message)
}

// ==========================================
// 4. PRESUPUESTOS MENSUALES
// ==========================================

export async function getMonthlyBudget(
  userId: string,
  monthStr: string, // YYYY-MM
): Promise<BudgetWithCategories | null> {
  const supabase = requireSupabaseClient()

  const { data: budget, error } = await supabase
    .from('monthly_budgets')
    .select('*')
    .eq('user_id', userId)
    .eq('month', monthStr)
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

  // Upsert en monthly_budgets
  const { data: existing } = await supabase
    .from('monthly_budgets')
    .select('id')
    .eq('user_id', userId)
    .eq('month', monthStr)
    .maybeSingle()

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
        month: monthStr,
        name,
        total_amount: totalAmount,
      })
      .select()
      .single()

    if (error) throw new Error(error.message)
    budget = data
  }

  // Actualizar categorías
  if (categoryAllocations.length > 0) {
    await supabase.from('budget_categories').delete().eq('budget_id', budget.id)

    const catPayloads = categoryAllocations.map((a) => ({
      budget_id: budget.id,
      category_id: a.categoryId,
      allocated_amount: a.amount,
    }))

    await supabase.from('budget_categories').insert(catPayloads)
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

  const startOfMonth = `${monthStr}-01`
  const endOfMonth = `${monthStr}-31`

  // Transacciones del mes
  const { data: txs } = await supabase
    .from('financial_transactions')
    .select('amount, transaction_type, is_transfer')
    .eq('user_id', userId)
    .gte('transaction_date', startOfMonth)
    .lte('transaction_date', endOfMonth)

  let incomeThisMonth = 0
  let expensesThisMonth = 0

  for (const t of txs || []) {
    if (t.is_transfer) continue
    if (t.transaction_type === 'income') {
      incomeThisMonth += Number(t.amount)
    } else if (t.transaction_type === 'expense') {
      expensesThisMonth += Number(t.amount)
    }
  }

  // Saldo total en cuentas
  const { data: accounts } = await supabase
    .from('financial_accounts')
    .select('initial_balance')
    .eq('user_id', userId)
    .eq('active', true)

  const totalAccountsBalance = (accounts || []).reduce(
    (acc, a) => acc + Number(a.initial_balance),
    0,
  )

  // Presupuesto del mes
  const { data: budget } = await supabase
    .from('monthly_budgets')
    .select('total_amount')
    .eq('user_id', userId)
    .eq('month', monthStr)
    .maybeSingle()

  const monthlyBudgetLimit = budget ? Number(budget.total_amount) : 0

  return {
    incomeThisMonth,
    expensesThisMonth,
    netBalance: incomeThisMonth - expensesThisMonth,
    totalAccountsBalance,
    monthlyBudgetLimit,
    budgetSpent: expensesThisMonth,
  }
}
