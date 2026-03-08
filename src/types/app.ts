// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
export type GeoLocation = { lat: number; long: number; info?: string };

export interface Kursleiter {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    vorname?: string;
    nachname?: string;
    email?: string;
    telefon?: string;
    qualifikationen?: string;
    erfahrung?: string;
    verfuegbarkeit?: string;
  };
}

export interface Anmeldungen {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    kurs?: string; // applookup -> URL zu 'Kurse' Record
    teilnehmer_vorname?: string;
    teilnehmer_nachname?: string;
    teilnehmer_email?: string;
    teilnehmer_telefon?: string;
    anmeldedatum?: string; // Format: YYYY-MM-DD oder ISO String
    notfallkontakt?: string;
    besondere_anforderungen?: string;
    zahlungsstatus?: LookupValue;
  };
}

export interface Kurse {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    kursname?: string;
    beschreibung?: string;
    yogastil?: LookupValue;
    kursleiter?: string; // applookup -> URL zu 'Kursleiter' Record
    startdatum?: string; // Format: YYYY-MM-DD oder ISO String
    enddatum?: string; // Format: YYYY-MM-DD oder ISO String
    wochentag?: LookupValue;
    uhrzeit?: string;
    dauer?: number;
    raum?: string;
    max_teilnehmer?: number;
    preis?: number;
  };
}

export const APP_IDS = {
  KURSLEITER: '69a81ebb30f77a570deada50',
  ANMELDUNGEN: '69a81ec110e90c00a8dcc8ea',
  KURSE: '69a81ec08d81c497f01ec8fc',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  anmeldungen: {
    zahlungsstatus: [{ key: "ausstehend", label: "Ausstehend" }, { key: "bezahlt", label: "Bezahlt" }, { key: "teilweise", label: "Teilweise bezahlt" }, { key: "storniert", label: "Storniert" }],
  },
  kurse: {
    yogastil: [{ key: "hatha", label: "Hatha Yoga" }, { key: "vinyasa", label: "Vinyasa Flow" }, { key: "yin", label: "Yin Yoga" }, { key: "ashtanga", label: "Ashtanga Yoga" }, { key: "kundalini", label: "Kundalini Yoga" }, { key: "restorative", label: "Restorative Yoga" }, { key: "power", label: "Power Yoga" }, { key: "nidra", label: "Yoga Nidra" }],
    wochentag: [{ key: "montag", label: "Montag" }, { key: "dienstag", label: "Dienstag" }, { key: "mittwoch", label: "Mittwoch" }, { key: "donnerstag", label: "Donnerstag" }, { key: "freitag", label: "Freitag" }, { key: "samstag", label: "Samstag" }, { key: "sonntag", label: "Sonntag" }],
  },
};

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'kursleiter': {
    'vorname': 'string/text',
    'nachname': 'string/text',
    'email': 'string/email',
    'telefon': 'string/tel',
    'qualifikationen': 'string/textarea',
    'erfahrung': 'string/textarea',
    'verfuegbarkeit': 'string/textarea',
  },
  'anmeldungen': {
    'kurs': 'applookup/select',
    'teilnehmer_vorname': 'string/text',
    'teilnehmer_nachname': 'string/text',
    'teilnehmer_email': 'string/email',
    'teilnehmer_telefon': 'string/tel',
    'anmeldedatum': 'date/date',
    'notfallkontakt': 'string/text',
    'besondere_anforderungen': 'string/textarea',
    'zahlungsstatus': 'lookup/select',
  },
  'kurse': {
    'kursname': 'string/text',
    'beschreibung': 'string/textarea',
    'yogastil': 'lookup/select',
    'kursleiter': 'applookup/select',
    'startdatum': 'date/date',
    'enddatum': 'date/date',
    'wochentag': 'lookup/select',
    'uhrzeit': 'string/text',
    'dauer': 'number',
    'raum': 'string/text',
    'max_teilnehmer': 'number',
    'preis': 'number',
  },
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateKursleiter = StripLookup<Kursleiter['fields']>;
export type CreateAnmeldungen = StripLookup<Anmeldungen['fields']>;
export type CreateKurse = StripLookup<Kurse['fields']>;