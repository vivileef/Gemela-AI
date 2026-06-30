import type {
  CalendarEvent,
  ChatMessage,
  Conversation,
  ManualReport,
  ReportCategory,
  UserSettings,
} from '@/types';

const REPORTS_KEY = 'gemela-manual-reports-v1';
const EVENTS_KEY = 'gemela-calendar-events-v1';
const CONVERSATIONS_KEY = 'gemela-conversations-v1';
const MESSAGES_KEY = 'gemela-messages-v1';
const SETTINGS_KEY = 'gemela-settings-v1';

const defaultReports: ManualReport[] = [
  {
    id: 'report-1',
    patientName: 'María José García',
    title: 'Seguimiento preventivo mensual',
    category: 'seguimiento',
    summary: 'Control estable, sin cambios relevantes y con énfasis en hábitos saludables.',
    risks: ['IMC dentro de rango normal', 'Ciclo menstrual regular', 'Sin alertas clínicas'],
    recommendations: ['Mantener hidratación', 'Registrar síntomas nuevos', 'Revisión preventiva en 30 días'],
    score: 92,
    createdAt: '2026-06-25T10:00:00.000Z',
    createdByRole: 'medico',
  },
  {
    id: 'report-2',
    patientName: 'Laura Méndez',
    title: 'Reporte de vigilancia metabólica',
    category: 'consulta',
    summary: 'Se detecta tendencia a control de peso y se refuerza seguimiento del ciclo.',
    risks: ['IMC en observación', 'Ciclo irregular', 'Presión arterial estable'],
    recommendations: ['Actividad física suave', 'Monitoreo de peso', 'Control clínico trimestral'],
    score: 76,
    createdAt: '2026-06-23T13:20:00.000Z',
    createdByRole: 'medico',
  },
];

const defaultEvents: CalendarEvent[] = [
  {
    id: 'event-1',
    title: 'Control preventivo',
    patientName: 'María José García',
    date: '2026-06-30',
    time: '09:30',
    location: 'Consultorio 2',
    status: 'programada',
    notes: 'Revisar síntomas y cerrar seguimiento mensual.',
  },
  {
    id: 'event-2',
    title: 'Lectura de análisis',
    patientName: 'Laura Méndez',
    date: '2026-07-01',
    time: '11:00',
    location: 'Sala virtual',
    status: 'pendiente',
    notes: 'Confirmar cambios recientes y ajustar recomendaciones.',
  },
];

const defaultConversations: Conversation[] = [
  { id: 'conv-1', name: 'María José García', role: 'paciente', unread: 2 },
  { id: 'conv-2', name: 'Dra. Ana Torres', role: 'medico', unread: 0 },
  { id: 'conv-3', name: 'Equipo de laboratorio', role: 'sistema', unread: 0 },
];

const defaultMessages: ChatMessage[] = [
  {
    id: 'msg-1',
    conversationId: 'conv-1',
    sender: 'paciente',
    content: 'Doctora, he notado cambios leves en el ciclo esta semana.',
    createdAt: '2026-06-29T08:15:00.000Z',
  },
  {
    id: 'msg-2',
    conversationId: 'conv-1',
    sender: 'medico',
    content: 'Gracias por avisar. Registra la fecha y cualquier síntoma asociado.',
    createdAt: '2026-06-29T08:30:00.000Z',
  },
];

const defaultSettings: UserSettings = {
  displayName: 'Dra. Ana Torres',
  roleLabel: 'Médico',
  email: 'ana.torres@gemela.ai',
  notifications: true,
  emailUpdates: true,
  compactMode: false,
  accent: 'purple',
};

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') {
    return fallback;
  }

  const serialized = window.localStorage.getItem(key);

  if (!serialized) {
    return fallback;
  }

  try {
    return JSON.parse(serialized) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  if (typeof window === 'undefined') {
    return;
  }

  window.localStorage.setItem(key, JSON.stringify(value));
}

function ensureDefaults<T>(key: string, fallback: T): T {
  const existing = readJson(key, null as T | null);

  if (!existing) {
    writeJson(key, fallback);
    return fallback;
  }

  return existing;
}

export const productivityService = {
  listReports(): ManualReport[] {
    return ensureDefaults(REPORTS_KEY, defaultReports);
  },
  saveReport(report: Omit<ManualReport, 'id' | 'createdAt'>): ManualReport {
    const nextReport: ManualReport = {
      ...report,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };
    const reports = [nextReport, ...this.listReports()];
    writeJson(REPORTS_KEY, reports);
    return nextReport;
  },
  listEvents(): CalendarEvent[] {
    return ensureDefaults(EVENTS_KEY, defaultEvents);
  },
  saveEvent(event: Omit<CalendarEvent, 'id'>): CalendarEvent {
    const nextEvent: CalendarEvent = {
      ...event,
      id: crypto.randomUUID(),
    };
    const events = [nextEvent, ...this.listEvents()];
    writeJson(EVENTS_KEY, events);
    return nextEvent;
  },
  listConversations(): Conversation[] {
    return ensureDefaults(CONVERSATIONS_KEY, defaultConversations);
  },
  listMessages(conversationId: string): ChatMessage[] {
    return readJson<ChatMessage[]>(MESSAGES_KEY, defaultMessages).filter((message) => message.conversationId === conversationId);
  },
  sendMessage(conversationId: string, sender: ChatMessage['sender'], content: string): ChatMessage {
    const message: ChatMessage = {
      id: crypto.randomUUID(),
      conversationId,
      sender,
      content,
      createdAt: new Date().toISOString(),
    };
    const messages = [message, ...readJson<ChatMessage[]>(MESSAGES_KEY, defaultMessages)];
    writeJson(MESSAGES_KEY, messages);
    return message;
  },
  getSettings(): UserSettings {
    return ensureDefaults(SETTINGS_KEY, defaultSettings);
  },
  saveSettings(settings: UserSettings): UserSettings {
    writeJson(SETTINGS_KEY, settings);
    return settings;
  },
  reportCategories: ['seguimiento', 'consulta', 'laboratorio', 'observacion'] as ReportCategory[],
};