import { useState, useMemo, useCallback } from 'react';
import { useDashboardData } from '@/hooks/useDashboardData';
import { enrichAnmeldungen, enrichKurse } from '@/lib/enrich';
import type { EnrichedKurse } from '@/types/enriched';
import type { Kurse, Anmeldungen } from '@/types/app';
import { APP_IDS, LOOKUP_OPTIONS } from '@/types/app';
import { LivingAppsService, extractRecordId, createRecordUrl } from '@/services/livingAppsService';
import { formatDate, formatCurrency } from '@/lib/formatters';
import { AI_PHOTO_SCAN } from '@/config/ai-features';
import { KurseDialog } from '@/components/dialogs/KurseDialog';
import { AnmeldungenDialog } from '@/components/dialogs/AnmeldungenDialog';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { StatCard } from '@/components/StatCard';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  AlertCircle, Plus, Calendar, Users, BookOpen, TrendingUp,
  Clock, MapPin, Euro, ChevronRight, Pencil, Trash2, X,
  User, CheckCircle2, AlertTriangle
} from 'lucide-react';

const DAYS_ORDER = ['montag', 'dienstag', 'mittwoch', 'donnerstag', 'freitag', 'samstag', 'sonntag'];
const DAYS_SHORT: Record<string, string> = {
  montag: 'Mo', dienstag: 'Di', mittwoch: 'Mi',
  donnerstag: 'Do', freitag: 'Fr', samstag: 'Sa', sonntag: 'So'
};
const DAYS_FULL: Record<string, string> = {
  montag: 'Montag', dienstag: 'Dienstag', mittwoch: 'Mittwoch',
  donnerstag: 'Donnerstag', freitag: 'Freitag', samstag: 'Samstag', sonntag: 'Sonntag'
};
const STIL_COLORS: Record<string, string> = {
  hatha: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  vinyasa: 'bg-blue-100 text-blue-800 border-blue-200',
  yin: 'bg-violet-100 text-violet-800 border-violet-200',
  ashtanga: 'bg-orange-100 text-orange-800 border-orange-200',
  kundalini: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  restorative: 'bg-pink-100 text-pink-800 border-pink-200',
  power: 'bg-red-100 text-red-800 border-red-200',
  nidra: 'bg-indigo-100 text-indigo-800 border-indigo-200',
};

export default function DashboardOverview() {
  const {
    kursleiter, anmeldungen, kurse,
    kursleiterMap, kurseMap,
    loading, error, fetchAll,
  } = useDashboardData();

  // ALL hooks MUST be before early returns
  const [selectedKurs, setSelectedKurs] = useState<EnrichedKurse | null>(null);
  const [kurseDialogOpen, setKurseDialogOpen] = useState(false);
  const [editKurs, setEditKurs] = useState<Kurse | null>(null);
  const [deleteKurs, setDeleteKurs] = useState<Kurse | null>(null);
  const [anmeldungDialogOpen, setAnmeldungDialogOpen] = useState(false);
  const [preselectedKursId, setPreselectedKursId] = useState<string | undefined>(undefined);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [deleteAnmeldung, setDeleteAnmeldung] = useState<Anmeldungen | null>(null);

  const enrichedKurse = useMemo(
    () => enrichKurse(kurse, { kursleiterMap }),
    [kurse, kursleiterMap]
  );
  const enrichedAnmeldungen = useMemo(
    () => enrichAnmeldungen(anmeldungen, { kurseMap }),
    [anmeldungen, kurseMap]
  );

  const kurseTeilnehmerMap = useMemo(() => {
    const m = new Map<string, number>();
    anmeldungen.forEach(a => {
      const id = extractRecordId(a.fields.kurs);
      if (id) m.set(id, (m.get(id) ?? 0) + 1);
    });
    return m;
  }, [anmeldungen]);

  const byDay = useMemo(() => {
    const m: Record<string, EnrichedKurse[]> = {};
    DAYS_ORDER.forEach(d => { m[d] = []; });
    enrichedKurse.forEach(k => {
      const day = k.fields.wochentag?.key;
      if (day && m[day]) m[day].push(k);
    });
    DAYS_ORDER.forEach(d => {
      m[d].sort((a, b) => (a.fields.uhrzeit ?? '').localeCompare(b.fields.uhrzeit ?? ''));
    });
    return m;
  }, [enrichedKurse]);

  const activeDays = useMemo(() => DAYS_ORDER.filter(d => byDay[d].length > 0), [byDay]);

  const selectedKursAnmeldungen = useMemo(() => {
    if (!selectedKurs) return [];
    return enrichedAnmeldungen.filter(a => {
      const id = extractRecordId(a.fields.kurs);
      return id === selectedKurs.record_id;
    });
  }, [selectedKurs, enrichedAnmeldungen]);

  const stats = useMemo(() => {
    const totalKapazitaet = kurse.reduce((s, k) => s + (k.fields.max_teilnehmer ?? 0), 0);
    const totalBuchungen = anmeldungen.length;
    const bezahlt = anmeldungen.filter(a => a.fields.zahlungsstatus?.key === 'bezahlt').length;
    const ausstehend = anmeldungen.filter(a => a.fields.zahlungsstatus?.key === 'ausstehend').length;
    return { totalKapazitaet, totalBuchungen, bezahlt, ausstehend };
  }, [kurse, anmeldungen]);

  const handleCreateKurs = useCallback(async (fields: Kurse['fields']) => {
    await LivingAppsService.createKurseEntry(fields);
    fetchAll();
  }, [fetchAll]);

  const handleEditKurs = useCallback(async (fields: Kurse['fields']) => {
    if (!editKurs) return;
    await LivingAppsService.updateKurseEntry(editKurs.record_id, fields);
    fetchAll();
    setEditKurs(null);
    if (selectedKurs?.record_id === editKurs.record_id) setSelectedKurs(null);
  }, [editKurs, fetchAll, selectedKurs]);

  const handleDeleteKurs = useCallback(async () => {
    if (!deleteKurs) return;
    await LivingAppsService.deleteKurseEntry(deleteKurs.record_id);
    fetchAll();
    if (selectedKurs?.record_id === deleteKurs.record_id) setSelectedKurs(null);
    setDeleteKurs(null);
  }, [deleteKurs, fetchAll, selectedKurs]);

  const handleCreateAnmeldung = useCallback(async (fields: Anmeldungen['fields']) => {
    await LivingAppsService.createAnmeldungenEntry(fields);
    fetchAll();
  }, [fetchAll]);

  const handleDeleteAnmeldung = useCallback(async () => {
    if (!deleteAnmeldung) return;
    await LivingAppsService.deleteAnmeldungenEntry(deleteAnmeldung.record_id);
    fetchAll();
    setDeleteAnmeldung(null);
  }, [deleteAnmeldung, fetchAll]);

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  const displayDays = selectedDay ? [selectedDay] : activeDays;
  const selectedKursForDetail = selectedKurs
    ? enrichedKurse.find(k => k.record_id === selectedKurs.record_id) ?? selectedKurs
    : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Stundenplan</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {kurse.length} Kurse · {kursleiter.length} Kursleiter · {anmeldungen.length} Anmeldungen
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => { setAnmeldungDialogOpen(true); setPreselectedKursId(undefined); }}
          >
            <Plus size={15} className="mr-1.5" />
            Anmeldung
          </Button>
          <Button size="sm" onClick={() => { setEditKurs(null); setKurseDialogOpen(true); }}>
            <Plus size={15} className="mr-1.5" />
            Neuer Kurs
          </Button>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          title="Kurse gesamt"
          value={String(kurse.length)}
          description={`${activeDays.length} aktive Tage`}
          icon={<BookOpen size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Teilnehmer"
          value={String(anmeldungen.length)}
          description={`von ${stats.totalKapazitaet} Plätzen`}
          icon={<Users size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Bezahlt"
          value={String(stats.bezahlt)}
          description={`${stats.ausstehend} ausstehend`}
          icon={<CheckCircle2 size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Kursleiter"
          value={String(kursleiter.length)}
          description="im Team"
          icon={<User size={18} className="text-muted-foreground" />}
        />
      </div>

      {/* Day filter pills */}
      {activeDays.length > 0 && (
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => setSelectedDay(null)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors border ${
              !selectedDay
                ? 'bg-primary text-primary-foreground border-primary'
                : 'bg-background text-muted-foreground border-border hover:border-primary/50 hover:text-foreground'
            }`}
          >
            Alle Tage
          </button>
          {activeDays.map(d => (
            <button
              key={d}
              onClick={() => setSelectedDay(selectedDay === d ? null : d)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors border ${
                selectedDay === d
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'bg-background text-muted-foreground border-border hover:border-primary/50 hover:text-foreground'
              }`}
            >
              {DAYS_FULL[d]}
              <span className="ml-1.5 opacity-70">{byDay[d].length}</span>
            </button>
          ))}
        </div>
      )}

      {/* Main layout: schedule + detail panel */}
      <div className={`flex gap-5 ${selectedKursForDetail ? 'flex-col lg:flex-row' : ''}`}>
        {/* Weekly schedule */}
        <div className={`flex-1 min-w-0 ${kurse.length === 0 ? 'w-full' : ''}`}>
          {kurse.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-border bg-muted/20 flex flex-col items-center justify-center py-20 gap-4">
              <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center">
                <Calendar size={26} className="text-primary" />
              </div>
              <div className="text-center">
                <p className="font-semibold text-foreground">Noch keine Kurse</p>
                <p className="text-sm text-muted-foreground mt-1">Erstelle deinen ersten Kurs</p>
              </div>
              <Button onClick={() => { setEditKurs(null); setKurseDialogOpen(true); }}>
                <Plus size={15} className="mr-1.5" /> Kurs erstellen
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {displayDays.map(day => (
                <div key={day}>
                  {/* Day header */}
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <span className="text-xs font-bold text-primary">{DAYS_SHORT[day]}</span>
                    </div>
                    <h2 className="text-sm font-semibold text-foreground">{DAYS_FULL[day]}</h2>
                    <div className="flex-1 h-px bg-border" />
                    <span className="text-xs text-muted-foreground">{byDay[day].length} Kurs{byDay[day].length !== 1 ? 'e' : ''}</span>
                  </div>
                  {/* Courses for this day */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 pl-11">
                    {byDay[day].map(kurs => {
                      const teilnehmer = kurseTeilnehmerMap.get(kurs.record_id) ?? 0;
                      const max = kurs.fields.max_teilnehmer ?? 0;
                      const fillPct = max > 0 ? Math.min(100, Math.round((teilnehmer / max) * 100)) : 0;
                      const stilKey = kurs.fields.yogastil?.key ?? '';
                      const stilColor = STIL_COLORS[stilKey] ?? 'bg-muted text-muted-foreground border-muted';
                      const isSelected = selectedKursForDetail?.record_id === kurs.record_id;
                      const isFull = max > 0 && teilnehmer >= max;
                      return (
                        <button
                          key={kurs.record_id}
                          onClick={() => setSelectedKurs(isSelected ? null : kurs)}
                          className={`text-left rounded-xl border p-4 transition-all group relative ${
                            isSelected
                              ? 'border-primary bg-primary/5 shadow-sm ring-1 ring-primary/20'
                              : 'border-border bg-card hover:border-primary/40 hover:shadow-sm'
                          }`}
                        >
                          {/* Stil badge */}
                          {kurs.fields.yogastil && (
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border mb-2.5 ${stilColor}`}>
                              {kurs.fields.yogastil.label}
                            </span>
                          )}
                          <h3 className="font-semibold text-sm text-foreground truncate pr-6">
                            {kurs.fields.kursname ?? 'Unbenannter Kurs'}
                          </h3>
                          <div className="mt-2 space-y-1.5">
                            {kurs.fields.uhrzeit && (
                              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                <Clock size={11} />
                                <span>{kurs.fields.uhrzeit}{kurs.fields.dauer ? ` · ${kurs.fields.dauer} Min` : ''}</span>
                              </div>
                            )}
                            {kurs.fields.raum && (
                              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                <MapPin size={11} />
                                <span className="truncate">{kurs.fields.raum}</span>
                              </div>
                            )}
                            {kurs.kursleiterName && (
                              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                <User size={11} />
                                <span className="truncate">{kurs.kursleiterName}</span>
                              </div>
                            )}
                          </div>
                          {/* Capacity bar */}
                          {max > 0 && (
                            <div className="mt-3">
                              <div className="flex items-center justify-between mb-1">
                                <span className="text-xs text-muted-foreground">{teilnehmer}/{max} Plätze</span>
                                {isFull && (
                                  <span className="text-xs font-medium text-destructive">Ausgebucht</span>
                                )}
                              </div>
                              <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                                <div
                                  className={`h-full rounded-full transition-all ${
                                    fillPct >= 90 ? 'bg-destructive' : fillPct >= 60 ? 'bg-amber-500' : 'bg-primary'
                                  }`}
                                  style={{ width: `${fillPct}%` }}
                                />
                              </div>
                            </div>
                          )}
                          {/* Action buttons */}
                          <div className="absolute top-3 right-3 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                              onClick={e => { e.stopPropagation(); setEditKurs(kurs); setKurseDialogOpen(true); }}
                              className="p-1 rounded-lg hover:bg-accent transition-colors"
                            >
                              <Pencil size={12} className="text-muted-foreground" />
                            </button>
                            <button
                              onClick={e => { e.stopPropagation(); setDeleteKurs(kurs); }}
                              className="p-1 rounded-lg hover:bg-destructive/10 transition-colors"
                            >
                              <Trash2 size={12} className="text-destructive" />
                            </button>
                          </div>
                        </button>
                      );
                    })}
                    {/* Add course for this day */}
                    <button
                      onClick={() => { setEditKurs(null); setKurseDialogOpen(true); }}
                      className="rounded-xl border-2 border-dashed border-border/60 p-4 text-xs text-muted-foreground hover:border-primary/40 hover:text-primary transition-all flex items-center justify-center gap-2 min-h-[80px]"
                    >
                      <Plus size={14} />
                      Kurs hinzufügen
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Detail panel */}
        {selectedKursForDetail && (
          <div className="w-full lg:w-80 xl:w-96 shrink-0">
            <div className="rounded-2xl border bg-card sticky top-6">
              {/* Panel header */}
              <div className="flex items-start justify-between p-5 border-b">
                <div className="flex-1 min-w-0 pr-2">
                  {selectedKursForDetail.fields.yogastil && (
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border mb-2 ${STIL_COLORS[selectedKursForDetail.fields.yogastil.key] ?? 'bg-muted text-muted-foreground border-muted'}`}>
                      {selectedKursForDetail.fields.yogastil.label}
                    </span>
                  )}
                  <h2 className="font-bold text-foreground truncate">
                    {selectedKursForDetail.fields.kursname ?? 'Kurs'}
                  </h2>
                </div>
                <div className="flex gap-1 shrink-0">
                  <button
                    onClick={() => { setEditKurs(selectedKursForDetail); setKurseDialogOpen(true); }}
                    className="p-1.5 rounded-lg hover:bg-accent transition-colors"
                  >
                    <Pencil size={14} className="text-muted-foreground" />
                  </button>
                  <button
                    onClick={() => setSelectedKurs(null)}
                    className="p-1.5 rounded-lg hover:bg-accent transition-colors"
                  >
                    <X size={14} className="text-muted-foreground" />
                  </button>
                </div>
              </div>

              {/* Info grid */}
              <div className="p-5 space-y-3 border-b">
                {selectedKursForDetail.fields.beschreibung && (
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {selectedKursForDetail.fields.beschreibung}
                  </p>
                )}
                <div className="grid grid-cols-2 gap-2 text-sm">
                  {selectedKursForDetail.fields.wochentag && (
                    <div className="flex flex-col gap-0.5">
                      <span className="text-xs text-muted-foreground">Tag</span>
                      <span className="font-medium">{selectedKursForDetail.fields.wochentag.label}</span>
                    </div>
                  )}
                  {selectedKursForDetail.fields.uhrzeit && (
                    <div className="flex flex-col gap-0.5">
                      <span className="text-xs text-muted-foreground">Uhrzeit</span>
                      <span className="font-medium">{selectedKursForDetail.fields.uhrzeit}</span>
                    </div>
                  )}
                  {selectedKursForDetail.fields.dauer && (
                    <div className="flex flex-col gap-0.5">
                      <span className="text-xs text-muted-foreground">Dauer</span>
                      <span className="font-medium">{selectedKursForDetail.fields.dauer} Min</span>
                    </div>
                  )}
                  {selectedKursForDetail.fields.raum && (
                    <div className="flex flex-col gap-0.5">
                      <span className="text-xs text-muted-foreground">Raum</span>
                      <span className="font-medium">{selectedKursForDetail.fields.raum}</span>
                    </div>
                  )}
                  {selectedKursForDetail.kursleiterName && (
                    <div className="flex flex-col gap-0.5">
                      <span className="text-xs text-muted-foreground">Kursleiter</span>
                      <span className="font-medium">{selectedKursForDetail.kursleiterName}</span>
                    </div>
                  )}
                  {selectedKursForDetail.fields.preis != null && (
                    <div className="flex flex-col gap-0.5">
                      <span className="text-xs text-muted-foreground">Preis</span>
                      <span className="font-medium">{formatCurrency(selectedKursForDetail.fields.preis)}</span>
                    </div>
                  )}
                  {(selectedKursForDetail.fields.startdatum || selectedKursForDetail.fields.enddatum) && (
                    <div className="col-span-2 flex flex-col gap-0.5">
                      <span className="text-xs text-muted-foreground">Zeitraum</span>
                      <span className="font-medium text-sm">
                        {formatDate(selectedKursForDetail.fields.startdatum)}
                        {selectedKursForDetail.fields.enddatum ? ` – ${formatDate(selectedKursForDetail.fields.enddatum)}` : ''}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Teilnehmer section */}
              <div className="p-5">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold text-foreground">
                    Anmeldungen
                    <span className="ml-2 text-muted-foreground font-normal">
                      {selectedKursAnmeldungen.length}
                      {selectedKursForDetail.fields.max_teilnehmer ? `/${selectedKursForDetail.fields.max_teilnehmer}` : ''}
                    </span>
                  </h3>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs px-2.5"
                    onClick={() => {
                      setPreselectedKursId(createRecordUrl(APP_IDS.KURSE, selectedKursForDetail.record_id));
                      setAnmeldungDialogOpen(true);
                    }}
                  >
                    <Plus size={12} className="mr-1" />
                    Anmelden
                  </Button>
                </div>

                {selectedKursForDetail.fields.max_teilnehmer != null && selectedKursAnmeldungen.length > 0 && (
                  <div className="mb-3">
                    <div className="h-2 rounded-full bg-muted overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          selectedKursAnmeldungen.length >= selectedKursForDetail.fields.max_teilnehmer
                            ? 'bg-destructive'
                            : selectedKursAnmeldungen.length / selectedKursForDetail.fields.max_teilnehmer >= 0.6
                            ? 'bg-amber-500'
                            : 'bg-primary'
                        }`}
                        style={{
                          width: `${Math.min(100, Math.round((selectedKursAnmeldungen.length / selectedKursForDetail.fields.max_teilnehmer) * 100))}%`
                        }}
                      />
                    </div>
                  </div>
                )}

                {selectedKursAnmeldungen.length === 0 ? (
                  <div className="text-center py-6 text-muted-foreground">
                    <Users size={20} className="mx-auto mb-2 opacity-40" />
                    <p className="text-xs">Noch keine Anmeldungen</p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {selectedKursAnmeldungen.map(a => {
                      const name = [a.fields.teilnehmer_vorname, a.fields.teilnehmer_nachname].filter(Boolean).join(' ') || 'Unbekannt';
                      const zahlKey = a.fields.zahlungsstatus?.key;
                      return (
                        <div
                          key={a.record_id}
                          className="flex items-center justify-between group rounded-lg px-3 py-2 hover:bg-muted/50 transition-colors"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                              <span className="text-xs font-semibold text-primary">
                                {name.charAt(0).toUpperCase()}
                              </span>
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-medium truncate">{name}</p>
                              {a.fields.teilnehmer_email && (
                                <p className="text-xs text-muted-foreground truncate">{a.fields.teilnehmer_email}</p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0 ml-2">
                            {zahlKey && (
                              <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium ${
                                zahlKey === 'bezahlt' ? 'bg-emerald-100 text-emerald-700' :
                                zahlKey === 'ausstehend' ? 'bg-amber-100 text-amber-700' :
                                zahlKey === 'storniert' ? 'bg-red-100 text-red-700' :
                                'bg-muted text-muted-foreground'
                              }`}>
                                {a.fields.zahlungsstatus?.label}
                              </span>
                            )}
                            <button
                              onClick={() => setDeleteAnmeldung(a)}
                              className="p-1 rounded opacity-0 group-hover:opacity-100 hover:bg-destructive/10 transition-all"
                            >
                              <Trash2 size={11} className="text-destructive" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Dialogs */}
      <KurseDialog
        open={kurseDialogOpen}
        onClose={() => { setKurseDialogOpen(false); setEditKurs(null); }}
        onSubmit={editKurs
          ? handleEditKurs
          : handleCreateKurs
        }
        defaultValues={editKurs?.fields}
        kursleiterList={kursleiter}
        enablePhotoScan={AI_PHOTO_SCAN['Kurse']}
      />

      <AnmeldungenDialog
        open={anmeldungDialogOpen}
        onClose={() => { setAnmeldungDialogOpen(false); setPreselectedKursId(undefined); }}
        onSubmit={handleCreateAnmeldung}
        defaultValues={preselectedKursId ? { kurs: preselectedKursId } : undefined}
        kurseList={kurse}
        enablePhotoScan={AI_PHOTO_SCAN['Anmeldungen']}
      />

      <ConfirmDialog
        open={!!deleteKurs}
        title="Kurs löschen"
        description={`Soll "${deleteKurs?.fields.kursname ?? 'dieser Kurs'}" wirklich gelöscht werden? Alle Anmeldungen bleiben bestehen.`}
        onConfirm={handleDeleteKurs}
        onClose={() => setDeleteKurs(null)}
      />

      <ConfirmDialog
        open={!!deleteAnmeldung}
        title="Anmeldung löschen"
        description={`Soll die Anmeldung von "${[deleteAnmeldung?.fields.teilnehmer_vorname, deleteAnmeldung?.fields.teilnehmer_nachname].filter(Boolean).join(' ') || 'diesem Teilnehmer'}" wirklich gelöscht werden?`}
        onConfirm={handleDeleteAnmeldung}
        onClose={() => setDeleteAnmeldung(null)}
      />
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-9 w-36" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <Skeleton className="h-64 rounded-2xl" />
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <AlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">{error.message}</p>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry}>Erneut versuchen</Button>
    </div>
  );
}
