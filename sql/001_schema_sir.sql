-- ============================================================================
-- Planos do Savings IR (prefixo sir_)
-- ============================================================================
-- ONDE RODAR: Supabase SQL Editor. Pode ser reexecutado sem perder dados.
-- Não altera tabelas nem policies do portal (applications, user_applications, profiles).
--
-- PRIVACIDADE: grava só apelidos, ano e valores totais. Nada de CPF, recibos,
-- nomes de profissionais ou descrição de tratamentos.
-- ============================================================================

BEGIN;

CREATE TABLE IF NOT EXISTS public.sir_titulares (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  apelido text NOT NULL CHECK (char_length(btrim(apelido)) BETWEEN 1 AND 40),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, user_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_sir_titulares_apelido
  ON public.sir_titulares (user_id, lower(btrim(apelido)));

CREATE TABLE IF NOT EXISTS public.sir_planos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  titular_id uuid NOT NULL,
  ano integer NOT NULL CHECK (ano BETWEEN 2026 AND 2100),
  entrada jsonb NOT NULL CHECK (jsonb_typeof(entrada) = 'object' AND pg_column_size(entrada) < 65536),
  -- null: plano aberto. Preenchido: plano fechado, com { em, resultado, regras } daquele momento.
  fechamento jsonb CHECK (fechamento IS NULL OR (jsonb_typeof(fechamento) = 'object' AND pg_column_size(fechamento) < 65536)),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (titular_id, ano),
  -- o titular precisa ser do mesmo dono do plano
  FOREIGN KEY (titular_id, user_id) REFERENCES public.sir_titulares (id, user_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_sir_planos_user ON public.sir_planos (user_id, ano DESC);

CREATE OR REPLACE FUNCTION public.sir_antes_de_alterar_plano()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  -- Um plano fechado só aceita ser reaberto, sem outra mudança junto. Excluir continua permitido.
  IF OLD.fechamento IS NOT NULL AND (
    NEW.fechamento IS NOT NULL
    OR NEW.entrada IS DISTINCT FROM OLD.entrada
    OR NEW.ano IS DISTINCT FROM OLD.ano
    OR NEW.titular_id IS DISTINCT FROM OLD.titular_id
    OR NEW.user_id IS DISTINCT FROM OLD.user_id
  ) THEN
    RAISE EXCEPTION 'plano fechado: reabra antes de alterar';
  END IF;

  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sir_planos_antes_de_alterar ON public.sir_planos;
CREATE TRIGGER trg_sir_planos_antes_de_alterar
  BEFORE UPDATE ON public.sir_planos
  FOR EACH ROW
  EXECUTE FUNCTION public.sir_antes_de_alterar_plano();

-- Quem pode gravar: usuário com acesso à ferramenta e que não é convidado (sessão anônima).
CREATE OR REPLACE FUNCTION public.sir_tem_acesso()
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path = ''
AS $$
  SELECT NOT coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)
    AND EXISTS (
      SELECT 1
      FROM public.user_applications ua
      JOIN public.applications a ON a.id = ua.application_id
      WHERE ua.user_id = auth.uid()
        AND a.slug = 'savings-ir'
        AND a.is_active = true
    );
$$;

ALTER TABLE public.sir_titulares ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sir_planos ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.sir_titulares, public.sir_planos FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.sir_titulares, public.sir_planos TO authenticated;

DROP POLICY IF EXISTS sir_titulares_owner_access ON public.sir_titulares;
CREATE POLICY sir_titulares_owner_access
  ON public.sir_titulares
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id AND public.sir_tem_acesso())
  WITH CHECK (auth.uid() = user_id AND public.sir_tem_acesso());

DROP POLICY IF EXISTS sir_planos_owner_access ON public.sir_planos;
CREATE POLICY sir_planos_owner_access
  ON public.sir_planos
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id AND public.sir_tem_acesso())
  WITH CHECK (auth.uid() = user_id AND public.sir_tem_acesso());

COMMIT;
