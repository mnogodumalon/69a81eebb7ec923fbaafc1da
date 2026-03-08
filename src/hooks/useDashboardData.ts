import { useState, useEffect, useMemo, useCallback } from 'react';
import type { Kursleiter, Anmeldungen, Kurse } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';

export function useDashboardData() {
  const [kursleiter, setKursleiter] = useState<Kursleiter[]>([]);
  const [anmeldungen, setAnmeldungen] = useState<Anmeldungen[]>([]);
  const [kurse, setKurse] = useState<Kurse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      const [kursleiterData, anmeldungenData, kurseData] = await Promise.all([
        LivingAppsService.getKursleiter(),
        LivingAppsService.getAnmeldungen(),
        LivingAppsService.getKurse(),
      ]);
      setKursleiter(kursleiterData);
      setAnmeldungen(anmeldungenData);
      setKurse(kurseData);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Fehler beim Laden der Daten'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const kursleiterMap = useMemo(() => {
    const m = new Map<string, Kursleiter>();
    kursleiter.forEach(r => m.set(r.record_id, r));
    return m;
  }, [kursleiter]);

  const kurseMap = useMemo(() => {
    const m = new Map<string, Kurse>();
    kurse.forEach(r => m.set(r.record_id, r));
    return m;
  }, [kurse]);

  return { kursleiter, setKursleiter, anmeldungen, setAnmeldungen, kurse, setKurse, loading, error, fetchAll, kursleiterMap, kurseMap };
}