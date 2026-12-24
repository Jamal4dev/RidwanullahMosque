BEGIN;

ALTER TABLE public.iqamah_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS ridwanullah_iqamah_public_read ON public.iqamah_settings;
DROP POLICY IF EXISTS ridwanullah_iqamah_read_scope ON public.iqamah_settings;
DROP POLICY IF EXISTS ridwanullah_iqamah_admin_update ON public.iqamah_settings;
DROP POLICY IF EXISTS ridwanullah_iqamah_update_scope ON public.iqamah_settings;
DROP POLICY IF EXISTS ridwanullah_iqamah_no_insert ON public.iqamah_settings;
DROP POLICY IF EXISTS ridwanullah_iqamah_no_delete ON public.iqamah_settings;

CREATE POLICY ridwanullah_iqamah_public_read
  ON public.iqamah_settings
  FOR SELECT
  TO anon, authenticated
  USING (id = 1);

CREATE POLICY ridwanullah_iqamah_read_scope
  ON public.iqamah_settings
  AS RESTRICTIVE
  FOR SELECT
  TO public
  USING (id = 1);

CREATE POLICY ridwanullah_iqamah_admin_update
  ON public.iqamah_settings
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = '0f8da9f5-6540-4835-983e-0a5547efe17e'::uuid AND id = 1)
  WITH CHECK (auth.uid() = '0f8da9f5-6540-4835-983e-0a5547efe17e'::uuid AND id = 1);

CREATE POLICY ridwanullah_iqamah_update_scope
  ON public.iqamah_settings
  AS RESTRICTIVE
  FOR UPDATE
  TO public
  USING (auth.uid() = '0f8da9f5-6540-4835-983e-0a5547efe17e'::uuid AND id = 1)
  WITH CHECK (auth.uid() = '0f8da9f5-6540-4835-983e-0a5547efe17e'::uuid AND id = 1);

CREATE POLICY ridwanullah_iqamah_no_insert
  ON public.iqamah_settings
  AS RESTRICTIVE
  FOR INSERT
  TO public
  WITH CHECK (false);

CREATE POLICY ridwanullah_iqamah_no_delete
  ON public.iqamah_settings
  AS RESTRICTIVE
  FOR DELETE
  TO public
  USING (false);

COMMIT;
