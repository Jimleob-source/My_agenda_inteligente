-- ==============================================================================
-- AGENDA INTELIGENTE — Bolsillos dentro de Cuentas Financieras (account_pockets)
-- Migración aditiva con RLS estricta y permisos explícitos para Data API
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.set_account_pockets_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TABLE IF NOT EXISTS public.account_pockets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  account_id uuid NOT NULL REFERENCES public.financial_accounts(id) ON DELETE CASCADE,
  name text NOT NULL,
  balance numeric(14,2) NOT NULL DEFAULT 0 CHECK (balance >= 0),
  target_amount numeric(14,2) CHECK (target_amount IS NULL OR target_amount >= 0),
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE TRIGGER trg_account_pockets_updated_at
BEFORE UPDATE ON public.account_pockets
FOR EACH ROW EXECUTE FUNCTION public.set_account_pockets_updated_at();

CREATE INDEX IF NOT EXISTS idx_account_pockets_user_account
  ON public.account_pockets(user_id, account_id);

-- Permisos explícitos para Data API
GRANT ALL ON TABLE public.account_pockets TO authenticated, service_role;

-- Row Level Security estricta (usuario dueño del bolsillo y de la cuenta padre)
ALTER TABLE public.account_pockets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "account_pockets_all" ON public.account_pockets;
CREATE POLICY "account_pockets_all" ON public.account_pockets
  FOR ALL
  TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1
      FROM public.financial_accounts fa
      WHERE fa.id = account_pockets.account_id
        AND fa.user_id = (SELECT auth.uid())
    )
  );
