import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createAccountPocket,
  createDefaultExpenseCategories,
  createFinancialAccount,
  createFinancialCategory,
  createFinancialTransaction,
  createSavingsGoal,
  deleteAccountPocket,
  deleteFinancialTransaction,
  getFinancialOverviewSummary,
  getMonthlyBudget,
  getMonthlyExpensesBreakdown,
  getUserAccounts,
  getUserCategories,
  getUserSavingsGoals,
  getUserTransactions,
  saveMonthlyBudget,
  transferBetweenAccounts,
  updateAccountPocket,
  updateFinancialAccount,
  updateFinancialTransaction,
  updateSavingsGoal,
  type AccountPocketInsert,
  type AccountPocketUpdate,
  type FinancialAccountInsert,
  type FinancialAccountUpdate,
  type FinancialCategoryInsert,
  type FinancialTransactionInsert,
  type FinancialTransactionUpdate,
  type GetTransactionsFilters,
} from '../api/finance-api'

export const FINANCE_KEYS = {
  accounts: ['finance_accounts'] as const,
  categories: ['finance_categories'] as const,
  transactions: ['finance_transactions'] as const,
  budget: ['finance_budget'] as const,
  savings: ['finance_savings'] as const,
  summary: ['finance_summary'] as const,
}

// Hooks Cuentas
export function useUserAccounts(userId?: string | null) {
  return useQuery({
    queryKey: [...FINANCE_KEYS.accounts, userId],
    queryFn: () => (userId ? getUserAccounts(userId) : Promise.resolve([])),
    enabled: Boolean(userId),
  })
}

export function useCreateAccount() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (acc: FinancialAccountInsert) => createFinancialAccount(acc),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: FINANCE_KEYS.accounts })
      queryClient.invalidateQueries({ queryKey: FINANCE_KEYS.summary })
    },
  })
}

export function useUpdateAccount() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: FinancialAccountUpdate }) =>
      updateFinancialAccount(id, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: FINANCE_KEYS.accounts })
      queryClient.invalidateQueries({ queryKey: FINANCE_KEYS.transactions })
      queryClient.invalidateQueries({ queryKey: FINANCE_KEYS.summary })
    },
  })
}

export function useCreateAccountPocket() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (pocket: AccountPocketInsert) => createAccountPocket(pocket),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: FINANCE_KEYS.accounts })
    },
  })
}

export function useUpdateAccountPocket() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: AccountPocketUpdate }) =>
      updateAccountPocket(id, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: FINANCE_KEYS.accounts })
    },
  })
}

export function useDeleteAccountPocket() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteAccountPocket(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: FINANCE_KEYS.accounts })
    },
  })
}

export function useTransferBetweenAccounts() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: transferBetweenAccounts,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: FINANCE_KEYS.accounts })
      queryClient.invalidateQueries({ queryKey: FINANCE_KEYS.transactions })
      queryClient.invalidateQueries({ queryKey: FINANCE_KEYS.summary })
    },
  })
}

// Hooks Categorías
export function useUserCategories(userId?: string | null) {
  return useQuery({
    queryKey: [...FINANCE_KEYS.categories, userId],
    queryFn: () => (userId ? getUserCategories(userId) : Promise.resolve([])),
    enabled: Boolean(userId),
  })
}

export function useCreateCategory() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (cat: FinancialCategoryInsert) => createFinancialCategory(cat),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: FINANCE_KEYS.categories })
    },
  })
}

export function useCreateDefaultExpenseCategories() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (userId: string) => createDefaultExpenseCategories(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: FINANCE_KEYS.categories })
    },
  })
}

// Hooks Transacciones
export function useUserTransactions(
  userId?: string | null,
  limit = 50,
  filters?: GetTransactionsFilters,
) {
  return useQuery({
    queryKey: [...FINANCE_KEYS.transactions, userId, limit, filters ?? null],
    queryFn: () => (userId ? getUserTransactions(userId, limit, filters) : Promise.resolve([])),
    enabled: Boolean(userId),
  })
}

export function useCreateTransaction() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (tx: FinancialTransactionInsert) => createFinancialTransaction(tx),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: FINANCE_KEYS.transactions })
      queryClient.invalidateQueries({ queryKey: FINANCE_KEYS.accounts })
      queryClient.invalidateQueries({ queryKey: FINANCE_KEYS.summary })
      queryClient.invalidateQueries({ queryKey: FINANCE_KEYS.budget })
    },
  })
}

export function useUpdateTransaction() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: FinancialTransactionUpdate }) =>
      updateFinancialTransaction(id, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: FINANCE_KEYS.transactions })
      queryClient.invalidateQueries({ queryKey: FINANCE_KEYS.accounts })
      queryClient.invalidateQueries({ queryKey: FINANCE_KEYS.summary })
      queryClient.invalidateQueries({ queryKey: FINANCE_KEYS.budget })
    },
  })
}

export function useDeleteTransaction() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteFinancialTransaction(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: FINANCE_KEYS.transactions })
      queryClient.invalidateQueries({ queryKey: FINANCE_KEYS.accounts })
      queryClient.invalidateQueries({ queryKey: FINANCE_KEYS.summary })
      queryClient.invalidateQueries({ queryKey: FINANCE_KEYS.budget })
    },
  })
}

// Hooks Presupuesto
export function useMonthlyBudget(userId?: string | null, monthStr?: string) {
  return useQuery({
    queryKey: [...FINANCE_KEYS.budget, userId, monthStr],
    queryFn: () =>
      userId && monthStr ? getMonthlyBudget(userId, monthStr) : Promise.resolve(null),
    enabled: Boolean(userId && monthStr),
  })
}

export function useSaveMonthlyBudget() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      userId,
      monthStr,
      name,
      totalAmount,
      categoryAllocations,
    }: {
      userId: string
      monthStr: string
      name: string
      totalAmount: number
      categoryAllocations: { categoryId: string; amount: number }[]
    }) => saveMonthlyBudget(userId, monthStr, name, totalAmount, categoryAllocations),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: FINANCE_KEYS.budget })
      queryClient.invalidateQueries({ queryKey: FINANCE_KEYS.summary })
    },
  })
}

// Hooks Ahorro
export function useUserSavingsGoals(userId?: string | null) {
  return useQuery({
    queryKey: [...FINANCE_KEYS.savings, userId],
    queryFn: () => (userId ? getUserSavingsGoals(userId) : Promise.resolve([])),
    enabled: Boolean(userId),
  })
}

export function useCreateSavingsGoal() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createSavingsGoal,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: FINANCE_KEYS.savings })
    },
  })
}

export function useUpdateSavingsGoal() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      updates,
    }: {
      id: string
      updates: Parameters<typeof updateSavingsGoal>[1]
    }) => updateSavingsGoal(id, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: FINANCE_KEYS.savings })
    },
  })
}

// Hook Resumen Financiero
export function useFinancialOverviewSummary(userId?: string | null, monthStr?: string) {
  return useQuery({
    queryKey: [...FINANCE_KEYS.summary, userId, monthStr],
    queryFn: () =>
      userId && monthStr
        ? getFinancialOverviewSummary(userId, monthStr)
        : Promise.resolve({
            incomeThisMonth: 0,
            expensesThisMonth: 0,
            netBalance: 0,
            totalAccountsBalance: 0,
            monthlyBudgetLimit: 0,
            budgetSpent: 0,
            expensesByCategory: {} as Record<string, number>,
          }),
    enabled: Boolean(userId && monthStr),
  })
}

export function useMonthlyExpensesBreakdown(
  userId?: string | null,
  monthStr?: string,
  enabled = true,
) {
  return useQuery({
    queryKey: [...FINANCE_KEYS.summary, 'expenses_breakdown', userId, monthStr],
    queryFn: () =>
      userId && monthStr ? getMonthlyExpensesBreakdown(userId, monthStr) : Promise.resolve([]),
    enabled: Boolean(userId && monthStr && enabled),
  })
}
