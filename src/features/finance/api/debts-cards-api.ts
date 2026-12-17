import { requireSupabaseClient } from '@/lib/supabase'
import type { Database } from '@/lib/supabase/types'

export type Debt = Database['public']['Tables']['debts']['Row']
export type DebtInsert = Database['public']['Tables']['debts']['Insert']
export type DebtPayment = Database['public']['Tables']['debt_payments']['Row']
export type DebtPaymentInsert = Database['public']['Tables']['debt_payments']['Insert']

export type CreditCard = Database['public']['Tables']['credit_cards']['Row']
export type CreditCardInsert = Database['public']['Tables']['credit_cards']['Insert']
export type CreditCardUpdate = Database['public']['Tables']['credit_cards']['Update']
export type CreditCardPurchase = Database['public']['Tables']['credit_card_purchases']['Row']
export type CreditCardPurchaseInsert =
  Database['public']['Tables']['credit_card_purchases']['Insert']
export type CreditCardPurchaseUpdate =
  Database['public']['Tables']['credit_card_purchases']['Update']
export type CreditCardInstallment = Database['public']['Tables']['credit_card_installments']['Row']
export type CreditCardPurchaseWithDetails = CreditCardPurchase & {
  installments_list?: CreditCardInstallment[]
  category?: { id: string; name: string; color: string | null } | null
}

export type PaymentObligation = Database['public']['Tables']['payment_obligations']['Row']
export type PaymentObligationInsert = Database['public']['Tables']['payment_obligations']['Insert']
export type ObligationPayment = Database['public']['Tables']['obligation_payments']['Row']
export type ObligationPaymentInsert = Database['public']['Tables']['obligation_payments']['Insert']

export type RecurringObligation = Database['public']['Tables']['recurring_obligations']['Row']
export type RecurringObligationInsert =
  Database['public']['Tables']['recurring_obligations']['Insert']

// ==========================================
// 1. DEUDAS Y PRÉSTAMOS
// ==========================================

export async function getUserDebts(userId: string): Promise<Debt[]> {
  const supabase = requireSupabaseClient()
  const { data, error } = await supabase
    .from('debts')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  if (error) throw new Error(error.message)
  return data || []
}

export async function createDebt(debt: DebtInsert): Promise<Debt> {
  const supabase = requireSupabaseClient()
  const { data, error } = await supabase.from('debts').insert(debt).select().single()
  if (error) throw new Error(error.message)
  return data
}

export async function getDebtPayments(debtId: string): Promise<DebtPayment[]> {
  const supabase = requireSupabaseClient()
  const { data, error } = await supabase
    .from('debt_payments')
    .select('*')
    .eq('debt_id', debtId)
    .order('paid_at', { ascending: false })

  if (error) throw new Error(error.message)
  return data || []
}

export async function recordDebtPayment(
  payment: DebtPaymentInsert,
  currentBalance: number,
  remainingInstallments: number | null,
): Promise<DebtPayment> {
  const supabase = requireSupabaseClient()

  // 1. Registrar abono
  const { data, error } = await supabase.from('debt_payments').insert(payment).select().single()

  if (error) throw new Error(error.message)

  // 2. Actualizar saldo y cuotas de la deuda
  const newBalance = Math.max(0, currentBalance - payment.amount)
  const newInstallments =
    remainingInstallments !== null ? Math.max(0, remainingInstallments - 1) : null

  await supabase
    .from('debts')
    .update({
      current_balance: newBalance,
      remaining_installments: newInstallments,
      active: newBalance > 0,
      updated_at: new Date().toISOString(),
    })
    .eq('id', payment.debt_id)

  return data
}

// ==========================================
// 2. TARJETAS DE CRÉDITO
// ==========================================

export async function getUserCreditCards(userId: string): Promise<CreditCard[]> {
  const supabase = requireSupabaseClient()
  const { data, error } = await supabase
    .from('credit_cards')
    .select('*')
    .eq('user_id', userId)
    .order('name', { ascending: true })

  if (error) throw new Error(error.message)
  return data || []
}

export async function createCreditCard(card: CreditCardInsert): Promise<CreditCard> {
  const supabase = requireSupabaseClient()
  const { data, error } = await supabase.from('credit_cards').insert(card).select().single()
  if (error) throw new Error(error.message)
  return data
}

export async function updateCreditCard(id: string, updates: CreditCardUpdate): Promise<CreditCard> {
  const supabase = requireSupabaseClient()
  const { data, error } = await supabase
    .from('credit_cards')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single()
  if (error) throw new Error(error.message)
  return data
}

export async function deleteCreditCard(id: string): Promise<void> {
  const supabase = requireSupabaseClient()
  const { error } = await supabase.from('credit_cards').delete().eq('id', id)
  if (error) throw new Error(error.message)
}

export async function getCreditCardPurchases(
  cardId: string,
): Promise<CreditCardPurchaseWithDetails[]> {
  const supabase = requireSupabaseClient()
  const { data: purchases, error } = await supabase
    .from('credit_card_purchases')
    .select('*')
    .eq('card_id', cardId)
    .order('purchase_date', { ascending: false })

  if (error) throw new Error(error.message)
  if (!purchases || purchases.length === 0) return []

  // Cargar cuotas y categorías de cada compra
  const purchaseIds = purchases.map((p) => p.id)
  const catIds = Array.from(new Set(purchases.map((p) => p.category_id).filter(Boolean))) as string[]

  const [{ data: installments }, categoriesRes] = await Promise.all([
    supabase
      .from('credit_card_installments')
      .select('*')
      .in('purchase_id', purchaseIds)
      .order('installment_number', { ascending: true }),
    catIds.length > 0
      ? supabase.from('financial_categories').select('id, name, color').in('id', catIds)
      : Promise.resolve({ data: [] as { id: string; name: string; color: string | null }[] }),
  ])

  const installmentsMap = new Map<string, CreditCardInstallment[]>()
  for (const inst of installments || []) {
    const list = installmentsMap.get(inst.purchase_id) || []
    list.push(inst)
    installmentsMap.set(inst.purchase_id, list)
  }

  const categoriesMap = new Map((categoriesRes.data || []).map((c) => [c.id, c]))

  return purchases.map((p) => ({
    ...p,
    installments_list: installmentsMap.get(p.id) || [],
    category: p.category_id ? categoriesMap.get(p.category_id) || null : null,
  }))
}

export async function createCreditCardPurchaseWithInstallments(
  purchase: CreditCardPurchaseInsert,
  currentCardBalance: number,
): Promise<CreditCardPurchase> {
  const supabase = requireSupabaseClient()

  // 1. Insertar compra
  const { data: createdPurchase, error: pError } = await supabase
    .from('credit_card_purchases')
    .insert(purchase)
    .select()
    .single()

  if (pError) throw new Error(pError.message)

  // 2. Generar cuotas automáticamente
  const installmentsCount = purchase.installments || 1
  const installmentAmount = Math.round((purchase.total_amount / installmentsCount) * 100) / 100

  const installmentsPayload: Database['public']['Tables']['credit_card_installments']['Insert'][] =
    []
  const baseDate = new Date(purchase.purchase_date)

  for (let i = 1; i <= installmentsCount; i++) {
    const dueDate = new Date(baseDate)
    dueDate.setMonth(dueDate.getMonth() + i)
    const dueDateStr = dueDate.toISOString().split('T')[0]

    installmentsPayload.push({
      purchase_id: createdPurchase.id,
      installment_number: i,
      amount: installmentAmount,
      due_date: dueDateStr,
      paid: false,
    })
  }

  const { error: instError } = await supabase
    .from('credit_card_installments')
    .insert(installmentsPayload)

  if (instError) throw new Error(instError.message)

  // 3. Actualizar saldo actual de la tarjeta
  await supabase
    .from('credit_cards')
    .update({
      current_balance: currentCardBalance + purchase.total_amount,
      updated_at: new Date().toISOString(),
    })
    .eq('id', purchase.card_id)

  return createdPurchase
}

export async function updateCreditCardPurchaseWithInstallments(
  oldPurchase: CreditCardPurchase,
  updates: {
    description: string
    total_amount: number
    installments: number
    purchase_date: string
    category_id: string | null
  },
): Promise<CreditCardPurchase> {
  const supabase = requireSupabaseClient()

  // 1. Actualizar el registro de la compra
  const { data: updatedPurchase, error: updateErr } = await supabase
    .from('credit_card_purchases')
    .update({
      description: updates.description,
      total_amount: updates.total_amount,
      installments: updates.installments,
      purchase_date: updates.purchase_date,
      category_id: updates.category_id,
    })
    .eq('id', oldPurchase.id)
    .select()
    .single()

  if (updateErr) throw new Error(updateErr.message)

  // 2. Preservar estado pagado de cuotas previas por número de cuota y regenerar plan de cuotas
  const { data: existingInstallments } = await supabase
    .from('credit_card_installments')
    .select('installment_number, paid, paid_at')
    .eq('purchase_id', oldPurchase.id)

  const paidByNumber = new Map<number, { paid: boolean; paid_at: string | null }>()
  for (const inst of existingInstallments || []) {
    paidByNumber.set(inst.installment_number, { paid: inst.paid, paid_at: inst.paid_at })
  }

  const { error: delInstErr } = await supabase
    .from('credit_card_installments')
    .delete()
    .eq('purchase_id', oldPurchase.id)

  if (delInstErr) throw new Error(delInstErr.message)

  const installmentsCount = Math.max(1, updates.installments || 1)
  const baseInstallmentAmount =
    Math.round((updates.total_amount / installmentsCount) * 100) / 100
  const baseDate = new Date(updates.purchase_date)

  const installmentsPayload: Database['public']['Tables']['credit_card_installments']['Insert'][] =
    []

  for (let i = 1; i <= installmentsCount; i++) {
    const dueDate = new Date(baseDate)
    dueDate.setMonth(dueDate.getMonth() + i)
    const dueDateStr = dueDate.toISOString().split('T')[0]

    // Ajustar centavos residuales en la última cuota
    const amountForThisInstallment =
      i === installmentsCount
        ? Math.round(
            (updates.total_amount - baseInstallmentAmount * (installmentsCount - 1)) * 100,
          ) / 100
        : baseInstallmentAmount

    const prevStatus = paidByNumber.get(i)

    installmentsPayload.push({
      purchase_id: oldPurchase.id,
      installment_number: i,
      amount: amountForThisInstallment,
      due_date: dueDateStr,
      paid: prevStatus?.paid ?? false,
      paid_at: prevStatus?.paid_at ?? null,
    })
  }

  const { error: insInstErr } = await supabase
    .from('credit_card_installments')
    .insert(installmentsPayload)

  if (insInstErr) throw new Error(insInstErr.message)

  // 3. Ajustar la deuda actual de la tarjeta según la diferencia del monto total
  const amountDelta = Number(updates.total_amount) - Number(oldPurchase.total_amount)
  if (amountDelta !== 0) {
    const { data: cardRow } = await supabase
      .from('credit_cards')
      .select('current_balance')
      .eq('id', oldPurchase.card_id)
      .maybeSingle()

    if (cardRow) {
      const nextBalance = Math.max(0, Number(cardRow.current_balance || 0) + amountDelta)
      await supabase
        .from('credit_cards')
        .update({
          current_balance: nextBalance,
          updated_at: new Date().toISOString(),
        })
        .eq('id', oldPurchase.card_id)
    }
  }

  return updatedPurchase
}

export async function deleteCreditCardPurchase(purchase: CreditCardPurchase): Promise<void> {
  const supabase = requireSupabaseClient()

  const { error: delErr } = await supabase
    .from('credit_card_purchases')
    .delete()
    .eq('id', purchase.id)

  if (delErr) throw new Error(delErr.message)

  const { data: cardRow } = await supabase
    .from('credit_cards')
    .select('current_balance')
    .eq('id', purchase.card_id)
    .maybeSingle()

  if (cardRow) {
    const nextBalance = Math.max(
      0,
      Number(cardRow.current_balance || 0) - Number(purchase.total_amount || 0),
    )
    await supabase
      .from('credit_cards')
      .update({
        current_balance: nextBalance,
        updated_at: new Date().toISOString(),
      })
      .eq('id', purchase.card_id)
  }
}

// ==========================================
// 3. OBLIGACIONES DE PAGO
// ==========================================

export async function getUserObligations(
  userId: string,
  status?: Database['public']['Enums']['obligation_status'],
): Promise<PaymentObligation[]> {
  const supabase = requireSupabaseClient()
  let query = supabase
    .from('payment_obligations')
    .select('*')
    .eq('user_id', userId)
    .order('due_date', { ascending: true })

  if (status) {
    query = query.eq('status', status)
  }

  const { data, error } = await query
  if (error) throw new Error(error.message)
  return data || []
}

export async function createPaymentObligation(
  obligation: PaymentObligationInsert,
): Promise<PaymentObligation> {
  const supabase = requireSupabaseClient()
  const { data, error } = await supabase
    .from('payment_obligations')
    .insert(obligation)
    .select()
    .single()

  if (error) throw new Error(error.message)
  return data
}

export async function payObligation(
  payment: ObligationPaymentInsert,
  obligation: PaymentObligation,
): Promise<ObligationPayment> {
  const supabase = requireSupabaseClient()

  // 1. Insertar pago
  const { data, error } = await supabase
    .from('obligation_payments')
    .insert(payment)
    .select()
    .single()

  if (error) throw new Error(error.message)

  // 2. Actualizar estado de la obligación
  const newPaidAmount = obligation.paid_amount + payment.amount
  const isFullyPaid = newPaidAmount >= obligation.amount
  const newStatus: Database['public']['Enums']['obligation_status'] = isFullyPaid
    ? 'paid'
    : 'partial'

  await supabase
    .from('payment_obligations')
    .update({
      paid_amount: newPaidAmount,
      paid_at: isFullyPaid ? payment.payment_date || new Date().toISOString() : null,
      status: newStatus,
      updated_at: new Date().toISOString(),
    })
    .eq('id', obligation.id)

  return data
}

// ==========================================
// 4. OBLIGACIONES RECURRENTES
// ==========================================

export async function getUserRecurringObligations(userId: string): Promise<RecurringObligation[]> {
  const supabase = requireSupabaseClient()
  const { data, error } = await supabase
    .from('recurring_obligations')
    .select('*')
    .eq('user_id', userId)
    .order('next_due_date', { ascending: true })

  if (error) throw new Error(error.message)
  return data || []
}

export async function createRecurringObligation(
  rec: RecurringObligationInsert,
): Promise<RecurringObligation> {
  const supabase = requireSupabaseClient()
  const { data, error } = await supabase.from('recurring_obligations').insert(rec).select().single()

  if (error) throw new Error(error.message)
  return data
}

export async function updateRecurringObligation(
  id: string,
  updates: Database['public']['Tables']['recurring_obligations']['Update'],
): Promise<RecurringObligation> {
  const supabase = requireSupabaseClient()
  const { data, error } = await supabase
    .from('recurring_obligations')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single()

  if (error) throw new Error(error.message)
  return data
}

// ==========================================
// 5. REPORTES ANALÍTICOS (DATOS PARA GRÁFICOS)
// ==========================================

export interface MonthlyTrendData {
  month: string
  income: number
  expenses: number
  savings: number
}

export interface CategoryExpenseData {
  name: string
  amount: number
  color: string
}

export async function getFinancialReportsData(
  userId: string,
  year: number,
): Promise<{
  monthlyTrends: MonthlyTrendData[]
  categoryDistribution: CategoryExpenseData[]
}> {
  const supabase = requireSupabaseClient()

  // 1. Transacciones y compras con tarjeta del año seleccionado
  const startDate = `${year}-01-01`
  const endDate = `${year}-12-31`

  const [{ data: txs }, { data: cardPurchases }] = await Promise.all([
    supabase
      .from('financial_transactions')
      .select(
        'amount, transaction_type, transaction_date, is_transfer, category_id, related_card_purchase_id',
      )
      .eq('user_id', userId)
      .gte('transaction_date', startDate)
      .lte('transaction_date', endDate),
    supabase
      .from('credit_card_purchases')
      .select('id, total_amount, purchase_date, category_id')
      .eq('user_id', userId)
      .gte('purchase_date', startDate)
      .lte('purchase_date', endDate),
  ])

  const monthLabels = [
    'Ene',
    'Feb',
    'Mar',
    'Abr',
    'May',
    'Jun',
    'Jul',
    'Ago',
    'Sep',
    'Oct',
    'Nov',
    'Dic',
  ]

  const monthlyTrends: MonthlyTrendData[] = monthLabels.map((lbl) => ({
    month: lbl,
    income: 0,
    expenses: 0,
    savings: 0,
  }))

  const catMap = new Map<string, number>()
  const linkedCardPurchaseIds = new Set<string>()

  for (const t of txs || []) {
    if (t.related_card_purchase_id) {
      linkedCardPurchaseIds.add(t.related_card_purchase_id)
    }
    if (t.is_transfer) continue
    const tMonth = Number(t.transaction_date.slice(5, 7)) - 1
    if (tMonth < 0 || tMonth > 11) continue

    if (t.transaction_type === 'income') {
      monthlyTrends[tMonth].income += Number(t.amount)
    } else if (t.transaction_type === 'expense') {
      monthlyTrends[tMonth].expenses += Number(t.amount)

      if (t.category_id) {
        catMap.set(t.category_id, (catMap.get(t.category_id) || 0) + Number(t.amount))
      }
    }
  }

  for (const cp of cardPurchases || []) {
    if (linkedCardPurchaseIds.has(cp.id)) continue
    const pMonth = Number(cp.purchase_date.slice(5, 7)) - 1
    if (pMonth < 0 || pMonth > 11) continue

    const amount = Number(cp.total_amount)
    monthlyTrends[pMonth].expenses += amount
    if (cp.category_id) {
      catMap.set(cp.category_id, (catMap.get(cp.category_id) || 0) + amount)
    }
  }

  // Calcular savings proyectado
  monthlyTrends.forEach((m) => {
    m.savings = Math.max(0, m.income - m.expenses)
  })

  // Obtener nombres de categorías
  const catIds = Array.from(catMap.keys())
  let categoryDistribution: CategoryExpenseData[] = []

  if (catIds.length > 0) {
    const { data: cats } = await supabase
      .from('financial_categories')
      .select('id, name, color')
      .in('id', catIds)

    const colors = [
      '#3b82f6',
      '#10b981',
      '#f59e0b',
      '#ef4444',
      '#8b5cf6',
      '#ec4899',
      '#06b6d4',
      '#64748b',
    ]

    categoryDistribution = (cats || []).map((c, i) => ({
      name: c.name,
      amount: catMap.get(c.id) || 0,
      color: c.color || colors[i % colors.length],
    }))
  }

  return {
    monthlyTrends,
    categoryDistribution,
  }
}
