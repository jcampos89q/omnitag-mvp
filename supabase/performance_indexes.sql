-- ==============================================================================
-- OPTIMIZACIÓN DE VELOCIDAD E ÍNDICES DE ALTO RENDIMIENTO PARA LECTURA NFC & QR
-- Ejecutar en Supabase -> SQL Editor (seguro de ejecutar múltiples veces con IF NOT EXISTS)
-- ==============================================================================

-- 1. Índices parciales y compuestos para lectura instantánea de Tarjetas NFC (/t/[token])
CREATE INDEX IF NOT EXISTS nfc_cards_card_token_idx
  ON public.nfc_cards (card_token);

CREATE INDEX IF NOT EXISTS nfc_cards_claimed_user_active_idx
  ON public.nfc_cards (claimed_by_user_id)
  WHERE status = 'active';

CREATE INDEX IF NOT EXISTS nfc_cards_batch_id_idx
  ON public.nfc_cards (batch_id);

-- 2. Índices parciales para vCards públicas (/v/[slug] y resolución por dueño)
CREATE INDEX IF NOT EXISTS vcards_active_slug_idx
  ON public.vcards (slug)
  WHERE is_active = true;

CREATE INDEX IF NOT EXISTS vcards_active_user_id_idx
  ON public.vcards (user_id)
  WHERE is_active = true;

-- 3. Índices para Placas Inteligentes NFC / Reseñas Google (/r/[tag_id])
CREATE INDEX IF NOT EXISTS devices_tag_id_idx
  ON public.devices (tag_id);

CREATE INDEX IF NOT EXISTS devices_active_user_id_idx
  ON public.devices (user_id)
  WHERE is_active = true;

-- 4. Índices parciales para módulos conectados en el Hub de la vCard (Promise.all en /v/[slug])
CREATE INDEX IF NOT EXISTS menus_active_user_id_idx
  ON public.menus (user_id)
  WHERE is_active = true;

CREATE INDEX IF NOT EXISTS menus_active_slug_idx
  ON public.menus (slug)
  WHERE is_active = true;

CREATE INDEX IF NOT EXISTS appointment_businesses_active_user_id_idx
  ON public.appointment_businesses (user_id)
  WHERE is_active = true;

CREATE INDEX IF NOT EXISTS appointment_businesses_active_slug_idx
  ON public.appointment_businesses (slug)
  WHERE is_active = true;

CREATE INDEX IF NOT EXISTS loyalty_programs_active_user_id_idx
  ON public.loyalty_programs (user_id)
  WHERE is_active = true;

CREATE INDEX IF NOT EXISTS loyalty_programs_active_slug_idx
  ON public.loyalty_programs (slug)
  WHERE is_active = true;

-- 5. Índices de analítica y notificaciones (evita bloqueos o Seq Scan al crecer la tabla scans)
CREATE INDEX IF NOT EXISTS scans_target_user_scanned_at_idx
  ON public.scans (target_user_id, scanned_at DESC);

CREATE INDEX IF NOT EXISTS scans_device_scanned_at_idx
  ON public.scans (device_id, scanned_at DESC)
  WHERE device_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS scans_vcard_scanned_at_idx
  ON public.scans (vcard_id, scanned_at DESC)
  WHERE vcard_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS notifications_user_unread_idx
  ON public.notifications (user_id, created_at DESC);

-- 6. Optimización de políticas RLS con initPlan `(select auth.uid())` para evitar evaluación por fila
DROP POLICY IF EXISTS "Permitir lectura de escaneos" ON public.scans;
CREATE POLICY "Permitir lectura de escaneos"
  ON public.scans
  FOR SELECT
  TO authenticated, service_role
  USING (
    target_user_id = (select auth.uid())
    OR device_id IN (SELECT id FROM public.devices WHERE user_id = (select auth.uid()))
    OR vcard_id IN (SELECT id FROM public.vcards WHERE user_id = (select auth.uid()))
    OR menu_id IN (SELECT id FROM public.menus WHERE user_id = (select auth.uid()))
    OR loyalty_program_id IN (SELECT id FROM public.loyalty_programs WHERE user_id = (select auth.uid()))
    OR EXISTS (SELECT 1 FROM public.users WHERE id = (select auth.uid()) AND is_admin = true)
  );
