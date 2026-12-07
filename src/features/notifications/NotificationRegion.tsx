// Renders the stack of transient notifications in an accessible live region.

import { useSyncExternalStore } from 'react';
import { CloseIcon, IconButton } from '../../components';
import { dismissNotification, notificationStore } from './notificationStore';
import './notifications.css';

const selectNotifications = () => notificationStore.getState().notifications;

export function NotificationRegion() {
  const notifications = useSyncExternalStore(notificationStore.subscribe, selectNotifications);

  return (
    <div className="notification-region" role="status" aria-live="polite">
      {notifications.map((notification) => (
        <div key={notification.id} className={`notification notification--${notification.tone}`}>
          <p className="notification__message">{notification.message}</p>
          <IconButton label="Dismiss" onClick={() => dismissNotification(notification.id)}>
            <CloseIcon />
          </IconButton>
        </div>
      ))}
    </div>
  );
}
