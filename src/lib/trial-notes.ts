/**
 * Personal Trial Notes Store (pure serialization, validation, CSV formula-escape & safe storage fallback).
 * Stored exclusively in user's browser (IndexedDB with graceful in-memory fallback).
 * NEVER uploaded to any server, NEVER indexed by Pagefind or Sitemap.
 * All user text is rendered via textContent (never innerHTML) to prevent XSS.
 */

export const NOTES_SCHEMA_VERSION = 2;

export type DecisionStatus = 'undecided' | 'keep' | 'review' | 'drop';

export const DECISION_LABELS: Record<DecisionStatus, string> = {
  undecided: '未标记',
  keep: '拟留下',
  review: '待复核',
  drop: '拟放弃',
};

export interface TrialNote {
  id: string;
  schemaVersion: number;
  serviceName: string;
  deviceOs: string;
  noteDate: string; // YYYY-MM-DD
  trialStart: string;
  trialEnd: string;
  scene: string;
  experience: string;
  connectionIssues: string;
  subjectiveMemo: string;
  costRecord: string;
  renewalDate: string;
  refundSource: string;
  pendingChecks: string;
  decisionStatus: DecisionStatus;
  updatedAt: string; // YYYY-MM-DD HH:mm
}

export interface NotesExportBundle {
  app: 'vpnchecklist.com';
  schemaVersion: number;
  exportedAt: string;
  localOnlyNotice: string;
  notes: TrialNote[];
}

export function createEmptyNote(partial?: Partial<TrialNote>): TrialNote {
  const now = new Date();
  const dateStr = now.toISOString().slice(0, 10);
  const timeStr = `${dateStr} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  return {
    id: partial?.id || `note-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    schemaVersion: NOTES_SCHEMA_VERSION,
    serviceName: partial?.serviceName ?? '',
    deviceOs: partial?.deviceOs ?? '',
    noteDate: partial?.noteDate ?? dateStr,
    trialStart: partial?.trialStart ?? dateStr,
    trialEnd: partial?.trialEnd ?? '',
    scene: partial?.scene ?? '',
    experience: partial?.experience ?? '',
    connectionIssues: partial?.connectionIssues ?? '',
    subjectiveMemo: partial?.subjectiveMemo ?? '',
    costRecord: partial?.costRecord ?? '',
    renewalDate: partial?.renewalDate ?? '',
    refundSource: partial?.refundSource ?? '',
    pendingChecks: partial?.pendingChecks ?? '',
    decisionStatus: partial?.decisionStatus && ['undecided', 'keep', 'review', 'drop'].includes(partial.decisionStatus)
      ? partial.decisionStatus
      : 'undecided',
    updatedAt: partial?.updatedAt ?? timeStr,
  };
}

/** Migrate older record shapes safely to current schema version */
export function migrateNote(raw: unknown): TrialNote | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const str = (k: string, fallback = '') => (typeof obj[k] === 'string' ? obj[k] as string : fallback);
  const id = str('id').trim();
  if (!id) return null;
  const rawDecision = str('decisionStatus');
  const decisionStatus: DecisionStatus = ['undecided', 'keep', 'review', 'drop'].includes(rawDecision)
    ? (rawDecision as DecisionStatus)
    : 'undecided';
  return createEmptyNote({
    id,
    serviceName: str('serviceName') || str('service'),
    deviceOs: str('deviceOs') || str('device'),
    noteDate: str('noteDate') || new Date().toISOString().slice(0, 10),
    trialStart: str('trialStart'),
    trialEnd: str('trialEnd'),
    scene: str('scene'),
    experience: str('experience') || str('content'),
    connectionIssues: str('connectionIssues'),
    subjectiveMemo: str('subjectiveMemo') || str('memo'),
    costRecord: str('costRecord'),
    renewalDate: str('renewalDate'),
    refundSource: str('refundSource'),
    pendingChecks: str('pendingChecks'),
    decisionStatus,
    updatedAt: str('updatedAt') || new Date().toISOString().slice(0, 10),
  });
}

/** Neutralize spreadsheet formula injection characters (=, +, -, @, tab, CR) */
export function sanitizeCsvCell(value: string): string {
  let v = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(v)) {
    v = `'${v}`;
  }
  const escaped = v.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function exportNotesToCsv(notes: TrialNote[]): string {
  const headers = [
    'ID',
    '服务名称',
    '设备与系统',
    '记录日期',
    '试用开始',
    '试用结束',
    '使用场景',
    '个人体验',
    '连接问题',
    '主观备注',
    '费用记录',
    '续费日期',
    '退款条款来源',
    '待核验事项',
    '决定状态',
    '更新时间',
  ];
  const rows = notes.map((n) =>
    [
      n.id,
      n.serviceName,
      n.deviceOs,
      n.noteDate,
      n.trialStart,
      n.trialEnd,
      n.scene,
      n.experience,
      n.connectionIssues,
      n.subjectiveMemo,
      n.costRecord,
      n.renewalDate,
      n.refundSource,
      n.pendingChecks,
      DECISION_LABELS[n.decisionStatus || 'undecided'],
      n.updatedAt,
    ]
      .map(sanitizeCsvCell)
      .join(',')
  );
  // Prepend UTF-8 BOM for Excel Chinese readability
  return `\uFEFF${headers.map(sanitizeCsvCell).join(',')}\n${rows.join('\n')}`;
}

export function exportNotesToJson(notes: TrialNote[]): string {
  const bundle: NotesExportBundle = {
    app: 'vpnchecklist.com',
    schemaVersion: NOTES_SCHEMA_VERSION,
    exportedAt: new Date().toISOString().slice(0, 10),
    localOnlyNotice: '本文件仅存储用户本地试用笔记，请勿包含密码、银行卡或完整订阅链接。',
    notes,
  };
  return JSON.stringify(bundle, null, 2);
}

export function parseImportedNotesJson(jsonText: string): { notes: TrialNote[]; rejectedCount: number; error: string | null } {
  try {
    const data = JSON.parse(jsonText);
    const list = Array.isArray(data) ? data : (Array.isArray(data?.notes) ? data.notes : null);
    if (!list) {
      return { notes: [], rejectedCount: 0, error: 'JSON 格式不支持：需为笔记数组或包含 notes 字段的导出对象。' };
    }
    const notes: TrialNote[] = [];
    let rejectedCount = 0;
    for (const item of list) {
      const m = migrateNote(item);
      if (m) notes.push(m);
      else rejectedCount += 1;
    }
    return { notes, rejectedCount, error: null };
  } catch (err) {
    return { notes: [], rejectedCount: 0, error: `JSON 解析失败：${err instanceof Error ? err.message : String(err)}` };
  }
}

/** Escape HTML for safe plain-text display when building templates (preferred: use DOM textContent) */
export function escapePlainText(value: string): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Basic warning detector for accidental secrets typed by user (does NOT store/send) */
export function detectPotentialSecret(text: string): string | null {
  const t = String(text ?? '');
  if (/https?:\/\/[^\s]*?(token=|sub=|subscribe\?)/i.test(t)) {
    return '检测到类似完整订阅链接的内容：请勿在笔记中保存订阅凭据或密钥。';
  }
  if (/\b(?:\d[ -]*?){13,16}\b/.test(t)) {
    return '检测到疑似银行卡号数字串：请勿在试用笔记中保存支付信息。';
  }
  if (/(password|passwd|密码)\s*[:：=]\s*\S+/i.test(t)) {
    return '检测到疑似密码记录：请勿在此记录账户密码。';
  }
  return null;
}

/** Escape RFC 5545 iCalendar text fields and strip control newlines */
function escapeIcsText(value: string): string {
  return String(value ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .slice(0, 200);
}

/**
 * Generate a local RFC 5545 .ics calendar file containing 48-hour-advance
 * cancellation/review reminders for notes with valid YYYY-MM-DD renewalDate.
 * Runs 100% locally in browser — NEVER uploads anything.
 */
export function generateRenewalIcs(notes: TrialNote[]): { ics: string; eventCount: number } {
  const dtStamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//vpnchecklist.com//Personal Trial Reminders//ZH',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
  ];
  let eventCount = 0;

  for (const n of notes) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((n.renewalDate || '').trim());
    if (!m) continue;
    const year = Number(m[1]);
    const month = Number(m[2]);
    const day = Number(m[3]);
    const checkDate = new Date(Date.UTC(year, month - 1, day));
    if (
      checkDate.getUTCFullYear() !== year ||
      checkDate.getUTCMonth() !== month - 1 ||
      checkDate.getUTCDate() !== day
    ) {
      continue;
    }
    const nextDate = new Date(Date.UTC(year, month - 1, day + 1));
    const fmt = (d: Date) =>
      `${String(d.getUTCFullYear()).padStart(4, '0')}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;
    const safeService = escapeIcsText(n.serviceName || '未命名订阅服务');
    const safeDesc = escapeIcsText(
      `请核查自动续费开关、退款窗口与最新续费金额（来源：${n.refundSource || '待确认'}；费用：${n.costRecord || '未知'}；状态：${DECISION_LABELS[n.decisionStatus || 'undecided']}）。本提醒由本地浏览器导出，不含任何账号凭据。`
    );
    const uid = `${n.id.replace(/[^a-zA-Z0-9_-]/g, '')}@local.vpnchecklist.com`;

    lines.push(
      'BEGIN:VEVENT',
      `UID:${uid}`,
      `DTSTAMP:${dtStamp}`,
      `DTSTART;VALUE=DATE:${fmt(checkDate)}`,
      `DTEND;VALUE=DATE:${fmt(nextDate)}`,
      `SUMMARY:续费核查提醒：${safeService}`,
      `DESCRIPTION:${safeDesc}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'TRIGGER:-P2D',
      `DESCRIPTION:距 ${safeService} 预计续费日仅剩 48 小时，请决定继续或退订。`,
      'END:VALARM',
      'END:VEVENT'
    );
    eventCount += 1;
  }

  lines.push('END:VCALENDAR');
  return { ics: lines.join('\r\n') + '\r\n', eventCount };
}

/** Unified IndexedDB + graceful in-memory fallback interface */
export interface NotesAdapter {
  persistent: boolean;
  loadAll(): Promise<TrialNote[]>;
  saveNote(note: TrialNote): Promise<void>;
  deleteNote(id: string): Promise<void>;
  clearAll(): Promise<void>;
  saveChecklist(state: Record<string, string>): Promise<void>;
  loadChecklist(): Promise<Record<string, string>>;
}

const DB_NAME = 'vpnchecklist-local-v1';
const DB_VERSION = 1;
const STORE_NOTES = 'personalTrialNotes';
const STORE_META = 'personalMeta';

export function createBrowserNotesAdapter(): NotesAdapter {
  const memoryNotes = new Map<string, TrialNote>();
  let memoryChecklist: Record<string, string> = {};

  function openDb(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('IndexedDB unavailable'));
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NOTES)) {
          db.createObjectStore(STORE_NOTES, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_META)) {
          db.createObjectStore(STORE_META, { keyPath: 'key' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('IndexedDB open failed'));
    });
  }

  let persistent = typeof indexedDB !== 'undefined';

  async function withStore<T>(
    storeName: string,
    mode: IDBTransactionMode,
    fn: (store: IDBObjectStore) => IDBRequest<T>
  ): Promise<T> {
    const db = await openDb();
    return new Promise<T>((resolve, reject) => {
      const tx = db.transaction(storeName, mode);
      const store = tx.objectStore(storeName);
      const req = fn(store);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => db.close();
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  }

  const adapter: NotesAdapter = {
    get persistent() {
      return persistent;
    },
    async loadAll(): Promise<TrialNote[]> {
      if (!persistent) return Array.from(memoryNotes.values());
      try {
        const rows = await withStore<unknown[]>(STORE_NOTES, 'readonly', (s) => s.getAll());
        const out: TrialNote[] = [];
        for (const r of rows ?? []) {
          const m = migrateNote(r);
          if (m) out.push(m);
        }
        out.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
        return out;
      } catch {
        persistent = false;
        return Array.from(memoryNotes.values());
      }
    },
    async saveNote(note: TrialNote): Promise<void> {
      const normalized = createEmptyNote({
        ...note,
        updatedAt: `${new Date().toISOString().slice(0, 10)} ${String(new Date().getHours()).padStart(2, '0')}:${String(new Date().getMinutes()).padStart(2, '0')}`,
      });
      memoryNotes.set(normalized.id, normalized);
      if (!persistent) return;
      try {
        await withStore(STORE_NOTES, 'readwrite', (s) => s.put(normalized));
      } catch {
        persistent = false;
      }
    },
    async deleteNote(id: string): Promise<void> {
      memoryNotes.delete(id);
      if (!persistent) return;
      try {
        await withStore(STORE_NOTES, 'readwrite', (s) => s.delete(id));
      } catch {
        persistent = false;
      }
    },
    async clearAll(): Promise<void> {
      memoryNotes.clear();
      if (!persistent) return;
      try {
        await withStore(STORE_NOTES, 'readwrite', (s) => s.clear());
      } catch {
        persistent = false;
      }
    },
    async saveChecklist(state: Record<string, string>): Promise<void> {
      memoryChecklist = { ...state };
      if (!persistent) return;
      try {
        await withStore(STORE_META, 'readwrite', (s) => s.put({ key: 'checklistStatuses', value: memoryChecklist }));
      } catch {
        persistent = false;
      }
    },
    async loadChecklist(): Promise<Record<string, string>> {
      if (!persistent) return { ...memoryChecklist };
      try {
        const row = await withStore<{ key: string; value: Record<string, string> } | undefined>(
          STORE_META,
          'readonly',
          (s) => s.get('checklistStatuses')
        );
        return row?.value ? { ...row.value } : { ...memoryChecklist };
      } catch {
        persistent = false;
        return { ...memoryChecklist };
      }
    },
  };
  return adapter;
}
