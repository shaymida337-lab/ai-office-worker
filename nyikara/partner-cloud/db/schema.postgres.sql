-- NYIKARA Partner Cloud — production schema for PostgreSQL 15+ with Row Level Security.
-- Mirrors src/db.js (SQLite, dev/preview). The app connects as role `pc_app` (no BYPASSRLS) and,
-- per request, inside a transaction:  SET LOCAL app.user_id = '<id>'; SET LOCAL app.agency_id = '<id>';
-- SET LOCAL app.role = 'admin'|'agency_owner'|'agent';  RLS then enforces tenant isolation in the
-- database itself, as a second layer behind the application's scope() checks.
BEGIN;
CREATE ROLE pc_app NOLOGIN;  -- grant LOGIN via a separate deployment user that is member of pc_app

CREATE OR REPLACE FUNCTION app_uid() RETURNS bigint LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('app.user_id', true), '')::bigint $$;
CREATE OR REPLACE FUNCTION app_aid() RETURNS bigint LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('app.agency_id', true), '')::bigint $$;
CREATE OR REPLACE FUNCTION app_role() RETURNS text LANGUAGE sql STABLE AS $$ SELECT coalesce(current_setting('app.role', true), '') $$;
CREATE OR REPLACE FUNCTION is_admin() RETURNS boolean LANGUAGE sql STABLE AS $$ SELECT app_role() = 'admin' $$;
-- Row visible to: admin; the agency owner of that agency; the owning agent.
CREATE OR REPLACE FUNCTION can_see(row_agency bigint, row_user bigint) RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT is_admin() OR (row_agency = app_aid() AND (app_role() = 'agency_owner' OR row_user = app_uid())) $$;

CREATE TABLE agencies (id bigserial PRIMARY KEY, name text NOT NULL, country text, license_no text, website text, brand_color text DEFAULT '#173726', logo_data text,
  branding_mode text NOT NULL DEFAULT 'co_branded' CHECK (branding_mode IN ('co_branded','white_label')), white_label_approved boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','active','suspended')), created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE users (id bigserial PRIMARY KEY, agency_id bigint REFERENCES agencies(id), email citext NOT NULL UNIQUE, name text NOT NULL, phone text, whatsapp text, title text,
  role text NOT NULL CHECK (role IN ('admin','agency_owner','agent')), password_hash text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','active','suspended','rejected')), locale text NOT NULL DEFAULT 'he', page_slug text UNIQUE, page_intro text,
  failed_logins int NOT NULL DEFAULT 0, locked_until timestamptz, created_at timestamptz NOT NULL DEFAULT now(), last_login_at timestamptz);
CREATE TABLE sessions (id text PRIMARY KEY, user_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE, csrf text NOT NULL, created_at timestamptz DEFAULT now(), expires_at timestamptz NOT NULL, ip inet, ua text);
CREATE TABLE audit_log (id bigserial PRIMARY KEY, at timestamptz NOT NULL DEFAULT now(), user_id bigint, agency_id bigint, action text NOT NULL, entity text, entity_id text, meta jsonb, ip inet);
CREATE TABLE meta (key text PRIMARY KEY, value text);
CREATE TABLE products (id bigserial PRIMARY KEY, code text NOT NULL UNIQUE, slug text NOT NULL UNIQUE, data jsonb NOT NULL,
  commercial_status text NOT NULL DEFAULT 'awaiting_rates' CHECK (commercial_status IN ('draft','awaiting_rates','enquiries_only','bookable','retired')),
  flagship boolean NOT NULL DEFAULT false, version int NOT NULL DEFAULT 1, updated_at timestamptz DEFAULT now(), source text, verified_at date);
CREATE TABLE lodges (id bigserial PRIMARY KEY, slug text NOT NULL UNIQUE, name text NOT NULL, area text, room text, operator text, meal_basis text, closed_months text, levels text,
  rack_note text, rack_source text, verified_at date, partnership text NOT NULL DEFAULT 'none');
CREATE TABLE suppliers (id bigserial PRIMARY KEY, name text NOT NULL, kind text, contact text, agreement_status text NOT NULL DEFAULT 'none' CHECK (agreement_status IN ('none','requested','negotiating','signed','expired')),
  agreement_ref text, notes text, updated_at timestamptz DEFAULT now());
CREATE TABLE rate_cards (id bigserial PRIMARY KEY, name text NOT NULL, version text NOT NULL, currency text NOT NULL DEFAULT 'USD', source text NOT NULL, received_at date,
  valid_from date NOT NULL, valid_to date NOT NULL, status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','sample','approved','superseded')),
  approved_by bigint, approved_at timestamptz, created_at timestamptz DEFAULT now(), CHECK (valid_to >= valid_from));
CREATE TABLE rate_items (id bigserial PRIMARY KEY, rate_card_id bigint NOT NULL REFERENCES rate_cards(id) ON DELETE CASCADE, kind text NOT NULL, key text NOT NULL, months text NOT NULL DEFAULT '1-12', amount numeric(12,2) NOT NULL CHECK (amount >= 0), note text);
CREATE TABLE pricing_policy (id int PRIMARY KEY CHECK (id = 1), markup_pct numeric DEFAULT 0, min_margin_pct numeric DEFAULT 0, fx_buffer_pct numeric DEFAULT 0, reserve_pct numeric DEFAULT 0, tax_pct numeric DEFAULT 0,
  approved boolean NOT NULL DEFAULT false, updated_at timestamptz DEFAULT now());
CREATE TABLE fx_rates (currency text PRIMARY KEY, per_usd numeric NOT NULL, source text NOT NULL, as_of date NOT NULL);
CREATE TABLE commission_models (id bigserial PRIMARY KEY, name text NOT NULL, rate_pct numeric NOT NULL CHECK (rate_pct BETWEEN 0 AND 40), agency_id bigint REFERENCES agencies(id), product_code text, market text,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','approved','retired')), agreement_ref text, approved_by bigint, approved_at timestamptz, created_at timestamptz DEFAULT now(),
  CHECK (status <> 'approved' OR agreement_ref IS NOT NULL));
CREATE TABLE clients (id bigserial PRIMARY KEY, agency_id bigint NOT NULL REFERENCES agencies(id), owner_user_id bigint NOT NULL REFERENCES users(id), name text NOT NULL, email citext, phone text, locale text,
  party text, travel_month text, budget_note text, stage text NOT NULL DEFAULT 'new', source text, consent boolean NOT NULL DEFAULT false, created_at timestamptz DEFAULT now(), updated_at timestamptz DEFAULT now());
CREATE TABLE client_notes (id bigserial PRIMARY KEY, agency_id bigint NOT NULL, client_id bigint NOT NULL REFERENCES clients(id) ON DELETE CASCADE, user_id bigint NOT NULL, body text NOT NULL, created_at timestamptz DEFAULT now());
CREATE TABLE tasks (id bigserial PRIMARY KEY, agency_id bigint NOT NULL, client_id bigint REFERENCES clients(id) ON DELETE CASCADE, user_id bigint NOT NULL, title text NOT NULL, due_at date, done boolean DEFAULT false, created_at timestamptz DEFAULT now());
CREATE TABLE quotes (id bigserial PRIMARY KEY, ref text NOT NULL UNIQUE, agency_id bigint NOT NULL, user_id bigint NOT NULL, client_id bigint REFERENCES clients(id), product_id bigint NOT NULL REFERENCES products(id),
  params jsonb NOT NULL, sell jsonb, pricing_state text NOT NULL CHECK (pricing_state IN ('final','blocked','sample')), blockers jsonb, rate_card_id bigint, rate_card_version text, rate_valid_to date,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','ready','shared','accepted','expired','withdrawn')), currency text NOT NULL, lang text NOT NULL, valid_until date,
  created_at timestamptz DEFAULT now(), updated_at timestamptz DEFAULT now());
-- Internal cost/margin live in a separate admin-only table so RLS can hide them completely from agents.
CREATE TABLE quote_internals (quote_id bigint PRIMARY KEY REFERENCES quotes(id) ON DELETE CASCADE, internal jsonb NOT NULL);
CREATE TABLE share_links (id bigserial PRIMARY KEY, token_hash text NOT NULL UNIQUE, agency_id bigint NOT NULL, user_id bigint NOT NULL, kind text NOT NULL, payload jsonb NOT NULL, expires_at timestamptz NOT NULL,
  revoked boolean DEFAULT false, track_opens boolean DEFAULT true, opens int DEFAULT 0, last_open_at timestamptz, created_at timestamptz DEFAULT now());
CREATE TABLE leads (id bigserial PRIMARY KEY, agency_id bigint NOT NULL, user_id bigint NOT NULL, source text NOT NULL, name text NOT NULL, email citext, phone text, message text, product_slug text,
  consent boolean NOT NULL DEFAULT false, client_id bigint, created_at timestamptz DEFAULT now());
CREATE TABLE booking_requests (id bigserial PRIMARY KEY, ref text NOT NULL UNIQUE, agency_id bigint NOT NULL, user_id bigint NOT NULL, client_id bigint, quote_id bigint, product_id bigint,
  travel_from date, travel_to date, party text, notes text, status text NOT NULL DEFAULT 'submitted', created_at timestamptz DEFAULT now(), updated_at timestamptz DEFAULT now());
CREATE TABLE booking_events (id bigserial PRIMARY KEY, booking_id bigint NOT NULL REFERENCES booking_requests(id) ON DELETE CASCADE, at timestamptz DEFAULT now(), user_id bigint, status text, note text, internal boolean DEFAULT false);
CREATE TABLE commissions (id bigserial PRIMARY KEY, agency_id bigint NOT NULL, user_id bigint NOT NULL, booking_id bigint REFERENCES booking_requests(id), model_id bigint REFERENCES commission_models(id),
  amount numeric(12,2) NOT NULL, currency text NOT NULL, status text NOT NULL DEFAULT 'expected' CHECK (status IN ('expected','pending','approved','paid','void')), paid_at timestamptz, ref text, created_at timestamptz DEFAULT now());
CREATE TABLE courses (id bigserial PRIMARY KEY, slug text UNIQUE NOT NULL, title jsonb NOT NULL, summary jsonb, product_code text, pass_mark int DEFAULT 80, cert_name jsonb, status text DEFAULT 'published', content_version int DEFAULT 1);
CREATE TABLE lessons (id bigserial PRIMARY KEY, course_id bigint NOT NULL REFERENCES courses(id) ON DELETE CASCADE, idx int NOT NULL, slug text NOT NULL, title jsonb NOT NULL, body jsonb NOT NULL, takeaways jsonb, quiz jsonb,
  sources jsonb, status text DEFAULT 'published', is_exam boolean DEFAULT false, UNIQUE(course_id, slug));
CREATE TABLE progress (user_id bigint NOT NULL, lesson_id bigint NOT NULL, completed_at timestamptz, quiz_score int, attempts int DEFAULT 0, content_version int, PRIMARY KEY (user_id, lesson_id));
CREATE TABLE certificates (id bigserial PRIMARY KEY, number text UNIQUE NOT NULL, verify_token text UNIQUE NOT NULL, user_id bigint NOT NULL, course_id bigint NOT NULL, score int NOT NULL, content_version int NOT NULL,
  issued_at timestamptz DEFAULT now(), status text DEFAULT 'valid' CHECK (status IN ('valid','refresh_required','revoked')));
CREATE TABLE sim_sessions (id bigserial PRIMARY KEY, user_id bigint NOT NULL, persona text NOT NULL, transcript jsonb NOT NULL, result jsonb, mode text NOT NULL, created_at timestamptz DEFAULT now());
CREATE TABLE knowledge (id bigserial PRIMARY KEY, category text NOT NULL, q_he text, q_en text, a_he text, a_en text, source_label text, source_url text, verified_at date, valid_until date,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('approved','pending','retired')), access text NOT NULL DEFAULT 'agent' CHECK (access IN ('public','agent','internal')), tags text,
  embedding vector(1024),  -- optional (pgvector) for semantic retrieval; lexical search works without it
  updated_at timestamptz DEFAULT now(), CHECK (status <> 'approved' OR (a_he IS NOT NULL AND a_en IS NOT NULL AND source_label IS NOT NULL AND verified_at IS NOT NULL)));
CREATE TABLE clarifications (id bigserial PRIMARY KEY, agency_id bigint, user_id bigint NOT NULL, question text NOT NULL, context text, status text DEFAULT 'open', answer text, knowledge_id bigint, created_at timestamptz DEFAULT now(), answered_at timestamptz);
CREATE TABLE media_assets (id bigserial PRIMARY KEY, title text NOT NULL, media_type text NOT NULL, url text NOT NULL, thumb_url text, destination text, product_code text, lodge_slug text, audience text, lang text,
  owner text NOT NULL, license text NOT NULL, license_expires date, may_edit boolean DEFAULT false, may_distribute boolean DEFAULT false, may_brand boolean DEFAULT false,
  status text DEFAULT 'pending' CHECK (status IN ('approved','pending','expired','withdrawn')), created_at timestamptz DEFAULT now());
CREATE TABLE notifications (id bigserial PRIMARY KEY, user_id bigint, agency_id bigint, title text NOT NULL, body text, link text, created_at timestamptz DEFAULT now());
CREATE TABLE notification_reads (user_id bigint NOT NULL, notification_id bigint NOT NULL, PRIMARY KEY (user_id, notification_id));
CREATE TABLE support_tickets (id bigserial PRIMARY KEY, agency_id bigint NOT NULL, user_id bigint NOT NULL, subject text NOT NULL, body text NOT NULL, status text DEFAULT 'open', reply text, created_at timestamptz DEFAULT now(), updated_at timestamptz DEFAULT now());
CREATE TABLE ai_usage (id bigserial PRIMARY KEY, at timestamptz DEFAULT now(), user_id bigint, agency_id bigint, provider text, model text, feature text, input_tokens int DEFAULT 0, output_tokens int DEFAULT 0, cost_usd numeric(10,4) DEFAULT 0, blocked_reason text);
CREATE TABLE chat_messages (id bigserial PRIMARY KEY, user_id bigint NOT NULL, thread text NOT NULL, role text NOT NULL, content text NOT NULL, meta jsonb, created_at timestamptz DEFAULT now());
CREATE TABLE rate_limits (key text PRIMARY KEY, count int NOT NULL, reset_at bigint NOT NULL);

-- ---------- Row Level Security ----------
DO $$ DECLARE t text; BEGIN
  FOREACH t IN ARRAY ARRAY['clients','client_notes','tasks','quotes','share_links','leads','booking_requests','commissions','support_tickets','quote_internals','rate_cards','rate_items','pricing_policy',
    'commission_models','audit_log','users','agencies','progress','certificates','sim_sessions','chat_messages','clarifications','ai_usage','booking_events'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY; ALTER TABLE %I FORCE ROW LEVEL SECURITY;', t, t);
  END LOOP; END $$;

-- Agency-owned business data: admin, the agency owner, or the owning agent.
CREATE POLICY p_clients ON clients USING (can_see(agency_id, owner_user_id)) WITH CHECK (agency_id = app_aid() AND owner_user_id = app_uid() OR is_admin());
CREATE POLICY p_notes ON client_notes USING (EXISTS (SELECT 1 FROM clients c WHERE c.id = client_id AND can_see(c.agency_id, c.owner_user_id)));
CREATE POLICY p_tasks ON tasks USING (user_id = app_uid() OR is_admin());
CREATE POLICY p_quotes ON quotes USING (can_see(agency_id, user_id)) WITH CHECK (agency_id = app_aid() AND user_id = app_uid());
CREATE POLICY p_share ON share_links USING (can_see(agency_id, user_id)) WITH CHECK (agency_id = app_aid() AND user_id = app_uid());
CREATE POLICY p_leads ON leads USING (can_see(agency_id, user_id));
CREATE POLICY p_bookings ON booking_requests USING (can_see(agency_id, user_id)) WITH CHECK (agency_id = app_aid() AND user_id = app_uid() OR is_admin());
CREATE POLICY p_bevents ON booking_events USING (EXISTS (SELECT 1 FROM booking_requests b WHERE b.id = booking_id AND can_see(b.agency_id, b.user_id)) AND (NOT internal OR is_admin()));
CREATE POLICY p_comm ON commissions USING (can_see(agency_id, user_id)) WITH CHECK (is_admin());
CREATE POLICY p_tickets ON support_tickets USING (can_see(agency_id, user_id));
CREATE POLICY p_clar ON clarifications USING (user_id = app_uid() OR is_admin());
CREATE POLICY p_progress ON progress USING (user_id = app_uid() OR is_admin());
CREATE POLICY p_certs ON certificates USING (user_id = app_uid() OR is_admin());
CREATE POLICY p_sim ON sim_sessions USING (user_id = app_uid());
CREATE POLICY p_chat ON chat_messages USING (user_id = app_uid());
CREATE POLICY p_users ON users USING (is_admin() OR id = app_uid() OR (agency_id = app_aid() AND app_role() = 'agency_owner'));
CREATE POLICY p_agencies ON agencies USING (is_admin() OR id = app_aid());
-- Internal commercial data: admin only (the pricing engine runs as a SECURITY DEFINER function or admin context).
CREATE POLICY p_qi ON quote_internals USING (is_admin());
CREATE POLICY p_rc ON rate_cards USING (is_admin());
CREATE POLICY p_ri ON rate_items USING (is_admin());
CREATE POLICY p_pp ON pricing_policy USING (is_admin());
CREATE POLICY p_cm ON commission_models USING (is_admin() OR (status = 'approved' AND (agency_id IS NULL OR agency_id = app_aid())));
CREATE POLICY p_audit ON audit_log USING (is_admin()) WITH CHECK (true);
CREATE POLICY p_ai ON ai_usage USING (is_admin()) WITH CHECK (true);

GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO pc_app;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO pc_app;
REVOKE UPDATE, DELETE ON audit_log FROM pc_app;  -- append-only audit trail
COMMIT;
-- Requires: CREATE EXTENSION citext; CREATE EXTENSION vector; (run before this file)
