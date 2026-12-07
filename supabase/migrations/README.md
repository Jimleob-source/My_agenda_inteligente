# Migraciones de Base de Datos (`agenda`)

## Reglas obligatorias antes de ejecutar migraciones

1. **Confirmar `project_ref`:** No ejecutar `supabase link` ni `supabase db push` hasta confirmar el identificador exacto del proyecto `agenda`.
2. **Inspeccionar esquema existente:** El proyecto `agenda` ya posee **25 tablas con RLS habilitado**. Antes de escribir cualquier migración, extraer el esquema real (`supabase db pull`) y auditar tablas, índices, restricciones y políticas RLS.
3. **Cero migraciones destructivas:** Prohibido eliminar tablas, columnas o datos existentes, o reemplazar políticas RLS sin documentar el impacto.
4. **Migraciones incrementales:** Crear únicamente migraciones aditivas mediante `supabase migration new <nombre_descriptivo>`.
