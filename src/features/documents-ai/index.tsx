import {
  Calendar,
  CheckCircle2,
  FileCheck,
  FileScan,
  Filter,
  Loader2,
  Sparkles,
  Trash2,
  UploadCloud,
  UserCheck,
} from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { useAuth } from '@/app/providers'
import { PageHeader } from '@/components/shared'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useUserOrganizations } from '@/features/organizations/hooks/use-organizations'
import { ROUTES } from '@/lib/constants'
import type { DocumentRow, ExtractedAssignmentItem } from './api/documents-api'
import {
  useConfirmAssignments,
  useDeleteDocument,
  useExtractDocument,
  useUploadDocument,
  useUserDocuments,
} from './hooks/use-documents'

export function DocumentsAiPage() {
  const { user } = useAuth()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [targetOrgId, setTargetOrgId] = useState<string>('personal')
  const [currentDocId, setCurrentDocId] = useState<string | null>(null)
  const [extractedItems, setExtractedItems] = useState<ExtractedAssignmentItem[]>([])
  const [isCompleted, setIsCompleted] = useState<boolean>(false)
  const [filterParticipant, setFilterParticipant] = useState<string>('all')
  const [docToDelete, setDocToDelete] = useState<DocumentRow | null>(null)

  const { data: userOrgs = [] } = useUserOrganizations(user?.id)
  const { data: documents = [], isLoading: loadingDocs } = useUserDocuments(user?.id)

  const uploadMutation = useUploadDocument()
  const extractMutation = useExtractDocument()
  const confirmMutation = useConfirmAssignments()
  const deleteMutation = useDeleteDocument()

  const isProcessing =
    uploadMutation.isPending || extractMutation.isPending || confirmMutation.isPending

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg', 'image/webp']

    if (!allowedTypes.includes(file.type)) {
      toast.error('Formato no soportado. Sube un archivo PDF o una imagen (JPG, PNG).')
      return
    }

    if (file.size > 20 * 1024 * 1024) {
      toast.error('El archivo excede el tamaño máximo permitido de 20MB.')
      return
    }

    setSelectedFile(file)
    setExtractedItems([])
    setIsCompleted(false)
  }

  const handleProcessDocument = async () => {
    if (!selectedFile || !user) return

    try {
      const orgId = targetOrgId === 'personal' ? null : targetOrgId

      // 1. Subir archivo a Supabase Storage y registrar en `documents`
      toast.loading('Subiendo documento a Storage seguro...', { id: 'doc-process' })
      const doc = await uploadMutation.mutateAsync({
        file: selectedFile,
        userId: user.id,
        organizationId: orgId,
      })
      setCurrentDocId(doc.id)

      // 2. Invocar Gemini a través de Edge Function
      toast.loading('Analizando documento y extrayendo actividades con Gemini...', {
        id: 'doc-process',
      })
      const result = await extractMutation.mutateAsync(doc.id)

      if (result.assignments.length === 0) {
        toast.info(
          'No se detectaron asignaciones en el documento. Puedes revisar el archivo o cargar otro.',
          {
            id: 'doc-process',
          },
        )
      } else {
        toast.success(
          `Se extrajeron ${result.assignments.length} asignaciones con éxito. Revisa y edita antes de confirmar.`,
          {
            id: 'doc-process',
          },
        )
      }

      setExtractedItems(result.assignments)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error al procesar el documento con IA.', {
        id: 'doc-process',
      })
    }
  }

  const handleItemChange = (
    id: string,
    field: keyof ExtractedAssignmentItem,
    value: string | boolean,
  ) => {
    setExtractedItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item)),
    )
  }

  const handleRemoveItem = (id: string) => {
    setExtractedItems((prev) => prev.filter((item) => item.id !== id))
  }

  // Lista única de responsables extraídos para el filtro
  const participantsList = useMemo(() => {
    const names = new Set<string>()
    extractedItems.forEach((item) => {
      const name = item.participant_name?.trim()
      if (name) names.add(name)
    })
    return Array.from(names).sort()
  }, [extractedItems])

  // Items filtrados según el responsable seleccionado
  const filteredItems = useMemo(() => {
    if (filterParticipant === 'all') return extractedItems
    if (filterParticipant === '__none__') {
      return extractedItems.filter((i) => !i.participant_name?.trim())
    }
    return extractedItems.filter((i) => i.participant_name?.trim() === filterParticipant)
  }, [extractedItems, filterParticipant])

  // Estado del checkbox maestro en el header
  const allFilteredSelected =
    filteredItems.length > 0 && filteredItems.every((item) => item.selected)
  const someFilteredSelected = filteredItems.some((item) => item.selected) && !allFilteredSelected

  // Marcar todos / Desmarcar todos (aplica sobre los visibles filtrados o sobre todos)
  const handleToggleSelectAll = (checked: boolean) => {
    const idsToToggle = new Set(filteredItems.map((i) => i.id))
    setExtractedItems((prev) =>
      prev.map((item) => (idsToToggle.has(item.id) ? { ...item, selected: checked } : item)),
    )
  }

  const handleConfirmAll = async () => {
    if (!user || !currentDocId) return

    try {
      const orgId = targetOrgId === 'personal' ? null : targetOrgId
      const count = await confirmMutation.mutateAsync({
        items: extractedItems,
        userId: user.id,
        documentId: currentDocId,
        organizationId: orgId,
      })

      toast.success(`${count} asignaciones confirmadas y guardadas en tu agenda.`)
      setIsCompleted(true)
      setSelectedFile(null)
      if (fileInputRef.current) fileInputRef.current.value = ''
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudieron confirmar las asignaciones.')
    }
  }

  const handleConfirmDeleteDocument = async () => {
    if (!docToDelete) return

    try {
      await deleteMutation.mutateAsync(docToDelete)
      toast.success('Documento eliminado correctamente')
      // Si el documento eliminado es el que se estaba visualizando, resetear vista
      if (currentDocId === docToDelete.id) {
        setCurrentDocId(null)
        setExtractedItems([])
        setIsCompleted(false)
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error desconocido al eliminar el documento'
      toast.error(msg)
    } finally {
      setDocToDelete(null)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Importador Inteligente de Documentos (IA)"
        description="Sube cronogramas en PDF o fotografías de documentos para extraer asignaciones automáticamente con Gemini y aprobarlas antes de guardar."
        badge={
          <Badge variant="secondary" className="gap-1.5 font-normal">
            <Sparkles className="size-3 text-primary" />
            Gemini Flash
          </Badge>
        }
      />

      {/* Panel de Carga y Configuración */}
      <Card className="border-dashed border-2">
        <CardContent className="p-6">
          <div className="flex flex-col items-center justify-center text-center space-y-4">
            <div className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
              <UploadCloud className="size-6" />
            </div>

            <div className="space-y-1">
              <h3 className="text-base font-semibold text-foreground">
                Selecciona un PDF o fotografía móvil
              </h3>
              <p className="text-xs text-muted-foreground max-w-sm">
                Formatos soportados: PDF, JPG, PNG. Reconoce tablas, listas de actividades y
                horarios.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 w-full max-w-md">
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.webp"
                onChange={handleFileSelect}
                className="hidden"
                id="document-upload-input"
              />

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={isProcessing}
              >
                <FileScan className="mr-1.5 size-4" />
                {selectedFile ? selectedFile.name : 'Buscar archivo...'}
              </Button>

              <Select value={targetOrgId} onValueChange={setTargetOrgId} disabled={isProcessing}>
                <SelectTrigger className="w-48 text-xs h-9">
                  <SelectValue placeholder="Destino de agenda" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="personal">Agenda Personal</SelectItem>
                  {userOrgs.map((org) => (
                    <SelectItem key={org.id} value={org.id}>
                      {org.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Button
                type="button"
                size="sm"
                onClick={handleProcessDocument}
                disabled={!selectedFile || isProcessing}
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="mr-1.5 size-4 animate-spin" />
                    Extrayendo...
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-1.5 size-4" />
                    Procesar con IA
                  </>
                )}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Alerta de Éxito de Confirmación */}
      {isCompleted ? (
        <div className="flex items-center justify-between rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-emerald-800 dark:text-emerald-300">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="size-5 shrink-0" />
            <span>¡Asignaciones aprobadas y sincronizadas exitosamente en tu agenda!</span>
          </div>
          <Button asChild size="sm" variant="outline" className="h-8">
            <Link to={ROUTES.ORGANIZATION.AGENDA}>
              <Calendar className="mr-1.5 size-3.5" />
              Ver en Mi Agenda
            </Link>
          </Button>
        </div>
      ) : null}

      {/* Tabla Editable de Asignaciones Extraídas (Revisión obligatoria previa a guardar) */}
      {extractedItems.length > 0 && !isCompleted ? (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <FileCheck className="size-4 text-primary" />
                Revisión de actividades detectadas ({extractedItems.length})
              </h2>
              <p className="text-xs text-muted-foreground">
                Ningún evento se guarda sin tu aprobación. Puedes corregir títulos, fechas y horas
                antes de confirmar.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Filtro por Responsable */}
              <div className="flex items-center gap-1.5">
                <Filter className="size-3.5 text-muted-foreground" />
                <Select value={filterParticipant} onValueChange={setFilterParticipant}>
                  <SelectTrigger className="h-8 w-44 text-xs">
                    <SelectValue placeholder="Filtrar responsable" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">
                      Todos los responsables ({extractedItems.length})
                    </SelectItem>
                    {participantsList.map((name) => {
                      const count = extractedItems.filter(
                        (i) => i.participant_name?.trim() === name,
                      ).length
                      return (
                        <SelectItem key={name} value={name}>
                          {name} ({count})
                        </SelectItem>
                      )
                    })}
                    {extractedItems.some((i) => !i.participant_name?.trim()) && (
                      <SelectItem value="__none__">Sin responsable asignado</SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>

              {/* Botón rápido Marcar / Desmarcar */}
              <Button
                variant="outline"
                size="sm"
                className="h-8 text-xs"
                onClick={() => handleToggleSelectAll(!allFilteredSelected)}
              >
                <UserCheck className="mr-1.5 size-3.5" />
                {allFilteredSelected ? 'Desmarcar todos' : 'Marcar todos'}
              </Button>

              <Button
                size="sm"
                className="h-8 text-xs"
                onClick={handleConfirmAll}
                disabled={isProcessing}
              >
                {confirmMutation.isPending ? (
                  <>
                    <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                    Guardando...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="mr-1.5 size-3.5" />
                    Confirmar ({extractedItems.filter((i) => i.selected).length})
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* Resumen de selección cuando hay filtros */}
          {filterParticipant !== 'all' && (
            <div className="flex items-center justify-between rounded-md bg-muted/40 px-3 py-1.5 text-xs text-muted-foreground">
              <span>
                Mostrando {filteredItems.length} de {extractedItems.length} asignaciones
                {filterParticipant === '__none__'
                  ? ' sin responsable'
                  : ` para "${filterParticipant}"`}
              </span>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 text-xs px-2 text-primary hover:underline"
                onClick={() => setFilterParticipant('all')}
              >
                Quitar filtro
              </Button>
            </div>
          )}

          <div className="rounded-md border border-border bg-card overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12 text-center">
                    <input
                      type="checkbox"
                      checked={allFilteredSelected}
                      ref={(el) => {
                        if (el) el.indeterminate = someFilteredSelected
                      }}
                      onChange={(e) => handleToggleSelectAll(e.target.checked)}
                      className="size-4 rounded border-border text-primary cursor-pointer"
                      title={allFilteredSelected ? 'Desmarcar todos' : 'Marcar todos'}
                      aria-label="Marcar o desmarcar todos"
                    />
                  </TableHead>
                  <TableHead>Título / Actividad</TableHead>
                  <TableHead className="w-36">Fecha</TableHead>
                  <TableHead className="w-24">Inicio</TableHead>
                  <TableHead className="w-24">Fin</TableHead>
                  <TableHead>Lugar</TableHead>
                  <TableHead>Responsable</TableHead>
                  <TableHead className="w-12 text-center"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredItems.map((item) => (
                  <TableRow key={item.id} className={!item.selected ? 'opacity-40' : ''}>
                    <TableCell className="text-center">
                      <input
                        type="checkbox"
                        checked={item.selected}
                        onChange={(e) => handleItemChange(item.id, 'selected', e.target.checked)}
                        className="size-4 rounded border-border text-primary cursor-pointer"
                        aria-label={`Incluir ${item.title}`}
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        value={item.title}
                        onChange={(e) => handleItemChange(item.id, 'title', e.target.value)}
                        className="h-8 text-xs"
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        type="date"
                        value={item.start_date}
                        onChange={(e) => handleItemChange(item.id, 'start_date', e.target.value)}
                        className="h-8 text-xs"
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        type="time"
                        value={item.start_time}
                        onChange={(e) => handleItemChange(item.id, 'start_time', e.target.value)}
                        className="h-8 text-xs"
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        type="time"
                        value={item.end_time || ''}
                        onChange={(e) => handleItemChange(item.id, 'end_time', e.target.value)}
                        className="h-8 text-xs"
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        value={item.location || ''}
                        onChange={(e) => handleItemChange(item.id, 'location', e.target.value)}
                        placeholder="Lugar / Enlace"
                        className="h-8 text-xs"
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        value={item.participant_name || ''}
                        onChange={(e) =>
                          handleItemChange(item.id, 'participant_name', e.target.value)
                        }
                        placeholder="Asignado a..."
                        className="h-8 text-xs"
                      />
                    </TableCell>
                    <TableCell className="text-center">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-7 text-muted-foreground hover:text-destructive"
                        onClick={() => handleRemoveItem(item.id)}
                        aria-label="Eliminar fila"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      ) : null}

      {/* Historial de Documentos Subidos */}
      <div className="space-y-3 pt-4 border-t border-border">
        <h3 className="text-sm font-semibold text-foreground">
          Documentos procesados recientemente
        </h3>

        {loadingDocs ? (
          <div className="space-y-2">
            <div className="h-10 bg-muted/20 animate-pulse rounded" />
            <div className="h-10 bg-muted/20 animate-pulse rounded" />
          </div>
        ) : documents.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            Aún no has subido documentos a la plataforma.
          </p>
        ) : (
          <div className="rounded-md border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nombre del archivo</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Fecha</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="w-[60px] text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {documents.map((d) => (
                  <TableRow key={d.id}>
                    <TableCell className="font-medium text-xs flex items-center gap-2">
                      <FileCheck className="size-3.5 text-muted-foreground" />
                      {d.file_name}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">{d.mime_type}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {new Date(d.created_at).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-[10px]">
                        {d.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-7 text-muted-foreground hover:text-destructive"
                        title="Eliminar documento"
                        aria-label="Eliminar documento"
                        disabled={deleteMutation.isPending}
                        onClick={() => setDocToDelete(d)}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      {/* Diálogo de Confirmación para Eliminar Documento */}
      <AlertDialog open={Boolean(docToDelete)} onOpenChange={(open) => !open && setDocToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar documento?</AlertDialogTitle>
            <AlertDialogDescription>
              Se eliminará el documento{' '}
              <span className="font-medium text-foreground">{docToDelete?.file_name}</span> del
              almacenamiento y su registro. Las asignaciones que ya fueron guardadas en tu agenda se
              conservarán.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteMutation.isPending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteMutation.isPending}
              onClick={(e) => {
                e.preventDefault()
                handleConfirmDeleteDocument()
              }}
            >
              {deleteMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Eliminando...
                </>
              ) : (
                'Eliminar'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
