import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { Pool } from 'pg';
import type {
  AnalyticsSnapshotInput,
  CompetitorGigSnapshot,
  GigDraftInput,
  KeywordEvaluationResult,
  MarketGapReport,
  RotationDiagnosis,
  SeoAuditResult,
  SkillCategoryId,
  SubNicheAngle
} from '@fiverr-pro-studio/seo-engine';

export interface StoredGigVersion extends GigDraftInput {
  versionNumber: number;
  source: 'manual' | 'fiverr_sync' | 'gemini_ai';
  recommendedTags: string[];
  audit: SeoAuditResult;
  createdAt: string;
}

export interface StoredGig {
  id: string;
  skillCategory: SkillCategoryId;
  subSkillName: string;
  slotRole: 'core_1' | 'core_2' | 'core_3' | 'reserve_4' | 'archived';
  subNicheAngle: SubNicheAngle;
  status: 'draft' | 'active' | 'needs_pivot' | 'dead_rebuild' | 'archived';
  fiverrUrl?: string;
  publishedAt?: string;
  currentVersionNumber: number;
  versions: StoredGigVersion[];
  analytics: Array<AnalyticsSnapshotInput & { ctrPct: number }>;
  lastDiagnosis?: RotationDiagnosis;
  createdAt: string;
  updatedAt: string;
}

export interface StoredKeywordRecord {
  id: string;
  skillCategory: SkillCategoryId;
  mainSubject: string;
  keyword: string;
  totalGigs: number;
  onlineSellersCount?: number;
  evaluation: KeywordEvaluationResult;
  competitors: CompetitorGigSnapshot[];
  gapReport?: MarketGapReport;
  capturedAt: string;
}

export interface StoredAlert {
  id: string;
  gigId?: string;
  alertType: 'rank_or_seo_drop' | '7_day_pivot' | '10_15_day_rebuild' | 'ctr_warning' | 'new_buyer_message' | 'daily_online_reminder';
  title: string;
  message: string;
  deliveryChannel: string;
  deliveryStatus: 'pending' | 'sent' | 'failed';
  isResolved: boolean;
  triggeredAt: string;
}

export interface StoredInboxEvent {
  id: string;
  eventType: 'new_message' | 'new_order' | 'order_revision' | 'other';
  buyerUsername: string;
  subject: string;
  snippet: string;
  notifiedVia: string;
  receivedAt: string;
}

export interface NotificationSettingsState {
  emailEnabled: boolean;
  alertEmail: string;
  whatsappEnabled: boolean;
  whatsappPhone: string;
  whatsappProvider: 'meta_cloud_api' | 'callmebot' | 'twilio' | 'webhook';
  seoDropThreshold: number;
  ctrDropThreshold: number;
}

export interface StudioDatabaseState {
  gigs: StoredGig[];
  keywords: StoredKeywordRecord[];
  alerts: StoredAlert[];
  inboxEvents: StoredInboxEvent[];
  notificationSettings: NotificationSettingsState;
  customSkills: string[];
  uiLanguage: 'en' | 'bn';
}

/**
 * Dual-mode Repository supporting local JSON persistence out of the box
 * and PostgreSQL/Supabase connectivity when DATABASE_URL is configured.
 */
export class StudioRepository {
  private readonly filePath: string;
  private pool: Pool | null = null;
  private readonly supabaseUrl?: string;
  private readonly supabaseKey?: string;
  private state: StudioDatabaseState;

  constructor(params: {
    filePath: string;
    databaseUrl?: string;
    supabaseUrl?: string;
    supabaseServiceRoleKey?: string;
    defaultEmail?: string;
    defaultPhone?: string;
  }) {
    this.filePath = params.filePath;
    if (params.databaseUrl) {
      this.pool = new Pool({ connectionString: params.databaseUrl, ssl: { rejectUnauthorized: false } });
    }
    this.supabaseUrl = params.supabaseUrl?.replace(/\/+$/, '');
    this.supabaseKey = params.supabaseServiceRoleKey;
    this.state = {
      gigs: [],
      keywords: [],
      alerts: [],
      inboxEvents: [],
      notificationSettings: {
        emailEnabled: Boolean(params.defaultEmail),
        alertEmail: params.defaultEmail ?? '',
        whatsappEnabled: false,
        whatsappPhone: params.defaultPhone ?? '',
        whatsappProvider: 'meta_cloud_api',
        seoDropThreshold: 10,
        ctrDropThreshold: 1.0
      },
      customSkills: [],
      uiLanguage: 'en'
    };
  }

  async init(): Promise<{ dbMode: 'postgres' | 'supabase_rest' | 'local_json' }> {
    if (this.pool) {
      await this.pool.query(`
        CREATE TABLE IF NOT EXISTS studio_state_store (
          id TEXT PRIMARY KEY,
          payload JSONB NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);
      const res = await this.pool.query<{ payload: Partial<StudioDatabaseState> }>(
        'SELECT payload FROM studio_state_store WHERE id = $1',
        ['default']
      );
      if (res.rows.length > 0 && res.rows[0]?.payload) {
        this.state = { ...this.state, ...res.rows[0].payload };
      } else {
        await this.persist();
      }
      return { dbMode: 'postgres' };
    }

    if (this.supabaseUrl && this.supabaseKey) {
      const res = await fetch(
        `${this.supabaseUrl}/rest/v1/studio_state_store?id=eq.default&select=payload`,
        {
          headers: {
            apikey: this.supabaseKey,
            Authorization: `Bearer ${this.supabaseKey}`
          }
        }
      );
      if (res.ok) {
        const rows = (await res.json()) as Array<{ payload?: Partial<StudioDatabaseState> }>;
        if (rows.length > 0 && rows[0]?.payload) {
          this.state = { ...this.state, ...rows[0].payload };
        } else {
          await this.persist();
        }
        return { dbMode: 'supabase_rest' };
      }
    }

    try {
      const raw = await fs.readFile(this.filePath, 'utf8');
      this.state = { ...this.state, ...JSON.parse(raw) };
    } catch {
      await this.persist();
    }
    return { dbMode: 'local_json' };
  }

  async close(): Promise<void> {
    if (this.pool) {
      await this.pool.end();
    }
  }

  private async persist(): Promise<void> {
    if (this.pool) {
      await this.pool.query(
        `INSERT INTO studio_state_store (id, payload, updated_at)
         VALUES ($1, $2::jsonb, NOW())
         ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
        ['default', JSON.stringify(this.state)]
      );
    } else if (this.supabaseUrl && this.supabaseKey) {
      await fetch(`${this.supabaseUrl}/rest/v1/studio_state_store`, {
        method: 'POST',
        headers: {
          apikey: this.supabaseKey,
          Authorization: `Bearer ${this.supabaseKey}`,
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates'
        },
        body: JSON.stringify({
          id: 'default',
          payload: this.state,
          updated_at: new Date().toISOString()
        })
      });
    }
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });
    await fs.writeFile(this.filePath, JSON.stringify(this.state, null, 2), 'utf8');
  }

  private async persistLocal(): Promise<void> {
    await this.persist();
  }

  getState(): StudioDatabaseState {
    return this.state;
  }

  async createGig(params: {
    skillCategory: SkillCategoryId;
    subSkillName: string;
    slotRole: StoredGig['slotRole'];
    subNicheAngle: SubNicheAngle;
    fiverrUrl?: string;
    publishedAt?: string;
    initialVersion: Omit<StoredGigVersion, 'versionNumber' | 'createdAt'>;
  }): Promise<StoredGig> {
    const now = new Date().toISOString();
    const gig: StoredGig = {
      id: crypto.randomUUID(),
      skillCategory: params.skillCategory,
      subSkillName: params.subSkillName,
      slotRole: params.slotRole,
      subNicheAngle: params.subNicheAngle,
      status: params.publishedAt ? 'active' : 'draft',
      fiverrUrl: params.fiverrUrl,
      publishedAt: params.publishedAt,
      currentVersionNumber: 1,
      versions: [
        {
          ...params.initialVersion,
          versionNumber: 1,
          createdAt: now
        }
      ],
      analytics: [],
      createdAt: now,
      updatedAt: now
    };
    this.state.gigs.push(gig);
    await this.persistLocal();
    return gig;
  }

  getGigById(id: string): StoredGig | undefined {
    return this.state.gigs.find((g) => g.id === id);
  }

  async deleteGig(id: string): Promise<boolean> {
    const before = this.state.gigs.length;
    this.state.gigs = this.state.gigs.filter((g) => g.id !== id);
    if (this.state.gigs.length === before) return false;
    await this.persistLocal();
    return true;
  }

  async addGigVersion(
    gigId: string,
    version: Omit<StoredGigVersion, 'versionNumber' | 'createdAt'>
  ): Promise<StoredGigVersion | undefined> {
    const gig = this.getGigById(gigId);
    if (!gig) return undefined;
    const now = new Date().toISOString();
    const nextVersionNumber = gig.versions.length + 1;
    const entry: StoredGigVersion = {
      ...version,
      versionNumber: nextVersionNumber,
      createdAt: now
    };
    gig.versions.push(entry);
    gig.currentVersionNumber = nextVersionNumber;
    gig.updatedAt = now;
    await this.persistLocal();
    return entry;
  }

  async addAnalyticsSnapshot(
    gigId: string,
    snapshot: AnalyticsSnapshotInput,
    diagnosis: RotationDiagnosis
  ): Promise<StoredGig | undefined> {
    const gig = this.getGigById(gigId);
    if (!gig) return undefined;
    const ctrPct =
      snapshot.impressions > 0
        ? Number(((snapshot.clicks / snapshot.impressions) * 100).toFixed(2))
        : 0;
    gig.analytics.push({ ...snapshot, ctrPct });
    gig.lastDiagnosis = diagnosis;
    if (diagnosis.signal === 'DEAD_GIG_ARCHIVE_AND_REBUILD') {
      gig.status = 'dead_rebuild';
    } else if (diagnosis.signal === 'PIVOT_RECOMMENDED' || diagnosis.signal === 'LOW_IMPRESSION_KEYWORD_MISMATCH') {
      gig.status = 'needs_pivot';
    }
    gig.updatedAt = new Date().toISOString();
    await this.persistLocal();
    return gig;
  }

  async upsertKeywordResearch(record: Omit<StoredKeywordRecord, 'id' | 'capturedAt'>): Promise<StoredKeywordRecord> {
    const now = new Date().toISOString();
    const existing = this.state.keywords.find(
      (k) => k.keyword.toLowerCase() === record.keyword.toLowerCase()
    );
    if (existing) {
      Object.assign(existing, record, { capturedAt: now });
      await this.persistLocal();
      return existing;
    }
    const created: StoredKeywordRecord = {
      id: crypto.randomUUID(),
      ...record,
      capturedAt: now
    };
    this.state.keywords.push(created);
    await this.persistLocal();
    return created;
  }

  async addAlert(alert: Omit<StoredAlert, 'id' | 'triggeredAt' | 'isResolved'>): Promise<StoredAlert> {
    const created: StoredAlert = {
      id: crypto.randomUUID(),
      ...alert,
      isResolved: false,
      triggeredAt: new Date().toISOString()
    };
    this.state.alerts.unshift(created);
    await this.persistLocal();
    return created;
  }

  async addInboxEvent(event: Omit<StoredInboxEvent, 'id'>): Promise<StoredInboxEvent> {
    const created: StoredInboxEvent = { id: crypto.randomUUID(), ...event };
    this.state.inboxEvents.unshift(created);
    await this.persistLocal();
    return created;
  }

  async updateNotificationSettings(patch: Partial<NotificationSettingsState>): Promise<NotificationSettingsState> {
    this.state.notificationSettings = { ...this.state.notificationSettings, ...patch };
    await this.persistLocal();
    return this.state.notificationSettings;
  }

  async addCustomSkill(name: string): Promise<string[]> {
    const clean = name.trim();
    if (clean && !this.state.customSkills.includes(clean)) {
      this.state.customSkills.push(clean);
      await this.persistLocal();
    }
    return this.state.customSkills;
  }
}
