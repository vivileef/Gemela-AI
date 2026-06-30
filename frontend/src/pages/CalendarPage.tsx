import { useEffect, useMemo, useState } from 'react';
import { Calendar as CalendarIcon, Clock3, MapPin, Plus } from 'lucide-react';
import { AppLayout } from '@/layouts/AppLayout';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { productivityService } from '@/services/productivity.service';
import type { CalendarEvent, EventStatus } from '@/types';

const statusLabel: Record<EventStatus, string> = {
  programada: 'Programada',
  realizada: 'Realizada',
  pendiente: 'Pendiente',
};

const statusVariant: Record<EventStatus, 'success' | 'warning' | 'info'> = {
  programada: 'info',
  realizada: 'success',
  pendiente: 'warning',
};

export function CalendarPage() {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [form, setForm] = useState({
    title: '',
    patientName: '',
    date: new Date().toISOString().slice(0, 10),
    time: '09:00',
    location: 'Consultorio 2',
    status: 'programada' as EventStatus,
    notes: '',
  });

  useEffect(() => {
    const nextEvents = productivityService.listEvents();
    setEvents(nextEvents);
    if (!selectedEvent && nextEvents[0]) {
      setSelectedEvent(nextEvents[0]);
    }
  }, []);

  const upcoming = useMemo(
    () => [...events].sort((left, right) => left.date.localeCompare(right.date)),
    [events],
  );

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const createdEvent = productivityService.saveEvent(form);
    const nextEvents = productivityService.listEvents();
    setEvents(nextEvents);
    setSelectedEvent(createdEvent);
    setForm({
      title: '',
      patientName: '',
      date: new Date().toISOString().slice(0, 10),
      time: '09:00',
      location: 'Consultorio 2',
      status: 'programada',
      notes: '',
    });
  }

  return (
    <AppLayout title="Calendario">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Eventos</p>
              <p className="mt-1 text-2xl font-semibold text-slate-900">{events.length}</p>
            </div>
            <CalendarIcon className="h-5 w-5 text-primary-600" />
          </div>
        </Card>
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Programadas</p>
              <p className="mt-1 text-2xl font-semibold text-slate-900">
                {events.filter((eventItem) => eventItem.status === 'programada').length}
              </p>
            </div>
            <Clock3 className="h-5 w-5 text-blue-600" />
          </div>
        </Card>
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Realizadas</p>
              <p className="mt-1 text-2xl font-semibold text-slate-900">
                {events.filter((eventItem) => eventItem.status === 'realizada').length}
              </p>
            </div>
            <Plus className="h-5 w-5 text-emerald-600" />
          </div>
        </Card>
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Pendientes</p>
              <p className="mt-1 text-2xl font-semibold text-slate-900">
                {events.filter((eventItem) => eventItem.status === 'pendiente').length}
              </p>
            </div>
            <CalendarIcon className="h-5 w-5 text-amber-600" />
          </div>
        </Card>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
        <Card padding="lg" className="h-fit">
          <CardHeader title="Nuevo evento" subtitle="Agrega citas y seguimientos directamente desde la interfaz." />

          <form className="space-y-4" onSubmit={handleSubmit}>
            <Input label="Título" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} required />
            <Input label="Paciente" value={form.patientName} onChange={(event) => setForm({ ...form, patientName: event.target.value })} required />
            <div className="grid grid-cols-2 gap-3">
              <Input label="Fecha" type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} required />
              <Input label="Hora" type="time" value={form.time} onChange={(event) => setForm({ ...form, time: event.target.value })} required />
            </div>
            <Input label="Ubicación" value={form.location} onChange={(event) => setForm({ ...form, location: event.target.value })} required />
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-slate-700">Estado</span>
              <select
                value={form.status}
                onChange={(event) => setForm({ ...form, status: event.target.value as EventStatus })}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
              >
                <option value="programada">Programada</option>
                <option value="realizada">Realizada</option>
                <option value="pendiente">Pendiente</option>
              </select>
            </label>
            <label>
              <span className="mb-1.5 block text-sm font-medium text-slate-700">Notas</span>
              <textarea
                value={form.notes}
                onChange={(event) => setForm({ ...form, notes: event.target.value })}
                rows={4}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
              />
            </label>
            <Button type="submit" className="w-full">Guardar evento</Button>
          </form>
        </Card>

        <div className="space-y-6">
          {selectedEvent ? (
            <Card padding="lg">
              <CardHeader title={selectedEvent.title} subtitle="Detalle del evento seleccionado." />

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-[220px_minmax(0,1fr)]">
                <div className="rounded-3xl bg-gradient-to-br from-primary-600 via-primary-500 to-fuchsia-500 p-5 text-white">
                  <p className="text-sm text-primary-100">Estado</p>
                  <p className="mt-2 text-3xl font-semibold">{statusLabel[selectedEvent.status]}</p>
                  <Badge variant="neutral" className="mt-4 bg-white/15 text-white ring-white/25">
                    {selectedEvent.date}
                  </Badge>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div className="rounded-2xl bg-slate-50 p-4">
                    <p className="text-xs uppercase tracking-wide text-slate-500">Paciente</p>
                    <p className="mt-1 font-semibold text-slate-900">{selectedEvent.patientName}</p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 p-4">
                    <p className="text-xs uppercase tracking-wide text-slate-500">Hora</p>
                    <p className="mt-1 font-semibold text-slate-900">{selectedEvent.time}</p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 p-4">
                    <p className="text-xs uppercase tracking-wide text-slate-500">Ubicación</p>
                    <p className="mt-1 font-semibold text-slate-900">{selectedEvent.location}</p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 p-4">
                    <p className="text-xs uppercase tracking-wide text-slate-500">Notas</p>
                    <p className="mt-1 font-semibold text-slate-900">{selectedEvent.notes || 'Sin notas adicionales'}</p>
                  </div>
                </div>
              </div>
            </Card>
          ) : null}

          <Card padding="lg">
            <CardHeader title="Próximos eventos" subtitle="Listado ordenado cronológicamente." />

            <div className="space-y-3">
              {upcoming.map((eventItem) => (
                <button
                  key={eventItem.id}
                  type="button"
                  onClick={() => setSelectedEvent(eventItem)}
                  className={`w-full rounded-2xl border px-4 py-4 text-left transition-colors ${
                    selectedEvent?.id === eventItem.id
                      ? 'border-primary-200 bg-primary-50/70'
                      : 'border-slate-100 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium text-slate-900">{eventItem.title}</p>
                      <p className="mt-0.5 text-sm text-slate-500">
                        {eventItem.patientName} · {eventItem.date} {eventItem.time}
                      </p>
                    </div>
                    <Badge variant={statusVariant[eventItem.status]}>{statusLabel[eventItem.status]}</Badge>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-50 px-2 py-1">
                      <MapPin className="h-3.5 w-3.5" /> {eventItem.location}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}