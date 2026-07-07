const STORAGE_KEY = 'gemela-dismissed-notifications';

function readDismissed(): Record<string, number> {
  if (typeof window === 'undefined') {
    return {};
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {};
    }

    const parsed = JSON.parse(raw) as Record<string, number>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeDismissed(value: Record<string, number>): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
  } catch {
    // Ignorar bloqueos de almacenamiento local.
  }
}

export function dismissNotificationIds(ids: string[]): void {
  if (!ids.length) {
    return;
  }

  const dismissed = readDismissed();
  const now = Date.now();

  for (const id of ids) {
    dismissed[id] = now;
  }

  writeDismissed(dismissed);
}

export function isNotificationDismissed(id: string): boolean {
  return id in readDismissed();
}

export function filterUndismissed<T extends { id: string }>(items: T[]): T[] {
  const dismissed = readDismissed();
  return items.filter((item) => !(item.id in dismissed));
}
