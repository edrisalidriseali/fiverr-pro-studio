-- Backend Database Schema: Fiverr Pro Studio (Universal Multi-Skill Commercial Edition)
-- Compatible with PostgreSQL 15+ / Supabase

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Seller Profiles (Multi-Skill Support, Account Hygiene & Commercial License)
CREATE TABLE seller_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username VARCHAR(60) UNIQUE NOT NULL,
    nid_full_name VARCHAR(120) NOT NULL,
    primary_niche VARCHAR(80) NOT NULL DEFAULT 'general',
    extra_skills TEXT[] NOT NULL DEFAULT '{}',
    ui_language VARCHAR(8) NOT NULL DEFAULT 'en' CHECK (ui_language IN ('en', 'bn')),
    english_level VARCHAR(20) NOT NULL DEFAULT 'fluent' CHECK (english_level IN ('basic', 'conversational', 'fluent', 'native')),
    extra_languages TEXT[] NOT NULL DEFAULT '{}',
    onboarding_experience VARCHAR(40) NOT NULL DEFAULT 'both_online_and_offline',
    profile_completion_pct SMALLINT NOT NULL DEFAULT 0 CHECK (profile_completion_pct BETWEEN 0 AND 100),
    has_learn_from_fiverr_badge BOOLEAN NOT NULL DEFAULT FALSE,
    available_for_orders BOOLEAN NOT NULL DEFAULT TRUE,
    two_factor_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    unique_device_ip_verified BOOLEAN NOT NULL DEFAULT FALSE,
    plan_tier VARCHAR(16) NOT NULL DEFAULT 'free' CHECK (plan_tier IN ('free', 'pro', 'agency')),
    license_key VARCHAR(128),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Universal Keyword Research Lab (Any Fiverr Skill)
CREATE TABLE keywords (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    seller_id UUID NOT NULL REFERENCES seller_profiles(id) ON DELETE CASCADE,
    skill_category VARCHAR(80) NOT NULL,
    main_subject VARCHAR(120) NOT NULL,
    keyword VARCHAR(120) NOT NULL,
    total_gigs INTEGER NOT NULL CHECK (total_gigs >= 0),
    online_sellers_count INTEGER CHECK (online_sellers_count >= 0),
    page1_low_review_count SMALLINT NOT NULL DEFAULT 0 CHECK (page1_low_review_count >= 0),
    page1_orders_in_queue_count SMALLINT NOT NULL DEFAULT 0 CHECK (page1_orders_in_queue_count >= 0),
    recent_order_velocity VARCHAR(16) NOT NULL DEFAULT 'unknown' CHECK (recent_order_velocity IN ('high', 'medium', 'low', 'unknown')),
    verdict VARCHAR(24) NOT NULL CHECK (verdict IN ('sweet_spot', 'low_demand', 'too_competitive', 'policy_risk')),
    has_banned_tool_name BOOLEAN NOT NULL DEFAULT FALSE,
    competitor_titles JSONB NOT NULL DEFAULT '[]'::jsonb,
    competitor_tags JSONB NOT NULL DEFAULT '[]'::jsonb,
    captured_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (seller_id, keyword)
);

-- 3. Competitor Page-1 Audit Snapshots & Gap Analysis
CREATE TABLE competitor_snapshots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    keyword_id UUID NOT NULL REFERENCES keywords(id) ON DELETE CASCADE,
    gig_url TEXT NOT NULL,
    title VARCHAR(160) NOT NULL,
    reviews_count INTEGER NOT NULL DEFAULT 0,
    orders_in_queue INTEGER NOT NULL DEFAULT 0,
    starting_price_usd NUMERIC(10, 2),
    delivery_days SMALLINT,
    has_video BOOLEAN NOT NULL DEFAULT FALSE,
    related_tags TEXT[] NOT NULL DEFAULT '{}',
    captured_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Gigs (Tracks 3+1 Slot Capacity Across Any Skill Category)
CREATE TABLE gigs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    seller_id UUID NOT NULL REFERENCES seller_profiles(id) ON DELETE CASCADE,
    target_keyword_id UUID REFERENCES keywords(id) ON DELETE SET NULL,
    skill_category VARCHAR(80) NOT NULL,
    sub_skill_name VARCHAR(100) NOT NULL,
    fiverr_gig_slug VARCHAR(160),
    fiverr_url TEXT,
    slot_role VARCHAR(16) NOT NULL CHECK (slot_role IN ('core_1', 'core_2', 'core_3', 'reserve_4', 'archived')),
    sub_niche_angle VARCHAR(32) NOT NULL CHECK (sub_niche_angle IN ('service_plus_platform', 'micro_fix', 'bundled_deliverable', 'custom_specialty')),
    status VARCHAR(20) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'needs_pivot', 'dead_rebuild', 'archived')),
    current_version_number INTEGER NOT NULL DEFAULT 1,
    published_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Immutable Gig Versions (Preserves Copy Across 10-15 Day Rebuilds)
CREATE TABLE gig_versions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    gig_id UUID NOT NULL REFERENCES gigs(id) ON DELETE CASCADE,
    version_number INTEGER NOT NULL CHECK (version_number >= 1),
    source VARCHAR(16) NOT NULL CHECK (source IN ('manual', 'fiverr_sync', 'gemini_ai')),
    title VARCHAR(120) NOT NULL,
    category_path TEXT[] NOT NULL DEFAULT '{}',
    primary_keyword VARCHAR(120) NOT NULL,
    tags TEXT[] NOT NULL DEFAULT '{}' CHECK (COALESCE(array_length(tags, 1), 0) <= 5),
    recommended_tags TEXT[] NOT NULL DEFAULT '{}',
    description TEXT NOT NULL,
    has_gig_video BOOLEAN NOT NULL DEFAULT FALSE,
    has_portfolio_pdf BOOLEAN NOT NULL DEFAULT FALSE,
    seo_score SMALLINT NOT NULL DEFAULT 0 CHECK (seo_score BETWEEN 0 AND 100),
    audit_breakdown JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (gig_id, version_number)
);

-- 6. Gig Pricing Packages (Basic / Standard / Premium Value Ladder)
CREATE TABLE gig_packages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    gig_version_id UUID NOT NULL REFERENCES gig_versions(id) ON DELETE CASCADE,
    tier VARCHAR(16) NOT NULL CHECK (tier IN ('basic', 'standard', 'premium')),
    title VARCHAR(80) NOT NULL,
    description TEXT NOT NULL,
    delivery_days SMALLINT NOT NULL CHECK (delivery_days >= 1),
    price_usd NUMERIC(10, 2) NOT NULL CHECK (price_usd >= 5),
    revisions SMALLINT, -- NULL represents unlimited revisions
    supports_24h_urgency BOOLEAN NOT NULL DEFAULT FALSE,
    UNIQUE (gig_version_id, tier)
);

-- 7. Time-Series Gig Analytics & Diagnostic Snapshots
CREATE TABLE analytics_snapshots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    gig_id UUID NOT NULL REFERENCES gigs(id) ON DELETE CASCADE,
    impressions INTEGER NOT NULL DEFAULT 0 CHECK (impressions >= 0),
    clicks INTEGER NOT NULL DEFAULT 0 CHECK (clicks >= 0),
    ctr NUMERIC(6, 2) NOT NULL DEFAULT 0.00,
    orders INTEGER NOT NULL DEFAULT 0 CHECK (orders >= 0),
    cancellations INTEGER NOT NULL DEFAULT 0 CHECK (cancellations >= 0),
    diagnostic_signal VARCHAR(48) NOT NULL DEFAULT 'OK' CHECK (
        diagnostic_signal IN (
            'OK',
            'WEAK_THUMBNAIL_OR_TITLE',
            'LOW_IMPRESSION_KEYWORD_MISMATCH',
            'PIVOT_RECOMMENDED',
            'DEAD_GIG_ARCHIVE_AND_REBUILD'
        )
    ),
    captured_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Background Rotation, Rank-Drop & Notification Alerts
CREATE TABLE rotation_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    gig_id UUID REFERENCES gigs(id) ON DELETE CASCADE,
    seller_id UUID NOT NULL REFERENCES seller_profiles(id) ON DELETE CASCADE,
    alert_type VARCHAR(36) NOT NULL CHECK (
        alert_type IN ('rank_or_seo_drop', '7_day_pivot', '10_15_day_rebuild', 'ctr_warning', 'daily_online_reminder')
    ),
    message TEXT NOT NULL,
    delivery_channel VARCHAR(24) NOT NULL DEFAULT 'in_app' CHECK (delivery_channel IN ('in_app', 'email', 'whatsapp', 'email_and_whatsapp')),
    delivery_status VARCHAR(16) NOT NULL DEFAULT 'pending' CHECK (delivery_status IN ('pending', 'sent', 'failed')),
    is_resolved BOOLEAN NOT NULL DEFAULT FALSE,
    triggered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at TIMESTAMPTZ
);

-- 8B. Seller Notification Channel Preferences (Email SMTP & WhatsApp)
CREATE TABLE notification_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    seller_id UUID UNIQUE NOT NULL REFERENCES seller_profiles(id) ON DELETE CASCADE,
    email_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    alert_email VARCHAR(160),
    smtp_host VARCHAR(120) DEFAULT 'smtp.gmail.com',
    smtp_port SMALLINT DEFAULT 465,
    whatsapp_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    whatsapp_phone VARCHAR(32),
    whatsapp_provider VARCHAR(24) DEFAULT 'meta_cloud_api' CHECK (whatsapp_provider IN ('meta_cloud_api', 'twilio', 'webhook')),
    seo_drop_threshold SMALLINT NOT NULL DEFAULT 10, -- alert if score drops >= 10 pts
    ctr_drop_threshold NUMERIC(4, 2) NOT NULL DEFAULT 1.00,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8C. Competitor Market Gap Reports (Generated by Repository Backend)
CREATE TABLE competitor_gap_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    keyword_id UUID NOT NULL REFERENCES keywords(id) ON DELETE CASCADE,
    seller_id UUID NOT NULL REFERENCES seller_profiles(id) ON DELETE CASCADE,
    median_price_usd NUMERIC(10, 2),
    avg_delivery_days NUMERIC(4, 1),
    top_missing_tags TEXT[] NOT NULL DEFAULT '{}',
    recommended_positioning TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8D. Fiverr Buyer Message & Order Events (Detected 24/7 via Gmail IMAP -> Instant Email/WhatsApp Alert)
CREATE TABLE fiverr_inbox_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    seller_id UUID NOT NULL REFERENCES seller_profiles(id) ON DELETE CASCADE,
    fiverr_event_type VARCHAR(24) NOT NULL CHECK (fiverr_event_type IN ('new_message', 'new_order', 'order_revision', 'other')),
    buyer_username VARCHAR(80),
    message_snippet TEXT,
    ai_suggested_reply TEXT,
    notified_via VARCHAR(24) NOT NULL DEFAULT 'email',
    received_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. 7-Day Launch Marketing Posts (LinkedIn / Niche Forums / FB Communities)
CREATE TABLE marketing_posts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    gig_id UUID NOT NULL REFERENCES gigs(id) ON DELETE CASCADE,
    platform VARCHAR(24) NOT NULL CHECK (platform IN ('linkedin_group', 'facebook_community', 'niche_forum')),
    headline VARCHAR(160) NOT NULL,
    body TEXT NOT NULL,
    status VARCHAR(16) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'ready', 'shared')),
    shared_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Account Pre-Flight & 7-Day Launch Checklists
CREATE TABLE compliance_checklists (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    seller_id UUID NOT NULL REFERENCES seller_profiles(id) ON DELETE CASCADE,
    checklist_group VARCHAR(24) NOT NULL CHECK (checklist_group IN ('account_approval', '7_day_boost', 'portfolio_media')),
    item_key VARCHAR(64) NOT NULL,
    is_completed BOOLEAN NOT NULL DEFAULT FALSE,
    notes TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (seller_id, checklist_group, item_key)
);

-- 11. Gemini AI Optimization Audit Log
CREATE TABLE ai_optimization_jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    gig_id UUID NOT NULL REFERENCES gigs(id) ON DELETE CASCADE,
    model_name VARCHAR(64) NOT NULL,
    target_keyword VARCHAR(120) NOT NULL,
    output_payload JSONB NOT NULL,
    post_audit_score SMALLINT CHECK (post_audit_score BETWEEN 0 AND 100),
    status VARCHAR(16) NOT NULL DEFAULT 'completed' CHECK (status IN ('completed', 'failed')),
    error_message TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for fast repository queries & time-series rotation checks
CREATE INDEX idx_gigs_seller_status ON gigs(seller_id, status);
CREATE INDEX idx_gig_versions_gig_ver ON gig_versions(gig_id, version_number DESC);
CREATE INDEX idx_keywords_seller_verdict ON keywords(seller_id, verdict);
CREATE INDEX idx_analytics_gig_time ON analytics_snapshots(gig_id, captured_at DESC);
CREATE INDEX idx_alerts_seller_open ON rotation_alerts(seller_id, is_resolved, triggered_at DESC);

-- 12. Unified Repository State Snapshot (used by supabase_rest and postgres adapters)
CREATE TABLE IF NOT EXISTS studio_state_store (
    id TEXT PRIMARY KEY,
    payload JSONB NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Ensure Supabase REST service_role has full access even when schema is applied via SQL API
GRANT USAGE ON SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO service_role;
