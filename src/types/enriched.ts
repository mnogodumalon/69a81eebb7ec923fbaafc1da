import type { Anmeldungen, Kurse } from './app';

export type EnrichedAnmeldungen = Anmeldungen & {
  kursName: string;
};

export type EnrichedKurse = Kurse & {
  kursleiterName: string;
};
