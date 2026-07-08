import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Calendar as CalendarIcon, MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { PageErrorBanner } from '@/components/ui/PageErrorBanner';
import { PatientCareLayout } from '@/components/patient/PatientCareLayout';
import { PatientEmptyState } from '@/components/patient/PatientEmptyState';
import { useI18n } from '@/hooks/useI18n';
import { usePageHeader } from '@/hooks/usePageHeader';
import { PATIENTS_CHANGED_EVENT, patientsService } from '@/services/patients.service';
import { productivityService } from '@/services/productivity.service';
import { useAuthStore } from '@/stores/auth.store';
import type { CalendarEvent, EventStatus, Patient } from '@/types';
import type { TranslationKey } from '@/lib/i18n';

const statusVariant: Record<EventStatus, 'success' | 'warning' | 'info'> = {
  programada: 'info',
  realizada: 'success',
  pendiente: 'warning',
};

function toDatePart(dateValue: string): string {
  return dateValue.split('T')[0] || dateValue;
}

function toTimePart(dateValue: string): string {
  return dateValue.includes('T') ? dateValue.slice(11, 16) : '09:00';
}

interface CalendarLabels {
  patientRegistered: string;
  clinicalRecord: string;
  initialRecord: string;
  lab: string;
  history: string;
}

function buildPatientEvents(patients: Patient[], labels: CalendarLabels): CalendarEvent[] {
  return patients.flatMap((patient) => {
    const registrationEvent: CalendarEvent = {
      id: `patient-event-${patient.id}`,
      title: labels.patientRegistered,
      patientName: patient.fullName,
      date: toDatePart(patient.createdAt),
      time: toTimePart(patient.createdAt),
      location: labels.clinicalRecord,
      status: 'realizada',
      notes: patient.medicalHistorySummary || patient.observations || labels.initialRecord,
    };
    const historyEvents: CalendarEvent[] = patient.history.map((entry) => ({
      id: `history-event-${entry.id}`,
      title: entry.title,
      patientName: patient.fullName,
      date: entry.date,
      time: '09:00',
      location: entry.category === 'laboratorio' ? labels.lab : labels.history,
      status: 'realizada' as EventStatus,
      notes: entry.notes,
    }));
    return [registrationEvent, ...historyEvents];
  });
}

function sortEvents(events: CalendarEvent[]): CalendarEvent[] {
  return [...events].sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
}

function filterEventsForRole(events: CalendarEvent[], isPatient: boolean): CalendarEvent[] {
  if (!isPatient) {
    return events;
  }

  return events.filter((event) => event.status !== 'realizada');
}

function isManagedCalendarEvent(eventId: string): boolean {
  return !eventId.startsWith('patient-event-') && !eventId.startsWith('history-event-');
}

function eventsEqual(a: CalendarEvent[], b: CalendarEvent[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((item, index) => {
    const other = b[index];
    return (
      item.id === other.id &&
      item.title === other.title &&
      item.date === other.date &&
      item.time === other.time &&
      item.status === other.status
    );
  });
}

export function CalendarPage() {
  const { t } = useI18n();
  const user = useAuthStore((state) => state.user);
  const isPatient = user?.role === 'paciente';

  const [patients, setPatients] = useState<Patient[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: '',
    patientName: '',
    date: new Date().toISOString().slice(0, 10),
    time: '09:00',
    location: 'Consultorio 2',
    status: 'programada' as EventStatus,
    notes: '',
  });

  const statusLabel = useMemo(
    (): Record<EventStatus, string> => ({
      programada: t('eventStatus.programada'),
      realizada: t('eventStatus.realizada'),
      pendiente: t('eventStatus.pendiente'),
    }),
    [t],
  );

  const calendarLabels = useMemo(
    (): CalendarLabels => ({
      patientRegistered: t('calendar.patientRegistered'),
      clinicalRecord: t('calendar.clinicalRecord'),
      initialRecord: t('calendar.initialRecord'),
      lab: t('calendar.lab'),
      history: t('calendar.history'),
    }),
    [t],
  );

  const calendarLabelsRef = useRef(calendarLabels);
  calendarLabelsRef.current = calendarLabels;

  const loadEvents = useCallback(async (preferredEventId?: string, showLoading = true) => {
    if (showLoading) setIsLoading(true);
    setError(null);
    const labels = calendarLabelsRef.current;

    try {
      if (isPatient) {
        const [profile, manualEvents] = await Promise.all([
          patientsService.getMyProfile(),
          productivityService.listEvents(),
        ]);
        const nextEvents = filterEventsForRole(
          sortEvents([...buildPatientEvents([profile], labels), ...manualEvents]),
          true,
        );
        setPatients((current) => (current[0]?.id === profile.id ? current : [profile]));
        setEvents((current) => (eventsEqual(current, nextEvents) ? current : nextEvents));
        setSelectedEvent((current) => {
          if (preferredEventId) return nextEvents.find((e) => e.id === preferredEventId) ?? nextEvents[0] ?? null;
          return current && nextEvents.some((e) => e.id === current.id) ? current : nextEvents[0] ?? null;
        });
        return;
      }

      const [nextPatients, manualEvents] = await Promise.all([
        patientsService.listPatients(),
        productivityService.listEvents(),
      ]);
      const patientNames = new Set(nextPatients.map((p) => p.fullName));
      const nextEvents = sortEvents([
        ...buildPatientEvents(nextPatients, labels),
        ...manualEvents.filter((e) => patientNames.has(e.patientName)),
      ]);
      setPatients(nextPatients);
      setEvents((current) => (eventsEqual(current, nextEvents) ? current : nextEvents));
      setSelectedEvent((current) => {
        if (preferredEventId) return nextEvents.find((e) => e.id === preferredEventId) ?? nextEvents[0] ?? null;
        return current && nextEvents.some((e) => e.id === current.id) ? current : nextEvents[0] ?? null;
      });
      setForm((f) => ({
        ...f,
        patientName: f.patientName && patientNames.has(f.patientName) ? f.patientName : nextPatients[0]?.fullName ?? '',
      }));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : t('calendar.loadError'));
    } finally {
      if (showLoading) setIsLoading(false);
    }
  }, [isPatient, t]);

  const loadEventsRef = useRef(loadEvents);
  loadEventsRef.current = loadEvents;

  useEffect(() => {
    void loadEvents();
    const refresh = () => void loadEventsRef.current(undefined, false);
    window.addEventListener(PATIENTS_CHANGED_EVENT, refresh);
    return () => window.removeEventListener(PATIENTS_CHANGED_EVENT, refresh);
  }, [loadEvents]);

  const upcoming = useMemo(() => sortEvents(events), [events]);

  async function handleStatusChange(nextStatus: EventStatus) {
    if (!selectedEvent || !isManagedCalendarEvent(selectedEvent.id)) {
      return;
    }

    setIsUpdatingStatus(true);
    setError(null);

    try {
      await productivityService.updateEventStatus(selectedEvent.id, nextStatus);
      await loadEvents(selectedEvent.id, false);
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : t('calendar.saveError'));
    } finally {
      setIsUpdatingStatus(false);
    }
  }

  function openCreateForm() {
    setEditingEventId(null);
    setForm({
      title: '',
      patientName: patients[0]?.fullName ?? '',
      date: new Date().toISOString().slice(0, 10),
      time: '09:00',
      location: 'Consultorio 2',
      status: 'programada',
      notes: '',
    });
    setShowForm(true);
  }

  function openEditForm(event: CalendarEvent) {
    setEditingEventId(event.id);
    setForm({
      title: event.title,
      patientName: event.patientName,
      date: event.date,
      time: event.time,
      location: event.location,
      status: event.status,
      notes: event.notes,
    });
    setShowForm(true);
  }

  async function handleDeleteEvent() {
    if (!selectedEvent || !isManagedCalendarEvent(selectedEvent.id)) {
      return;
    }

    if (!window.confirm(t('calendar.confirmDelete'))) {
      return;
    }

    setIsDeleting(true);
    setError(null);

    try {
      await productivityService.deleteEvent(selectedEvent.id);
      setSelectedEvent(null);
      await loadEvents(undefined, false);
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : t('calendar.deleteError'));
    } finally {
      setIsDeleting(false);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form.patientName) return;
    setIsSaving(true);
    try {
      const patient = patients.find((p) => p.fullName === form.patientName);
      if (editingEventId) {
        const updated = await productivityService.updateEvent(editingEventId, {
          ...form,
          patientId: patient?.id,
        });
        setShowForm(false);
        setEditingEventId(null);
        await loadEvents(updated.id, false);
      } else {
        const created = await productivityService.createEvent({ ...form, patientId: patient?.id });
        setShowForm(false);
        await loadEvents(created.id, false);
      }
      setForm({
        title: '',
        patientName: patients[0]?.fullName ?? '',
        date: new Date().toISOString().slice(0, 10),
        time: '09:00',
        location: 'Consultorio 2',
        status: 'programada',
        notes: '',
      });
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : t('calendar.saveError'));
    } finally {
      setIsSaving(false);
    }
  }

  const eventStatusOptions: Array<{ value: EventStatus; label: TranslationKey }> = [
    { value: 'programada', label: 'eventStatus.programada' },
    { value: 'realizada', label: 'eventStatus.realizada' },
    { value: 'pendiente', label: 'eventStatus.pendiente' },
  ];

  usePageHeader({
    title: isPatient ? t('calendar.myAppointments') : t('page.calendar'),
    actions: !isPatient ? (
      <Button size="sm" onClick={openCreateForm} disabled={!patients.length}>
        <Plus className="h-4 w-4" />
        {t('calendar.newEvent')}
      </Button>
    ) : undefined,
  });

  const calendarContent = (
    <>
      <PageErrorBanner error={error} onRetry={() => void loadEvents()} />

      <div className="patient-care-fade-in grid h-[calc(100vh-7rem)] grid-cols-1 gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
        <Card padding="sm" className={`flex flex-col overflow-hidden ${isPatient ? 'patient-metric-card' : ''}`}>
          <CardHeader
            title={`${t('calendar.events')} (${events.length})`}
            className="mb-2"
            subtitle={isPatient ? t('calendar.eventsSubPatient') : undefined}
          />
          <div className="flex-1 space-y-2 overflow-y-auto pr-1">
            {isLoading && !events.length ? (
              <p className="text-sm text-[var(--text-muted)]">{t('loading')}</p>
            ) : events.length ? (
              upcoming.map((eventItem) => (
                <button
                  key={eventItem.id}
                  type="button"
                  onClick={() => setSelectedEvent(eventItem)}
                  className={`w-full rounded-xl border px-3 py-2.5 text-left transition ${
                    selectedEvent?.id === eventItem.id
                      ? 'border-primary-500/50 bg-primary-500/10'
                      : 'border-[var(--border)] hover:bg-[var(--surface-muted)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[var(--text)]">{eventItem.title}</p>
                      <p className="text-xs text-[var(--text-muted)]">
                        {eventItem.date} {eventItem.time}
                      </p>
                    </div>
                    <Badge variant={statusVariant[eventItem.status]}>{statusLabel[eventItem.status]}</Badge>
                  </div>
                </button>
              ))
            ) : isPatient ? (
              <PatientEmptyState
                title={t('patientCare.emptyCalendarTitle')}
                description={t('patientCare.emptyCalendarDesc')}
                icon={CalendarIcon}
                actionLabel={t('patientCare.emptyCalendarAction')}
                actionTo="/messages"
              />
            ) : (
              <p className="text-sm text-[var(--text-muted)]">{t('calendar.noEvents')}</p>
            )}
          </div>
        </Card>

        <Card padding="lg" className={`overflow-y-auto ${isPatient ? 'patient-metric-card' : ''}`}>
          {selectedEvent ? (
            <>
              <CardHeader
                title={selectedEvent.title}
                action={<Badge variant={statusVariant[selectedEvent.status]}>{statusLabel[selectedEvent.status]}</Badge>}
              />
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-xl border border-[var(--border)] p-3">
                  <p className="text-[var(--text-muted)]">{isPatient ? t('calendar.professional') : t('calendar.patient')}</p>
                  <p className="font-medium text-[var(--text)]">{selectedEvent.patientName}</p>
                </div>
                <div className="rounded-xl border border-[var(--border)] p-3">
                  <p className="text-[var(--text-muted)]">{t('calendar.time')}</p>
                  <p className="font-medium text-[var(--text)]">{selectedEvent.time}</p>
                </div>
                <div className="col-span-2 rounded-xl border border-[var(--border)] p-3">
                  <p className="flex items-center gap-1 text-[var(--text-muted)]">
                    <MapPin className="h-3.5 w-3.5" /> {selectedEvent.location}
                  </p>
                </div>
                {selectedEvent.notes && (
                  <div className="col-span-2 rounded-xl border border-[var(--border)] p-3 text-[var(--text-muted)]">
                    {selectedEvent.notes}
                  </div>
                )}
                {!isPatient && isManagedCalendarEvent(selectedEvent.id) && (
                  <>
                    <div className="col-span-2">
                      <label className="flex flex-col gap-1.5">
                        <span className="text-sm font-medium text-[var(--text-muted)]">{t('calendar.status')}</span>
                        <select
                          value={selectedEvent.status}
                          disabled={isUpdatingStatus}
                          onChange={(event) => void handleStatusChange(event.target.value as EventStatus)}
                          className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-4 py-2.5 text-sm text-[var(--text)] focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 disabled:opacity-60"
                        >
                          {eventStatusOptions.map((option) => (
                            <option key={option.value} value={option.value}>
                              {t(option.label)}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                    <div className="col-span-2 flex flex-wrap gap-2 pt-1">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => openEditForm(selectedEvent)}
                        disabled={isDeleting}
                      >
                        <Pencil className="h-4 w-4" />
                        {t('calendar.editEvent')}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => void handleDeleteEvent()}
                        isLoading={isDeleting}
                        className="text-red-400 hover:text-red-300"
                      >
                        <Trash2 className="h-4 w-4" />
                        {t('calendar.deleteEvent')}
                      </Button>
                    </div>
                  </>
                )}
              </div>
            </>
          ) : isPatient ? (
            <PatientEmptyState
              title={t('patientCare.selectAppointmentTitle')}
              description={t('patientCare.selectAppointmentDesc')}
              icon={CalendarIcon}
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-[var(--text-muted)]">
              <CalendarIcon className="mr-2 h-4 w-4" />
              {t('calendar.selectEvent')}
            </div>
          )}
        </Card>
      </div>

      {!isPatient && (
        <Modal
          open={showForm}
          title={editingEventId ? t('calendar.editEvent') : t('calendar.newEvent')}
          onClose={() => {
            setShowForm(false);
            setEditingEventId(null);
          }}
          className="max-w-xl"
        >
          <form id="event-form" className="space-y-4" onSubmit={handleSubmit}>
            <Input
              label={t('calendar.eventTitle')}
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
              required
            />
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-[var(--text-muted)]">{t('calendar.patient')}</span>
              <select
                value={form.patientName}
                onChange={(event) => setForm({ ...form, patientName: event.target.value })}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-4 py-2.5 text-sm text-[var(--text)] focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                disabled={!patients.length}
                required
              >
                {patients.length ? (
                  patients.map((patient) => (
                    <option key={patient.id} value={patient.fullName}>
                      {patient.fullName}
                    </option>
                  ))
                ) : (
                  <option value="">{t('calendar.noPatients')}</option>
                )}
              </select>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <Input label={t('form.date')} type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} required />
              <Input label={t('calendar.time')} type="time" value={form.time} onChange={(event) => setForm({ ...form, time: event.target.value })} required />
            </div>
            <Input label={t('calendar.location')} value={form.location} onChange={(event) => setForm({ ...form, location: event.target.value })} required />
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-[var(--text-muted)]">{t('calendar.status')}</span>
              <select
                value={form.status}
                onChange={(event) => setForm({ ...form, status: event.target.value as EventStatus })}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-4 py-2.5 text-sm text-[var(--text)] focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
              >
                {eventStatusOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {t(option.label)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className="mb-1.5 block text-sm font-medium text-[var(--text-muted)]">{t('form.notes')}</span>
              <textarea
                value={form.notes}
                onChange={(event) => setForm({ ...form, notes: event.target.value })}
                rows={4}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-4 py-2.5 text-sm text-[var(--text)] focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
              />
            </label>
          </form>
          <div className="mt-4 flex justify-end gap-2">
            <Button
              variant="ghost"
              onClick={() => {
                setShowForm(false);
                setEditingEventId(null);
              }}
            >
              {t('cancel')}
            </Button>
            <Button type="submit" form="event-form" isLoading={isSaving} disabled={!patients.length}>
              {editingEventId ? t('calendar.updateEvent') : t('calendar.saveEvent')}
            </Button>
          </div>
        </Modal>
      )}
    </>
  );

  if (isPatient) {
    return (
      <PatientCareLayout
        hero={{
          subtitle: t('patientCare.calendarSubtitle'),
          careMessage: t('patientCare.calendarCare'),
        }}
      >
        {calendarContent}
      </PatientCareLayout>
    );
  }

  return calendarContent;
}
