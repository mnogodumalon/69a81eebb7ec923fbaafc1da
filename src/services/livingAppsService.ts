// AUTOMATICALLY GENERATED SERVICE
import { APP_IDS, LOOKUP_OPTIONS, FIELD_TYPES } from '@/types/app';
import type { Kursleiter, Anmeldungen, Kurse } from '@/types/app';

// Base Configuration
const API_BASE_URL = 'https://ci04.ci.xist4c.de/rest';

// --- HELPER FUNCTIONS ---
export function extractRecordId(url: unknown): string | null {
  if (!url) return null;
  if (typeof url !== 'string') return null;
  const match = url.match(/([a-f0-9]{24})$/i);
  return match ? match[1] : null;
}

export function createRecordUrl(appId: string, recordId: string): string {
  return `https://ci04.ci.xist4c.de/rest/apps/${appId}/records/${recordId}`;
}

async function callApi(method: string, endpoint: string, data?: any) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',  // Nutze Session Cookies für Auth
    body: data ? JSON.stringify(data) : undefined
  });
  if (!response.ok) throw new Error(await response.text());
  // DELETE returns often empty body or simple status
  if (method === 'DELETE') return true;
  return response.json();
}

/** Upload a file to LivingApps. Returns the file URL for use in record fields. */
export async function uploadFile(file: File | Blob, filename?: string): Promise<string> {
  const formData = new FormData();
  formData.append('file', file, filename ?? (file instanceof File ? file.name : 'upload'));
  const res = await fetch(`${API_BASE_URL}/files`, {
    method: 'POST',
    credentials: 'include',
    body: formData,
  });
  if (!res.ok) throw new Error(`File upload failed: ${res.status}`);
  const data = await res.json();
  return data.url;
}

function enrichLookupFields<T extends { fields: Record<string, unknown> }>(
  records: T[], entityKey: string
): T[] {
  const opts = LOOKUP_OPTIONS[entityKey];
  if (!opts) return records;
  return records.map(r => {
    const fields = { ...r.fields };
    for (const [fieldKey, options] of Object.entries(opts)) {
      const val = fields[fieldKey];
      if (typeof val === 'string') {
        const m = options.find(o => o.key === val);
        fields[fieldKey] = m ?? { key: val, label: val };
      } else if (Array.isArray(val)) {
        fields[fieldKey] = val.map(v => {
          if (typeof v === 'string') {
            const m = options.find(o => o.key === v);
            return m ?? { key: v, label: v };
          }
          return v;
        });
      }
    }
    return { ...r, fields } as T;
  });
}

/** Normalize fields for API writes: strip lookup objects to keys, fix date formats. */
export function cleanFieldsForApi(
  fields: Record<string, unknown>,
  entityKey: string
): Record<string, unknown> {
  const clean: Record<string, unknown> = { ...fields };
  for (const [k, v] of Object.entries(clean)) {
    if (v && typeof v === 'object' && !Array.isArray(v) && 'key' in v) clean[k] = (v as any).key;
    if (Array.isArray(v)) clean[k] = v.map((item: any) => item && typeof item === 'object' && 'key' in item ? item.key : item);
  }
  const types = FIELD_TYPES[entityKey];
  if (types) {
    for (const [k, ft] of Object.entries(types)) {
      const val = clean[k];
      if (typeof val !== 'string' || !val) continue;
      if (ft === 'date/datetimeminute') clean[k] = val.slice(0, 16);
      else if (ft === 'date/date') clean[k] = val.slice(0, 10);
    }
  }
  return clean;
}

let _cachedUserProfile: Record<string, unknown> | null = null;

export async function getUserProfile(): Promise<Record<string, unknown>> {
  if (_cachedUserProfile) return _cachedUserProfile;
  const raw = await callApi('GET', '/user');
  const skip = new Set(['id', 'image', 'lang', 'gender', 'title', 'fax', 'menus', 'initials']);
  const data: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (v != null && !skip.has(k)) data[k] = v;
  }
  _cachedUserProfile = data;
  return data;
}

export class LivingAppsService {
  // --- KURSLEITER ---
  static async getKursleiter(): Promise<Kursleiter[]> {
    const data = await callApi('GET', `/apps/${APP_IDS.KURSLEITER}/records`);
    const records = Object.entries(data).map(([id, rec]: [string, any]) => ({
      record_id: id, ...rec
    })) as Kursleiter[];
    return enrichLookupFields(records, 'kursleiter');
  }
  static async getKursleiterEntry(id: string): Promise<Kursleiter | undefined> {
    const data = await callApi('GET', `/apps/${APP_IDS.KURSLEITER}/records/${id}`);
    const record = { record_id: data.id, ...data } as Kursleiter;
    return enrichLookupFields([record], 'kursleiter')[0];
  }
  static async createKursleiterEntry(fields: Kursleiter['fields']) {
    return callApi('POST', `/apps/${APP_IDS.KURSLEITER}/records`, { fields });
  }
  static async updateKursleiterEntry(id: string, fields: Partial<Kursleiter['fields']>) {
    return callApi('PATCH', `/apps/${APP_IDS.KURSLEITER}/records/${id}`, { fields });
  }
  static async deleteKursleiterEntry(id: string) {
    return callApi('DELETE', `/apps/${APP_IDS.KURSLEITER}/records/${id}`);
  }

  // --- ANMELDUNGEN ---
  static async getAnmeldungen(): Promise<Anmeldungen[]> {
    const data = await callApi('GET', `/apps/${APP_IDS.ANMELDUNGEN}/records`);
    const records = Object.entries(data).map(([id, rec]: [string, any]) => ({
      record_id: id, ...rec
    })) as Anmeldungen[];
    return enrichLookupFields(records, 'anmeldungen');
  }
  static async getAnmeldungenEntry(id: string): Promise<Anmeldungen | undefined> {
    const data = await callApi('GET', `/apps/${APP_IDS.ANMELDUNGEN}/records/${id}`);
    const record = { record_id: data.id, ...data } as Anmeldungen;
    return enrichLookupFields([record], 'anmeldungen')[0];
  }
  static async createAnmeldungenEntry(fields: Anmeldungen['fields']) {
    return callApi('POST', `/apps/${APP_IDS.ANMELDUNGEN}/records`, { fields });
  }
  static async updateAnmeldungenEntry(id: string, fields: Partial<Anmeldungen['fields']>) {
    return callApi('PATCH', `/apps/${APP_IDS.ANMELDUNGEN}/records/${id}`, { fields });
  }
  static async deleteAnmeldungenEntry(id: string) {
    return callApi('DELETE', `/apps/${APP_IDS.ANMELDUNGEN}/records/${id}`);
  }

  // --- KURSE ---
  static async getKurse(): Promise<Kurse[]> {
    const data = await callApi('GET', `/apps/${APP_IDS.KURSE}/records`);
    const records = Object.entries(data).map(([id, rec]: [string, any]) => ({
      record_id: id, ...rec
    })) as Kurse[];
    return enrichLookupFields(records, 'kurse');
  }
  static async getKurseEntry(id: string): Promise<Kurse | undefined> {
    const data = await callApi('GET', `/apps/${APP_IDS.KURSE}/records/${id}`);
    const record = { record_id: data.id, ...data } as Kurse;
    return enrichLookupFields([record], 'kurse')[0];
  }
  static async createKurseEntry(fields: Kurse['fields']) {
    return callApi('POST', `/apps/${APP_IDS.KURSE}/records`, { fields });
  }
  static async updateKurseEntry(id: string, fields: Partial<Kurse['fields']>) {
    return callApi('PATCH', `/apps/${APP_IDS.KURSE}/records/${id}`, { fields });
  }
  static async deleteKurseEntry(id: string) {
    return callApi('DELETE', `/apps/${APP_IDS.KURSE}/records/${id}`);
  }

}