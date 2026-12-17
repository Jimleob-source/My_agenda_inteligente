import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { FINANCE_KEYS } from './use-finance'
import {
  createCreditCard,
  createCreditCardPurchaseWithInstallments,
  createDebt,
  createPaymentObligation,
  createRecurringObligation,
  deleteCreditCard,
  deleteCreditCardPurchase,
  getCreditCardPurchases,
  getDebtPayments,
  getFinancialReportsData,
  getUserCreditCards,
  getUserDebts,
  getUserObligations,
  getUserRecurringObligations,
  payObligation,
  recordDebtPayment,
  updateCreditCard,
  updateCreditCardPurchaseWithInstallments,
  updateRecurringObligation,
  type CreditCardInsert,
  type CreditCardPurchase,
  type CreditCardPurchaseInsert,
  type CreditCardUpdate,
  type DebtInsert,
  type DebtPaymentInsert,
  type ObligationPaymentInsert,
  type PaymentObligation,
  type PaymentObligationInsert,
  type RecurringObligationInsert,
} from '../api/debts-cards-api'

export const DEBT_CARD_KEYS = {
  debts: ['finance_debts'] as const,
  debtPayments: (id: string) => ['finance_debt_payments', id] as const,
  cards: ['finance_cards'] as const,
  cardPurchases: (id: string) => ['finance_card_purchases', id] as const,
  obligations: ['finance_obligations'] as const,
  recurring: ['finance_recurring'] as const,
  reports: (year: number) => ['finance_reports', year] as const,
}

// ==========================================
// DEUDAS HOOKS
// ==========================================

export function useUserDebts(userId?: string | null) {
  return useQuery({
    queryKey: [...DEBT_CARD_KEYS.debts, userId],
    queryFn: () => (userId ? getUserDebts(userId) : Promise.resolve([])),
    enabled: Boolean(userId),
  })
}

export function useCreateDebt() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (d: DebtInsert) => createDebt(d),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: DEBT_CARD_KEYS.debts })
    },
  })
}

export function useDebtPayments(debtId?: string | null) {
  return useQuery({
    queryKey: debtId ? DEBT_CARD_KEYS.debtPayments(debtId) : ['none'],
    queryFn: () => (debtId ? getDebtPayments(debtId) : Promise.resolve([])),
    enabled: Boolean(debtId),
  })
}

export function useRecordDebtPayment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      payment,
      currentBalance,
      remainingInstallments,
    }: {
      payment: DebtPaymentInsert
      currentBalance: number
      remainingInstallments: number | null
    }) => recordDebtPayment(payment, currentBalance, remainingInstallments),
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: DEBT_CARD_KEYS.debts })
      queryClient.invalidateQueries({ queryKey: DEBT_CARD_KEYS.debtPayments(vars.payment.debt_id) })
    },
  })
}

// ==========================================
// TARJETAS HOOKS
// ==========================================

export function useUserCreditCards(userId?: string | null) {
  return useQuery({
    queryKey: [...DEBT_CARD_KEYS.cards, userId],
    queryFn: () => (userId ? getUserCreditCards(userId) : Promise.resolve([])),
    enabled: Boolean(userId),
  })
}

export function useCreateCreditCard() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (c: CreditCardInsert) => createCreditCard(c),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: DEBT_CARD_KEYS.cards })
    },
  })
}

export function useUpdateCreditCard() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: CreditCardUpdate }) =>
      updateCreditCard(id, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: DEBT_CARD_KEYS.cards })
    },
  })
}

export function useDeleteCreditCard() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteCreditCard(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: DEBT_CARD_KEYS.cards })
    },
  })
}

export function useCreditCardPurchases(cardId?: string | null) {
  return useQuery({
    queryKey: cardId ? DEBT_CARD_KEYS.cardPurchases(cardId) : ['none'],
    queryFn: () => (cardId ? getCreditCardPurchases(cardId) : Promise.resolve([])),
    enabled: Boolean(cardId),
  })
}

export function useCreateCardPurchase() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      purchase,
      currentCardBalance,
    }: {
      purchase: CreditCardPurchaseInsert
      currentCardBalance: number
    }) => createCreditCardPurchaseWithInstallments(purchase, currentCardBalance),
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: DEBT_CARD_KEYS.cards })
      queryClient.invalidateQueries({
        queryKey: DEBT_CARD_KEYS.cardPurchases(vars.purchase.card_id),
      })
      queryClient.invalidateQueries({ queryKey: FINANCE_KEYS.summary })
      queryClient.invalidateQueries({ queryKey: FINANCE_KEYS.budget })
      queryClient.invalidateQueries({ queryKey: ['finance_reports'] })
    },
  })
}

export function useUpdateCardPurchase() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      oldPurchase,
      updates,
    }: {
      oldPurchase: CreditCardPurchase
      updates: {
        description: string
        total_amount: number
        installments: number
        purchase_date: string
        category_id: string | null
      }
    }) => updateCreditCardPurchaseWithInstallments(oldPurchase, updates),
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: DEBT_CARD_KEYS.cards })
      queryClient.invalidateQueries({
        queryKey: DEBT_CARD_KEYS.cardPurchases(vars.oldPurchase.card_id),
      })
      queryClient.invalidateQueries({ queryKey: FINANCE_KEYS.summary })
      queryClient.invalidateQueries({ queryKey: FINANCE_KEYS.budget })
      queryClient.invalidateQueries({ queryKey: ['finance_reports'] })
    },
  })
}

export function useDeleteCardPurchase() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (purchase: CreditCardPurchase) => deleteCreditCardPurchase(purchase),
    onSuccess: (_data, purchase) => {
      queryClient.invalidateQueries({ queryKey: DEBT_CARD_KEYS.cards })
      queryClient.invalidateQueries({
        queryKey: DEBT_CARD_KEYS.cardPurchases(purchase.card_id),
      })
      queryClient.invalidateQueries({ queryKey: FINANCE_KEYS.summary })
      queryClient.invalidateQueries({ queryKey: FINANCE_KEYS.budget })
      queryClient.invalidateQueries({ queryKey: ['finance_reports'] })
    },
  })
}

// ==========================================
// OBLIGACIONES HOOKS
// ==========================================

export function useUserObligations(userId?: string | null) {
  return useQuery({
    queryKey: [...DEBT_CARD_KEYS.obligations, userId],
    queryFn: () => (userId ? getUserObligations(userId) : Promise.resolve([])),
    enabled: Boolean(userId),
  })
}

export function useCreateObligation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (o: PaymentObligationInsert) => createPaymentObligation(o),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: DEBT_CARD_KEYS.obligations })
    },
  })
}

export function usePayObligation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      payment,
      obligation,
    }: {
      payment: ObligationPaymentInsert
      obligation: PaymentObligation
    }) => payObligation(payment, obligation),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: DEBT_CARD_KEYS.obligations })
    },
  })
}

// ==========================================
// RECURRENTES HOOKS
// ==========================================

export function useUserRecurringObligations(userId?: string | null) {
  return useQuery({
    queryKey: [...DEBT_CARD_KEYS.recurring, userId],
    queryFn: () => (userId ? getUserRecurringObligations(userId) : Promise.resolve([])),
    enabled: Boolean(userId),
  })
}

export function useCreateRecurringObligation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (rec: RecurringObligationInsert) => createRecurringObligation(rec),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: DEBT_CARD_KEYS.recurring })
    },
  })
}

export function useUpdateRecurringObligation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      updates,
    }: {
      id: string
      updates: Parameters<typeof updateRecurringObligation>[1]
    }) => updateRecurringObligation(id, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: DEBT_CARD_KEYS.recurring })
    },
  })
}

// ==========================================
// REPORTES HOOKS
// ==========================================

export function useFinancialReports(userId?: string | null, year = new Date().getFullYear()) {
  return useQuery({
    queryKey: [...DEBT_CARD_KEYS.reports(year), userId],
    queryFn: () =>
      userId
        ? getFinancialReportsData(userId, year)
        : Promise.resolve({ monthlyTrends: [], categoryDistribution: [] }),
    enabled: Boolean(userId),
  })
}
