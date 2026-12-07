import { Loader2, Shield, Trash2, UserPlus, Users } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { OrgRole, OrganizationWithRole } from '../api/organizations-api'
import {
  useAddOrganizationMember,
  useOrganizationMembers,
  useRemoveOrganizationMember,
  useUpdateMemberRole,
} from '../hooks/use-organizations'

export interface MembersDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  organization: OrganizationWithRole | null
}

const ROLE_LABELS: Record<OrgRole, string> = {
  owner: 'Owner (Propietario)',
  admin: 'Admin (Administrador)',
  editor: 'Editor',
  member: 'Member (Miembro)',
  viewer: 'Viewer (Lector)',
}

export function MembersDialog({ open, onOpenChange, organization }: MembersDialogProps) {
  const [newUserId, setNewUserId] = useState('')
  const [newRole, setNewRole] = useState<OrgRole>('member')

  const { data: members = [], isLoading } = useOrganizationMembers(organization?.id)
  const addMutation = useAddOrganizationMember()
  const updateRoleMutation = useUpdateMemberRole()
  const removeMutation = useRemoveOrganizationMember()

  const canManageMembers = organization?.my_role === 'owner' || organization?.my_role === 'admin'

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!organization || !newUserId.trim()) return

    try {
      await addMutation.mutateAsync({
        orgId: organization.id,
        userId: newUserId.trim(),
        role: newRole,
      })
      toast.success('Miembro añadido con éxito.')
      setNewUserId('')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo agregar al miembro.')
    }
  }

  const handleRoleChange = async (memberId: string, role: OrgRole) => {
    if (!organization) return
    try {
      await updateRoleMutation.mutateAsync({
        memberId,
        role,
        orgId: organization.id,
      })
      toast.success('Rol actualizado con éxito.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo actualizar el rol.')
    }
  }

  const handleRemoveMember = async (memberId: string) => {
    if (!organization) return
    try {
      await removeMutation.mutateAsync({
        memberId,
        orgId: organization.id,
      })
      toast.success('Miembro eliminado de la organización.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo remover al miembro.')
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="size-5 text-primary" />
            Integrantes de {organization?.name}
          </DialogTitle>
          <DialogDescription>
            Gestiona los miembros del equipo y sus niveles de acceso (Owner, Admin, Editor, Member,
            Viewer).
          </DialogDescription>
        </DialogHeader>

        {/* Formulario para añadir miembro (solo admin u owner) */}
        {canManageMembers ? (
          <form
            onSubmit={handleAddMember}
            className="flex gap-2 rounded-lg border border-border bg-muted/20 p-3"
          >
            <Input
              placeholder="ID de usuario en Supabase (UUID)..."
              value={newUserId}
              onChange={(e) => setNewUserId(e.target.value)}
              className="text-xs"
              required
            />
            <Select value={newRole} onValueChange={(v) => setNewRole(v as OrgRole)}>
              <SelectTrigger className="w-36 text-xs">
                <SelectValue placeholder="Rol" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="admin">Admin</SelectItem>
                <SelectItem value="editor">Editor</SelectItem>
                <SelectItem value="member">Miembro</SelectItem>
                <SelectItem value="viewer">Lector</SelectItem>
              </SelectContent>
            </Select>
            <Button type="submit" size="sm" disabled={addMutation.isPending} className="shrink-0">
              {addMutation.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <>
                  <UserPlus className="mr-1.5 size-4" />
                  Agregar
                </>
              )}
            </Button>
          </form>
        ) : null}

        {/* Lista de miembros */}
        {isLoading ? (
          <div className="space-y-2 py-4">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
          </div>
        ) : (
          <div className="max-h-72 overflow-y-auto rounded-md border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Usuario</TableHead>
                  <TableHead>Rol</TableHead>
                  {canManageMembers ? (
                    <TableHead className="w-12 text-right">Acción</TableHead>
                  ) : null}
                </TableRow>
              </TableHeader>
              <TableBody>
                {members.map((m) => (
                  <TableRow key={m.id}>
                    <TableCell className="font-medium text-xs">
                      {m.profile?.full_name || m.user_id}
                    </TableCell>
                    <TableCell>
                      {canManageMembers && m.role !== 'owner' ? (
                        <Select
                          value={m.role}
                          onValueChange={(val) => handleRoleChange(m.id, val as OrgRole)}
                        >
                          <SelectTrigger className="h-7 w-32 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="admin">Admin</SelectItem>
                            <SelectItem value="editor">Editor</SelectItem>
                            <SelectItem value="member">Miembro</SelectItem>
                            <SelectItem value="viewer">Lector</SelectItem>
                          </SelectContent>
                        </Select>
                      ) : (
                        <Badge
                          variant={m.role === 'owner' ? 'default' : 'secondary'}
                          className="text-[10px]"
                        >
                          <Shield className="mr-1 size-3" />
                          {ROLE_LABELS[m.role]}
                        </Badge>
                      )}
                    </TableCell>
                    {canManageMembers ? (
                      <TableCell className="text-right">
                        {m.role !== 'owner' ? (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-7 text-muted-foreground hover:text-destructive"
                            onClick={() => handleRemoveMember(m.id)}
                            aria-label="Remover miembro"
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        ) : null}
                      </TableCell>
                    ) : null}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
