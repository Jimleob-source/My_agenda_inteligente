import { format } from 'date-fns'
import { ArrowDownRight, ArrowUpRight, CalendarPlus, Loader2, Plus } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { useAuth } from '@/app/providers'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useCreateAssignment } from '@/features/agenda/hooks/use-assignments'
import {
  useCreateTransaction,
  useUserAccounts,
  useUserCategories,
} from '@/features/finance/hooks/use-finance'
import {
  useGoogleCalendarConnection,
  useSyncAssignment,
} from '@/features/google-calendar/hooks/use-gcal'

export type QuickCaptureTab = 'expense' | 'income' | 'assignment'

export interface QuickCaptureFormProps {
  defaultTab?: QuickCaptureTab
  onSaved?: () => void
}

export function QuickCaptureForm({ defaultTab = 'expense', onSaved }: QuickCaptureFormProps) {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState<QuickCaptureTab>(defaultTab)

  // Estado para finanzas (Gasto / Ingreso)
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  const [categoryId, setCategoryId] = useState('none')
  const [accountId, setAccountId] = useState('')
  const [txDate, setTxDate] = useState(() => format(new Date(), 'yyyy-MM-dd'))

  // Estado para agenda (Asignación)
  const [title, setTitle] = useState('')
  const [startDate, setStartDate] = useState(() => format(new Date(), 'yyyy-MM-dd'))
  const [startTime, setStartTime] = useState(() => format(new Date(), 'HH:mm'))
  const [location, setLocation] = useState('')
  const [syncToGcal, setSyncToGcal] = useState(true)

  const { data: categories = [] } = useUserCategories(user?.id)
  const { data: accounts = [] } = useUserAccounts(user?.id)
  const { data: gcalConnection } = useGoogleCalendarConnection(user?.id)

  const createTxMutation = useCreateTransaction()
  const createAssignmentMutation = useCreateAssignment()
  const syncGcalMutation = useSyncAssignment()

  const resolvedAccountId = accountId || accounts[0]?.id || ''
  const filteredCategories = categories.filter(
    (c) => c.transaction_type === (activeTab === 'income' ? 'income' : 'expense'),
  )

  const isSaving =
    createTxMutation.isPending || createAssignmentMutation.isPending || syncGcalMutation.isPending

  const handleTabChange = (nextTab: string) => {
    const tab = nextTab as QuickCaptureTab
    setActiveTab(tab)
    setCategoryId('none')
  }

  const saveFinanceRecord = async (keepOpen: boolean) => {
    if (!user) {
      toast.error('Debes iniciar sesión para registrar movimientos.')
      return
    }

    const parsedAmount = Number(amount)
    if (Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      toast.error('Ingresa un monto válido mayor a 0.')
      return
    }

    const trimmedDesc = description.trim()
    if (!trimmedDesc) {
      toast.error('Ingresa una descripción breve.')
      return
    }

    const txType = activeTab === 'income' ? 'income' : 'expense'

    try {
      await createTxMutation.mutateAsync({
        user_id: user.id,
        transaction_type: txType,
        description: trimmedDesc,
        amount: parsedAmount,
        transaction_date: txDate,
        category_id: categoryId !== 'none' ? categoryId : null,
        account_id: resolvedAccountId || null,
        is_transfer: false,
      })

      toast.success(txType === 'income' ? 'Ingreso registrado.' : 'Gasto registrado.')
      setAmount('')
      setDescription('')

      if (!keepOpen) {
        onSaved?.()
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error al guardar el movimiento.')
    }
  }

  const saveAssignmentRecord = async (keepOpen: boolean) => {
    if (!user) {
      toast.error('Debes iniciar sesión para crear asignaciones.')
      return
    }

    const trimmedTitle = title.trim()
    if (!trimmedTitle) {
      toast.error('Ingresa un título para la asignación.')
      return
    }

    const startAtIso = new Date(`${startDate}T${startTime || '09:00'}:00`).toISOString()

    try {
      const created = await createAssignmentMutation.mutateAsync({
        assignment: {
          title: trimmedTitle,
          location: location.trim() || null,
          start_at: startAtIso,
          status: 'confirmed',
          scope: 'personal',
          created_by: user.id,
          owner_id: user.id,
        },
        remindersMinutes: [30],
      })

      if (syncToGcal && gcalConnection?.is_active) {
        try {
          await syncGcalMutation.mutateAsync(created.id)
          toast.success('Asignación guardada y sincronizada con Google Calendar.')
        } catch (syncErr) {
          toast.warning(
            syncErr instanceof Error
              ? `Asignación guardada, pero falló Google Calendar: ${syncErr.message}`
              : 'Asignación guardada, pero no se pudo sincronizar con Google Calendar.',
          )
        }
      } else {
        toast.success('Asignación registrada en tu agenda.')
      }

      setTitle('')
      setLocation('')

      if (!keepOpen) {
        onSaved?.()
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error al guardar la asignación.')
    }
  }

  const handleSubmit = (e: React.FormEvent, keepOpen: boolean) => {
    e.preventDefault()
    if (activeTab === 'assignment') {
      void saveAssignmentRecord(keepOpen)
    } else {
      void saveFinanceRecord(keepOpen)
    }
  }

  return (
    <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
      <TabsList className="grid w-full grid-cols-3">
        <TabsTrigger value="expense" className="gap-1.5 text-xs sm:text-sm">
          <ArrowDownRight className="size-3.5 text-rose-500" />
          Gasto
        </TabsTrigger>
        <TabsTrigger value="income" className="gap-1.5 text-xs sm:text-sm">
          <ArrowUpRight className="size-3.5 text-emerald-500" />
          Ingreso
        </TabsTrigger>
        <TabsTrigger value="assignment" className="gap-1.5 text-xs sm:text-sm">
          <CalendarPlus className="size-3.5 text-primary" />
          Asignación
        </TabsTrigger>
      </TabsList>

      <form onSubmit={(e) => handleSubmit(e, false)} className="mt-4 space-y-4">
        <TabsContent value="expense" className="mt-0 space-y-3.5">
          <FinanceFields
            typeLabel="gasto"
            amount={amount}
            onAmountChange={setAmount}
            description={description}
            onDescriptionChange={setDescription}
            categoryId={categoryId}
            onCategoryChange={setCategoryId}
            accountId={resolvedAccountId}
            onAccountChange={setAccountId}
            date={txDate}
            onDateChange={setTxDate}
            categories={filteredCategories}
            accounts={accounts}
          />
        </TabsContent>

        <TabsContent value="income" className="mt-0 space-y-3.5">
          <FinanceFields
            typeLabel="ingreso"
            amount={amount}
            onAmountChange={setAmount}
            description={description}
            onDescriptionChange={setDescription}
            categoryId={categoryId}
            onCategoryChange={setCategoryId}
            accountId={resolvedAccountId}
            onAccountChange={setAccountId}
            date={txDate}
            onDateChange={setTxDate}
            categories={filteredCategories}
            accounts={accounts}
          />
        </TabsContent>

        <TabsContent value="assignment" className="mt-0 space-y-3.5">
          <div className="space-y-1.5">
            <Label htmlFor="quick-assignment-title">Título</Label>
            <Input
              id="quick-assignment-title"
              placeholder="Ej. Micrófonos, Reunión, Pago de servicio..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              autoFocus={activeTab === 'assignment'}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="quick-assignment-date">Fecha</Label>
              <Input
                id="quick-assignment-date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="quick-assignment-time">Hora</Label>
              <Input
                id="quick-assignment-time"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="quick-assignment-location">Lugar o enlace (opcional)</Label>
            <Input
              id="quick-assignment-location"
              placeholder="Ej. Congregación El Lago, Zoom..."
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </div>

          {gcalConnection?.is_active ? (
            <label className="flex cursor-pointer items-center gap-2 rounded-md border border-border bg-muted/30 px-3 py-2 text-xs text-foreground">
              <input
                type="checkbox"
                checked={syncToGcal}
                onChange={(e) => setSyncToGcal(e.target.checked)}
                className="size-4 accent-primary"
              />
              <span>Sincronizar automáticamente con Google Calendar</span>
            </label>
          ) : null}
        </TabsContent>

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            disabled={isSaving}
            onClick={(e) => handleSubmit(e, true)}
          >
            <Plus className="mr-1.5 size-4" />
            Guardar y otro
          </Button>
          <Button type="submit" disabled={isSaving}>
            {isSaving ? (
              <>
                <Loader2 className="mr-1.5 size-4 animate-spin" />
                Guardando...
              </>
            ) : (
              'Guardar'
            )}
          </Button>
        </div>
      </form>
    </Tabs>
  )
}

interface FinanceFieldsProps {
  typeLabel: 'gasto' | 'ingreso'
  amount: string
  onAmountChange: (val: string) => void
  description: string
  onDescriptionChange: (val: string) => void
  categoryId: string
  onCategoryChange: (val: string) => void
  accountId: string
  onAccountChange: (val: string) => void
  date: string
  onDateChange: (val: string) => void
  categories: { id: string; name: string }[]
  accounts: { id: string; name: string }[]
}

function FinanceFields({
  typeLabel,
  amount,
  onAmountChange,
  description,
  onDescriptionChange,
  categoryId,
  onCategoryChange,
  accountId,
  onAccountChange,
  date,
  onDateChange,
  categories,
  accounts,
}: FinanceFieldsProps) {
  return (
    <>
      <div className="space-y-1.5">
        <Label htmlFor={`quick-amount-${typeLabel}`}>Monto (COP)</Label>
        <Input
          id={`quick-amount-${typeLabel}`}
          type="number"
          inputMode="decimal"
          step="any"
          min="0"
          placeholder="0"
          value={amount}
          onChange={(e) => onAmountChange(e.target.value)}
          className="h-12 text-xl font-semibold"
          autoFocus
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={`quick-desc-${typeLabel}`}>Descripción</Label>
        <Input
          id={`quick-desc-${typeLabel}`}
          placeholder={
            typeLabel === 'gasto'
              ? 'Ej. Almuerzo, Transporte, Supermercado...'
              : 'Ej. Salario, Honorarios, Venta...'
          }
          value={description}
          onChange={(e) => onDescriptionChange(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>Categoría</Label>
          <Select value={categoryId} onValueChange={onCategoryChange}>
            <SelectTrigger>
              <SelectValue placeholder="Sin categoría" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Sin categoría</SelectItem>
              {categories.map((cat) => (
                <SelectItem key={cat.id} value={cat.id}>
                  {cat.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label>Cuenta</Label>
          <Select
            value={accountId || 'none'}
            onValueChange={(val) => onAccountChange(val === 'none' ? '' : val)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Sin cuenta" />
            </SelectTrigger>
            <SelectContent>
              {accounts.length === 0 ? (
                <SelectItem value="none">Sin cuenta</SelectItem>
              ) : (
                accounts.map((acc) => (
                  <SelectItem key={acc.id} value={acc.id}>
                    {acc.name}
                  </SelectItem>
                ))
              )}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={`quick-date-${typeLabel}`}>Fecha</Label>
        <Input
          id={`quick-date-${typeLabel}`}
          type="date"
          value={date}
          onChange={(e) => onDateChange(e.target.value)}
        />
      </div>
    </>
  )
}
