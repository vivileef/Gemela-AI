import type { AppLanguage } from '@/types';

const messages = {
  es: {
    settings: 'Configuración',
    appearance: 'Apariencia',
    notifications: 'Notificaciones',
    account: 'Cuenta',
    darkTheme: 'Oscuro',
    lightTheme: 'Claro',
    language: 'Idioma',
    save: 'Guardar',
    logout: 'Cerrar sesión',
    newEvent: 'Nuevo evento',
    newPatient: 'Nuevo paciente',
    addHistory: 'Agregar historial',
    generateAnalysis: 'Generar análisis',
    reportExists: 'Ya existe un reporte para esta paciente',
    viewReport: 'Ver reporte',
    send: 'Enviar',
    noMessages: 'Sin mensajes',
    loading: 'Cargando...',
    compactMode: 'Modo compacto',
    emailUpdates: 'Actualizaciones por email',
    enableNotifications: 'Notificaciones push',
  },
  en: {
    settings: 'Settings',
    appearance: 'Appearance',
    notifications: 'Notifications',
    account: 'Account',
    darkTheme: 'Dark',
    lightTheme: 'Light',
    language: 'Language',
    save: 'Save',
    logout: 'Log out',
    newEvent: 'New event',
    newPatient: 'New patient',
    addHistory: 'Add history',
    generateAnalysis: 'Generate analysis',
    reportExists: 'A report already exists for this patient',
    viewReport: 'View report',
    send: 'Send',
    noMessages: 'No messages',
    loading: 'Loading...',
    compactMode: 'Compact mode',
    emailUpdates: 'Email updates',
    enableNotifications: 'Push notifications',
  },
} as const;

export function t(key: keyof typeof messages.es, language: AppLanguage = 'es'): string {
  return messages[language][key] ?? messages.es[key];
}
