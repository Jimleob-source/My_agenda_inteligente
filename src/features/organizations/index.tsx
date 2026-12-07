import { Building2, Plus, Shield, Users } from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '@/app/providers'
import { EmptyState, PageHeader } from '@/components/shared'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import type { OrganizationWithRole } from './api/organizations-api'
import { MembersDialog } from './components/members-dialog'
import { OrganizationDialog } from './components/organization-dialog'
import { useUserOrganizations } from './hooks/use-organizations'

const ROLE_DISPLAY: Record<
  string,
  { label: string; variant: 'default' | 'secondary' | 'outline' }
> = {
  owner: { label: 'Owner', variant: 'default' },
  admin: { label: 'Admin', variant: 'secondary' },
  editor: { label: 'Editor', variant: 'outline' },
  member: { label: 'Member', variant: 'outline' },
  viewer: { label: 'Viewer', variant: 'outline' },
}

export function OrganizationsPage() {
  const { user } = useAuth()
  const [orgDialogOpen, setOrgDialogOpen] = useState(false)
  const [orgToEdit, setOrgToEdit] = useState<OrganizationWithRole | null>(null)
  const [membersOrg, setMembersOrg] = useState<OrganizationWithRole | null>(null)

  const { data: organizations = [], isLoading, error } = useUserOrganizations(user?.id)

  const handleOpenCreate = () => {
    setOrgToEdit(null)
    setOrgDialogOpen(true)
  }

  const handleOpenEdit = (org: OrganizationWithRole) => {
    setOrgToEdit(org)
    setOrgDialogOpen(true)
  }

  const handleOpenMembers = (org: OrganizationWithRole) => {
    setMembersOrg(org)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Organizaciones y Equipos"
        description="Gestiona tus espacios de trabajo colaborativos, miembros e invitaciones con permisos RLS."
        actions={
          <Button onClick={handleOpenCreate} size="sm">
            <Plus className="mr-1.5 size-4" />
            Nueva organización
          </Button>
        }
      />

      {/* Lista de Organizaciones */}
      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      ) : error ? (
        <EmptyState
          icon={Building2}
          title="Error al cargar organizaciones"
          description={error instanceof Error ? error.message : 'No se pudo consultar el servidor.'}
        />
      ) : organizations.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No perteneces a ninguna organización"
          description="Crea tu primer espacio compartido para coordinar actividades y asignaciones con tu equipo."
          action={
            <Button onClick={handleOpenCreate} size="sm">
              <Plus className="mr-1.5 size-4" />
              Crear organización
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {organizations.map((org) => {
            const roleInfo = org.my_role ? ROLE_DISPLAY[org.my_role] : null

            return (
              <Card key={org.id} className="transition-shadow hover:shadow-md">
                <CardContent className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                        <Building2 className="size-4" />
                      </div>
                      <h3 className="font-semibold text-sm text-foreground line-clamp-1">
                        {org.name}
                      </h3>
                    </div>
                    {roleInfo ? (
                      <Badge variant={roleInfo.variant} className="text-[10px]">
                        <Shield className="mr-1 size-3" />
                        {roleInfo.label}
                      </Badge>
                    ) : null}
                  </div>

                  <p className="text-xs text-muted-foreground line-clamp-2 min-h-8">
                    {org.description || 'Sin descripción adicional proporcionada.'}
                  </p>

                  <div className="flex items-center justify-between border-t border-border pt-3">
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-xs h-8"
                      onClick={() => handleOpenMembers(org)}
                    >
                      <Users className="mr-1.5 size-3.5" />
                      Integrantes
                    </Button>

                    {org.my_role === 'owner' || org.my_role === 'admin' ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-xs h-8"
                        onClick={() => handleOpenEdit(org)}
                      >
                        Configurar
                      </Button>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Modal para Crear / Editar Organización */}
      <OrganizationDialog
        open={orgDialogOpen}
        onOpenChange={setOrgDialogOpen}
        orgToEdit={orgToEdit}
      />

      {/* Modal para Administrar Integrantes y Roles */}
      <MembersDialog
        open={Boolean(membersOrg)}
        onOpenChange={(o) => !o && setMembersOrg(null)}
        organization={membersOrg}
      />
    </div>
  )
}
