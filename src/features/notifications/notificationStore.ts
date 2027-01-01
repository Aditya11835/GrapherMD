// Store and helpers for app notifications: info and error messages that dismiss themselves, and
// progress notices that stay until dismissed.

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

function addNotification(message: string, tone: NotificationTone): number {
  const notification: AppNotification = { id: nextNotificationId++, message, tone };
  notificationStore.setState((state) => ({ notifications: [...state.notifications, notification] }));
  return notification.id;
}

export function notify(message: string, tone: NotificationTone = 'info'): void {
  const notificationId = addNotification(message, tone);
  window.setTimeout(() => dismissNotification(notificationId), AUTO_DISMISS_MS);
}

// For work in progress: stays until the caller dismisses it with the returned id.
export function notifyUntilDismissed(message: string): number {
  return addNotification(message, 'info');
}

export function notifyError(error: unknown, fallbackMessage: string): void {
  const detail = error instanceof Error && error.message ? error.message : '';
  notify(detail ? `${fallbackMessage} ${detail}` : fallbackMessage, 'error');
}
