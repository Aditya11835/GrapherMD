// Store and helpers for app notifications: info and error messages that dismiss themselves.

import { createStore } from '../../core/createStore';

export type NotificationTone = 'error' | 'info';

export interface AppNotification {
  id: number;
  message: string;
  tone: NotificationTone;
}

const AUTO_DISMISS_MS = 6000;
let nextNotificationId = 1;

export const notificationStore = createStore<{ notifications: AppNotification[] }>({ notifications: [] });

export function dismissNotification(notificationId: number): void {
  notificationStore.setState((state) => ({
    notifications: state.notifications.filter((notification) => notification.id !== notificationId),
  }));
}

export function notify(message: string, tone: NotificationTone = 'info'): void {
  const notification: AppNotification = { id: nextNotificationId++, message, tone };
  notificationStore.setState((state) => ({ notifications: [...state.notifications, notification] }));
  window.setTimeout(() => dismissNotification(notification.id), AUTO_DISMISS_MS);
}

export function notifyError(error: unknown, fallbackMessage: string): void {
  const detail = error instanceof Error && error.message ? error.message : '';
  notify(detail ? `${fallbackMessage} ${detail}` : fallbackMessage, 'error');
}
