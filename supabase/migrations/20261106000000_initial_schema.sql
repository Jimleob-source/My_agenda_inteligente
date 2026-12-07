-- ==============================================================================
-- AGENDA INTELIGENTE — Esquema Inicial Completo (25 Tablas, Enums, Funciones y RLS)
-- Reconstruido a partir de src/lib/supabase/types.ts, APIs del cliente y Edge Functions
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. ENUMS
-- ------------------------------------------------------------------------------
DO $$ BEGIN
  CREATE TYPE public.assignment_scope AS ENUM ('personal', 'organization');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.assignment_status AS ENUM ('pending', 'confirmed', 'completed', 'cancelled');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.document_status AS ENUM ('uploaded', 'processing', 'completed', 'failed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.extraction_status AS ENUM ('pending', 'processing', 'review', 'completed', 'failed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.financial_transaction_type AS ENUM ('income', 'expense');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.obligation_status AS ENUM ('pending', 'partial', 'paid', 'overdue', 'cancelled');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.org_role AS ENUM ('owner', 'admin', 'editor', 'member', 'viewer');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.recurrence_frequency AS ENUM ('weekly', 'biweekly', 'monthly', 'quarterly', 'yearly');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.sync_status AS ENUM ('pending', 'synced', 'failed', 'deleted');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ------------------------------------------------------------------------------
-- 2. UTILIDADES Y TRIGGERS GENERALES (updated_at)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ------------------------------------------------------------------------------
-- 3. TABLAS NÚCLEO: PERFILES Y ORGANIZACIONES
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  avatar_url text,
  currency text NOT NULL DEFAULT 'COP',
  timezone text NOT NULL DEFAULT 'America/Bogota',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE TRIGGER trg_profiles_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Trigger para crear perfil automáticamente cuando se registra un usuario en Supabase Auth
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, avatar_url)
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data ->> 'full_name',
    NEW.raw_user_meta_data ->> 'avatar_url'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE TABLE IF NOT EXISTS public.organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE TRIGGER trg_organizations_updated_at
BEFORE UPDATE ON public.organizations
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.organization_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.org_role NOT NULL DEFAULT 'member',
  joined_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT organization_members_organization_id_fkey
    FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON DELETE CASCADE,
  CONSTRAINT organization_members_org_user_unique
    UNIQUE (organization_id, user_id)
);

-- ------------------------------------------------------------------------------
-- 4. TABLAS DE DOCUMENTOS IA Y AGENDA
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  file_name text NOT NULL,
  file_size bigint,
  mime_type text NOT NULL,
  storage_path text NOT NULL,
  extracted_text text,
  status public.document_status NOT NULL DEFAULT 'uploaded',
  organization_id uuid,
  uploaded_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT documents_organization_id_fkey
    FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON DELETE SET NULL
);

CREATE OR REPLACE TRIGGER trg_documents_updated_at
BEFORE UPDATE ON public.documents
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.extraction_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id uuid NOT NULL,
  requested_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  provider text NOT NULL DEFAULT 'gemini-3.5-flash',
  status public.extraction_status NOT NULL DEFAULT 'pending',
  confidence numeric(5,4),
  extracted_data jsonb,
  error_message text,
  processed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT extraction_jobs_document_id_fkey
    FOREIGN KEY (document_id) REFERENCES public.documents(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS public.assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  location text,
  start_at timestamptz NOT NULL,
  end_at timestamptz,
  all_day boolean NOT NULL DEFAULT false,
  scope public.assignment_scope NOT NULL DEFAULT 'personal',
  status public.assignment_status NOT NULL DEFAULT 'pending',
  ai_extracted boolean NOT NULL DEFAULT false,
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  owner_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  organization_id uuid,
  source_document_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT assignments_organization_id_fkey
    FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON DELETE CASCADE,
  CONSTRAINT assignments_source_document_id_fkey
    FOREIGN KEY (source_document_id) REFERENCES public.documents(id) ON DELETE SET NULL
);

CREATE OR REPLACE TRIGGER trg_assignments_updated_at
BEFORE UPDATE ON public.assignments
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.assignment_participants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id uuid NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  participant_name text,
  is_responsible boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT assignment_participants_assignment_id_fkey
    FOREIGN KEY (assignment_id) REFERENCES public.assignments(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS public.assignment_reminders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id uuid NOT NULL,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  minutes_before integer NOT NULL,
  enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT assignment_reminders_assignment_id_fkey
    FOREIGN KEY (assignment_id) REFERENCES public.assignments(id) ON DELETE CASCADE
);

-- ------------------------------------------------------------------------------
-- 5. TABLAS DE GOOGLE CALENDAR Y SINCRONIZACIÓN
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.calendar_connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  provider text NOT NULL DEFAULT 'google',
  calendar_id text NOT NULL DEFAULT 'primary',
  google_email text,
  is_active boolean NOT NULL DEFAULT true,
  access_secret_ref text,
  refresh_secret_ref text,
  token_expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT calendar_connections_user_provider_cal_unique
    UNIQUE (user_id, provider, calendar_id)
);

CREATE OR REPLACE TRIGGER trg_calendar_connections_updated_at
BEFORE UPDATE ON public.calendar_connections
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.calendar_syncs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id uuid NOT NULL,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  connection_id uuid,
  external_event_id text,
  status public.sync_status NOT NULL DEFAULT 'pending',
  error_message text,
  last_synced_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT calendar_syncs_assignment_id_fkey
    FOREIGN KEY (assignment_id) REFERENCES public.assignments(id) ON DELETE CASCADE,
  CONSTRAINT calendar_syncs_connection_id_fkey
    FOREIGN KEY (connection_id) REFERENCES public.calendar_connections(id) ON DELETE SET NULL,
  CONSTRAINT calendar_syncs_assignment_user_conn_unique
    UNIQUE (assignment_id, user_id, connection_id)
);

CREATE OR REPLACE TRIGGER trg_calendar_syncs_updated_at
BEFORE UPDATE ON public.calendar_syncs
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ------------------------------------------------------------------------------
-- 6. TABLAS DE FINANZAS PERSONALES, TARJETAS, DEUDAS Y OBLIGACIONES
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.financial_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  account_type text NOT NULL,
  institution text,
  currency text NOT NULL DEFAULT 'COP',
  initial_balance numeric(14,2) NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE TRIGGER trg_financial_accounts_updated_at
BEFORE UPDATE ON public.financial_accounts
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.financial_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  transaction_type public.financial_transaction_type NOT NULL,
  color text,
  icon text,
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.credit_cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  institution text,
  last_four text,
  credit_limit numeric(14,2),
  current_balance numeric(14,2) NOT NULL DEFAULT 0,
  interest_rate numeric(6,3),
  cutoff_day integer,
  payment_day integer,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE TRIGGER trg_credit_cards_updated_at
BEFORE UPDATE ON public.credit_cards
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.credit_card_purchases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  card_id uuid NOT NULL,
  category_id uuid,
  description text NOT NULL,
  total_amount numeric(14,2) NOT NULL,
  installments integer NOT NULL DEFAULT 1,
  purchase_date date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT credit_card_purchases_card_id_fkey
    FOREIGN KEY (card_id) REFERENCES public.credit_cards(id) ON DELETE CASCADE,
  CONSTRAINT credit_card_purchases_category_id_fkey
    FOREIGN KEY (category_id) REFERENCES public.financial_categories(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS public.credit_card_installments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  purchase_id uuid NOT NULL,
  installment_number integer NOT NULL,
  amount numeric(14,2) NOT NULL,
  due_date date NOT NULL,
  paid boolean NOT NULL DEFAULT false,
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT credit_card_installments_purchase_id_fkey
    FOREIGN KEY (purchase_id) REFERENCES public.credit_card_purchases(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS public.debts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  debt_type text NOT NULL,
  institution text,
  original_amount numeric(14,2) NOT NULL,
  current_balance numeric(14,2) NOT NULL,
  interest_rate numeric(6,3),
  monthly_payment numeric(14,2),
  payment_day integer,
  total_installments integer,
  remaining_installments integer,
  start_date date,
  end_date date,
  notes text,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE TRIGGER trg_debts_updated_at
BEFORE UPDATE ON public.debts
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.debt_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  debt_id uuid NOT NULL,
  amount numeric(14,2) NOT NULL,
  principal_amount numeric(14,2),
  interest_amount numeric(14,2),
  paid_at timestamptz NOT NULL DEFAULT now(),
  reference text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT debt_payments_debt_id_fkey
    FOREIGN KEY (debt_id) REFERENCES public.debts(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS public.recurring_obligations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category_id uuid,
  name text NOT NULL,
  description text,
  amount numeric(14,2) NOT NULL,
  frequency public.recurrence_frequency NOT NULL,
  first_due_date date NOT NULL,
  next_due_date date NOT NULL,
  end_date date,
  auto_generate boolean NOT NULL DEFAULT true,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT recurring_obligations_category_id_fkey
    FOREIGN KEY (category_id) REFERENCES public.financial_categories(id) ON DELETE SET NULL
);

CREATE OR REPLACE TRIGGER trg_recurring_obligations_updated_at
BEFORE UPDATE ON public.recurring_obligations
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.payment_obligations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  card_id uuid,
  debt_id uuid,
  recurring_obligation_id uuid,
  name text NOT NULL,
  amount numeric(14,2) NOT NULL,
  paid_amount numeric(14,2) NOT NULL DEFAULT 0,
  due_date date NOT NULL,
  paid_at timestamptz,
  status public.obligation_status NOT NULL DEFAULT 'pending',
  occurrence_key text UNIQUE,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT payment_obligations_card_id_fkey
    FOREIGN KEY (card_id) REFERENCES public.credit_cards(id) ON DELETE SET NULL,
  CONSTRAINT payment_obligations_debt_id_fkey
    FOREIGN KEY (debt_id) REFERENCES public.debts(id) ON DELETE SET NULL,
  CONSTRAINT payment_obligations_recurring_obligation_id_fkey
    FOREIGN KEY (recurring_obligation_id) REFERENCES public.recurring_obligations(id) ON DELETE SET NULL
);

CREATE OR REPLACE TRIGGER trg_payment_obligations_updated_at
BEFORE UPDATE ON public.payment_obligations
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.financial_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  account_id uuid,
  category_id uuid,
  related_card_purchase_id uuid,
  related_obligation_id uuid,
  description text NOT NULL,
  amount numeric(14,2) NOT NULL,
  transaction_type public.financial_transaction_type NOT NULL,
  transaction_date date NOT NULL,
  is_transfer boolean NOT NULL DEFAULT false,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT financial_transactions_account_id_fkey
    FOREIGN KEY (account_id) REFERENCES public.financial_accounts(id) ON DELETE SET NULL,
  CONSTRAINT financial_transactions_category_id_fkey
    FOREIGN KEY (category_id) REFERENCES public.financial_categories(id) ON DELETE SET NULL,
  CONSTRAINT financial_transactions_related_card_purchase_id_fkey
    FOREIGN KEY (related_card_purchase_id) REFERENCES public.credit_card_purchases(id) ON DELETE SET NULL,
  CONSTRAINT financial_transactions_related_obligation_id_fkey
    FOREIGN KEY (related_obligation_id) REFERENCES public.payment_obligations(id) ON DELETE SET NULL
);

CREATE OR REPLACE TRIGGER trg_financial_transactions_updated_at
BEFORE UPDATE ON public.financial_transactions
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.obligation_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  obligation_id uuid NOT NULL,
  transaction_id uuid,
  amount numeric(14,2) NOT NULL,
  payment_date timestamptz NOT NULL DEFAULT now(),
  receipt_path text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT obligation_payments_obligation_id_fkey
    FOREIGN KEY (obligation_id) REFERENCES public.payment_obligations(id) ON DELETE CASCADE,
  CONSTRAINT obligation_payments_transaction_id_fkey
    FOREIGN KEY (transaction_id) REFERENCES public.financial_transactions(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS public.monthly_budgets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  month text NOT NULL,
  name text NOT NULL,
  total_amount numeric(14,2) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT monthly_budgets_user_month_unique UNIQUE (user_id, month)
);

CREATE OR REPLACE TRIGGER trg_monthly_budgets_updated_at
BEFORE UPDATE ON public.monthly_budgets
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.budget_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  budget_id uuid NOT NULL,
  category_id uuid NOT NULL,
  allocated_amount numeric(14,2) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT budget_categories_budget_id_fkey
    FOREIGN KEY (budget_id) REFERENCES public.monthly_budgets(id) ON DELETE CASCADE,
  CONSTRAINT budget_categories_category_id_fkey
    FOREIGN KEY (category_id) REFERENCES public.financial_categories(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS public.savings_goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  target_amount numeric(14,2) NOT NULL,
  current_amount numeric(14,2) NOT NULL DEFAULT 0,
  target_date date,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE TRIGGER trg_savings_goals_updated_at
BEFORE UPDATE ON public.savings_goals
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ------------------------------------------------------------------------------
-- 7. TABLA DE NOTIFICACIONES
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  related_assignment_id uuid,
  related_obligation_id uuid,
  title text NOT NULL,
  message text NOT NULL,
  channel text NOT NULL DEFAULT 'in_app',
  scheduled_at timestamptz NOT NULL,
  sent_at timestamptz,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT notifications_related_assignment_id_fkey
    FOREIGN KEY (related_assignment_id) REFERENCES public.assignments(id) ON DELETE CASCADE,
  CONSTRAINT notifications_related_obligation_id_fkey
    FOREIGN KEY (related_obligation_id) REFERENCES public.payment_obligations(id) ON DELETE CASCADE
);

-- ------------------------------------------------------------------------------
-- 8. FUNCIONES DE AUTORIZACIÓN / HELPERS RLS
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_org_member(p_org uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.organization_members om
    WHERE om.organization_id = p_org
      AND om.user_id = (SELECT auth.uid())
  );
$$;

CREATE OR REPLACE FUNCTION public.has_org_role(p_org uuid, p_roles public.org_role[])
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.organization_members om
    WHERE om.organization_id = p_org
      AND om.user_id = (SELECT auth.uid())
      AND om.role = ANY(p_roles)
  );
$$;

CREATE OR REPLACE FUNCTION public.can_access_assignment(p_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.assignments a
    WHERE a.id = p_id
      AND (
        a.created_by = (SELECT auth.uid())
        OR a.owner_id = (SELECT auth.uid())
        OR (a.organization_id IS NOT NULL AND public.is_org_member(a.organization_id))
        OR EXISTS (
          SELECT 1
          FROM public.assignment_participants ap
          WHERE ap.assignment_id = a.id
            AND ap.user_id = (SELECT auth.uid())
        )
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.can_manage_assignment(p_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.assignments a
    WHERE a.id = p_id
      AND (
        a.created_by = (SELECT auth.uid())
        OR a.owner_id = (SELECT auth.uid())
        OR (
          a.organization_id IS NOT NULL
          AND public.has_org_role(a.organization_id, ARRAY['owner', 'admin', 'editor']::public.org_role[])
        )
      )
  );
$$;

-- ------------------------------------------------------------------------------
-- 9. PERMISOS DATA API (GRANTs explícitos y revocación de funciones SECURITY DEFINER a PUBLIC)
-- ------------------------------------------------------------------------------
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.is_org_member(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.has_org_role(uuid, public.org_role[]) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.can_access_assignment(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.can_manage_assignment(uuid) FROM PUBLIC, anon;

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_org_member(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.has_org_role(uuid, public.org_role[]) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.can_access_assignment(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.can_manage_assignment(uuid) TO authenticated, service_role;

-- ------------------------------------------------------------------------------
-- 10. HABILITAR ROW LEVEL SECURITY (RLS) EN LAS 25 TABLAS
-- ------------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.extraction_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignment_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignment_reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.calendar_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.calendar_syncs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.financial_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.financial_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.financial_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.monthly_budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budget_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_card_purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_card_installments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.debts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.debt_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recurring_obligations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_obligations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.obligation_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.savings_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- ------------------------------------------------------------------------------
-- 11. POLÍTICAS RLS
-- ------------------------------------------------------------------------------

-- profiles: el usuario lee su perfil o el de compañeros de organización; edita solo el suyo
CREATE POLICY "profiles_select" ON public.profiles
  FOR SELECT TO authenticated
  USING (
    id = (SELECT auth.uid())
    OR EXISTS (
      SELECT 1
      FROM public.organization_members om1
      JOIN public.organization_members om2 ON om1.organization_id = om2.organization_id
      WHERE om1.user_id = (SELECT auth.uid())
        AND om2.user_id = profiles.id
    )
  );

CREATE POLICY "profiles_insert" ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK (id = (SELECT auth.uid()));

CREATE POLICY "profiles_update" ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = (SELECT auth.uid()))
  WITH CHECK (id = (SELECT auth.uid()));

-- organizations
CREATE POLICY "organizations_select" ON public.organizations
  FOR SELECT TO authenticated
  USING (created_by = (SELECT auth.uid()) OR public.is_org_member(id));

CREATE POLICY "organizations_insert" ON public.organizations
  FOR INSERT TO authenticated
  WITH CHECK (created_by = (SELECT auth.uid()));

CREATE POLICY "organizations_update" ON public.organizations
  FOR UPDATE TO authenticated
  USING (
    created_by = (SELECT auth.uid())
    OR public.has_org_role(id, ARRAY['owner', 'admin']::public.org_role[])
  )
  WITH CHECK (
    created_by = (SELECT auth.uid())
    OR public.has_org_role(id, ARRAY['owner', 'admin']::public.org_role[])
  );

CREATE POLICY "organizations_delete" ON public.organizations
  FOR DELETE TO authenticated
  USING (
    created_by = (SELECT auth.uid())
    OR public.has_org_role(id, ARRAY['owner']::public.org_role[])
  );

-- organization_members
CREATE POLICY "org_members_select" ON public.organization_members
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) OR public.is_org_member(organization_id));

CREATE POLICY "org_members_insert" ON public.organization_members
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_org_role(organization_id, ARRAY['owner', 'admin']::public.org_role[])
    OR (
      user_id = (SELECT auth.uid())
      AND role = 'owner'
      AND EXISTS (
        SELECT 1 FROM public.organizations o
        WHERE o.id = organization_id AND o.created_by = (SELECT auth.uid())
      )
    )
  );

CREATE POLICY "org_members_update" ON public.organization_members
  FOR UPDATE TO authenticated
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin']::public.org_role[]))
  WITH CHECK (public.has_org_role(organization_id, ARRAY['owner', 'admin']::public.org_role[]));

CREATE POLICY "org_members_delete" ON public.organization_members
  FOR DELETE TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR public.has_org_role(organization_id, ARRAY['owner', 'admin']::public.org_role[])
  );

-- documents
CREATE POLICY "documents_select" ON public.documents
  FOR SELECT TO authenticated
  USING (
    uploaded_by = (SELECT auth.uid())
    OR (organization_id IS NOT NULL AND public.is_org_member(organization_id))
  );

CREATE POLICY "documents_insert" ON public.documents
  FOR INSERT TO authenticated
  WITH CHECK (
    uploaded_by = (SELECT auth.uid())
    AND (
      organization_id IS NULL
      OR public.has_org_role(organization_id, ARRAY['owner', 'admin', 'editor', 'member']::public.org_role[])
    )
  );

CREATE POLICY "documents_update" ON public.documents
  FOR UPDATE TO authenticated
  USING (uploaded_by = (SELECT auth.uid()))
  WITH CHECK (uploaded_by = (SELECT auth.uid()));

CREATE POLICY "documents_delete" ON public.documents
  FOR DELETE TO authenticated
  USING (uploaded_by = (SELECT auth.uid()));

-- extraction_jobs
CREATE POLICY "extraction_jobs_select" ON public.extraction_jobs
  FOR SELECT TO authenticated
  USING (requested_by = (SELECT auth.uid()));

CREATE POLICY "extraction_jobs_insert" ON public.extraction_jobs
  FOR INSERT TO authenticated
  WITH CHECK (requested_by = (SELECT auth.uid()));

CREATE POLICY "extraction_jobs_update" ON public.extraction_jobs
  FOR UPDATE TO authenticated
  USING (requested_by = (SELECT auth.uid()))
  WITH CHECK (requested_by = (SELECT auth.uid()));

CREATE POLICY "extraction_jobs_delete" ON public.extraction_jobs
  FOR DELETE TO authenticated
  USING (requested_by = (SELECT auth.uid()));

-- assignments
CREATE POLICY "assignments_select" ON public.assignments
  FOR SELECT TO authenticated
  USING (public.can_access_assignment(id));

CREATE POLICY "assignments_insert" ON public.assignments
  FOR INSERT TO authenticated
  WITH CHECK (
    created_by = (SELECT auth.uid())
    AND (
      organization_id IS NULL
      OR public.has_org_role(organization_id, ARRAY['owner', 'admin', 'editor', 'member']::public.org_role[])
    )
  );

CREATE POLICY "assignments_update" ON public.assignments
  FOR UPDATE TO authenticated
  USING (public.can_manage_assignment(id))
  WITH CHECK (
    created_by = (SELECT auth.uid())
    OR owner_id = (SELECT auth.uid())
    OR (
      organization_id IS NOT NULL
      AND public.has_org_role(organization_id, ARRAY['owner', 'admin', 'editor']::public.org_role[])
    )
  );

CREATE POLICY "assignments_delete" ON public.assignments
  FOR DELETE TO authenticated
  USING (public.can_manage_assignment(id));

-- assignment_participants
CREATE POLICY "assignment_participants_select" ON public.assignment_participants
  FOR SELECT TO authenticated
  USING (public.can_access_assignment(assignment_id));

CREATE POLICY "assignment_participants_insert" ON public.assignment_participants
  FOR INSERT TO authenticated
  WITH CHECK (public.can_manage_assignment(assignment_id));

CREATE POLICY "assignment_participants_update" ON public.assignment_participants
  FOR UPDATE TO authenticated
  USING (public.can_manage_assignment(assignment_id))
  WITH CHECK (public.can_manage_assignment(assignment_id));

CREATE POLICY "assignment_participants_delete" ON public.assignment_participants
  FOR DELETE TO authenticated
  USING (public.can_manage_assignment(assignment_id));

-- assignment_reminders
CREATE POLICY "assignment_reminders_all" ON public.assignment_reminders
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

-- calendar_connections
CREATE POLICY "calendar_connections_all" ON public.calendar_connections
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

-- calendar_syncs
CREATE POLICY "calendar_syncs_all" ON public.calendar_syncs
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

-- Tablas financieras individuales (ownership por user_id)
CREATE POLICY "financial_accounts_all" ON public.financial_accounts
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY "financial_categories_all" ON public.financial_categories
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY "financial_transactions_all" ON public.financial_transactions
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY "monthly_budgets_all" ON public.monthly_budgets
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY "budget_categories_all" ON public.budget_categories
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.monthly_budgets mb
      WHERE mb.id = budget_categories.budget_id
        AND mb.user_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.monthly_budgets mb
      WHERE mb.id = budget_categories.budget_id
        AND mb.user_id = (SELECT auth.uid())
    )
  );

CREATE POLICY "credit_cards_all" ON public.credit_cards
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY "credit_card_purchases_all" ON public.credit_card_purchases
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY "credit_card_installments_all" ON public.credit_card_installments
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.credit_card_purchases ccp
      WHERE ccp.id = credit_card_installments.purchase_id
        AND ccp.user_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.credit_card_purchases ccp
      WHERE ccp.id = credit_card_installments.purchase_id
        AND ccp.user_id = (SELECT auth.uid())
    )
  );

CREATE POLICY "debts_all" ON public.debts
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY "debt_payments_all" ON public.debt_payments
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY "recurring_obligations_all" ON public.recurring_obligations
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY "payment_obligations_all" ON public.payment_obligations
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY "obligation_payments_all" ON public.obligation_payments
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY "savings_goals_all" ON public.savings_goals
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY "notifications_all" ON public.notifications
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

-- ------------------------------------------------------------------------------
-- 12. ÍNDICES DE RENDIMIENTO
-- ------------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_org_members_user ON public.organization_members(user_id);
CREATE INDEX IF NOT EXISTS idx_org_members_org ON public.organization_members(organization_id);
CREATE INDEX IF NOT EXISTS idx_assignments_created_by ON public.assignments(created_by);
CREATE INDEX IF NOT EXISTS idx_assignments_start_at ON public.assignments(start_at);
CREATE INDEX IF NOT EXISTS idx_assignments_org ON public.assignments(organization_id);
CREATE INDEX IF NOT EXISTS idx_documents_uploaded_by ON public.documents(uploaded_by);
CREATE INDEX IF NOT EXISTS idx_transactions_user_date ON public.financial_transactions(user_id, transaction_date DESC);
CREATE INDEX IF NOT EXISTS idx_obligations_user_due ON public.payment_obligations(user_id, due_date);
CREATE INDEX IF NOT EXISTS idx_notifications_user_sched ON public.notifications(user_id, scheduled_at DESC);
