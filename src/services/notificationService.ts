import notifee, {
  AndroidImportance,
  AuthorizationStatus,
  Event,
  EventType,
  TimestampTrigger,
  TriggerType,
} from '@notifee/react-native';
import { Platform } from 'react-native';
import { PUSH_REGISTER_DEVICE_ENDPOINT } from '../config';
import { navigationRef } from '../navigation/navigationRef';
import { useAuthStore } from '../store/authStore';
import api from './api';

/**
 * Notification kinds the app understands. `blood_draw_reminder` is scheduled
 * on the device; the other two arrive from the server once push is switched on
 * (see handlePushMessage).
 */
export type NotificationKind =
  | 'blood_draw_reminder'
  | 'report_ready'
  | 'announcement';

const CHANNEL_APPOINTMENTS = 'appointments';
const CHANNEL_UPDATES = 'updates';

const BLOOD_DRAW_DAY_BEFORE_ID = 'blood-draw-day-before';
const BLOOD_DRAW_SOON_ID = 'blood-draw-soon';

const HOUR_MS = 60 * 60 * 1000;
const SOON_LEAD_MS = 2 * HOUR_MS;
const DAY_BEFORE_LEAD_MS = 24 * HOUR_MS;
// Don't schedule a reminder that would fire almost immediately.
const MIN_LEAD_MS = 60 * 1000;

const iosPresentation = {
  foregroundPresentationOptions: { banner: true, list: true, sound: true },
};

/** Android needs channels before anything can be shown. No-op on iOS. */
async function ensureChannels() {
  if (Platform.OS !== 'android') {
    return;
  }
  await notifee.createChannel({
    id: CHANNEL_APPOINTMENTS,
    name: 'Appointment reminders',
    importance: AndroidImportance.HIGH,
  });
  await notifee.createChannel({
    id: CHANNEL_UPDATES,
    name: 'Reports and updates',
    importance: AndroidImportance.DEFAULT,
  });
}

/**
 * Asks for notification permission (shows the system prompt the first time)
 * and reports whether notifications can be shown.
 */
export async function requestNotificationPermission(): Promise<boolean> {
  const settings = await notifee.requestPermission();
  return (
    settings.authorizationStatus === AuthorizationStatus.AUTHORIZED ||
    settings.authorizationStatus === AuthorizationStatus.PROVISIONAL
  );
}

/**
 * Turns "2027-01-14" + "9:00 AM - 9:30 AM" into the appointment start time.
 * Returns null when the slot text isn't in the expected format.
 */
export function parseAppointmentStart(
  dateString: string,
  slot: string,
): Date | null {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateString);
  const timeMatch = /^\s*(\d{1,2}):(\d{2})\s*(AM|PM)/i.exec(slot);
  if (!dateMatch || !timeMatch) {
    return null;
  }
  let hours = Number(timeMatch[1]) % 12;
  if (timeMatch[3].toUpperCase() === 'PM') {
    hours += 12;
  }
  return new Date(
    Number(dateMatch[1]),
    Number(dateMatch[2]) - 1,
    Number(dateMatch[3]),
    hours,
    Number(timeMatch[2]),
    0,
    0,
  );
}

export async function cancelBloodDrawReminders() {
  await notifee.cancelNotification(BLOOD_DRAW_DAY_BEFORE_ID);
  await notifee.cancelNotification(BLOOD_DRAW_SOON_ID);
}

async function scheduleReminder(
  id: string,
  fireAt: number,
  title: string,
  body: string,
) {
  const trigger: TimestampTrigger = {
    type: TriggerType.TIMESTAMP,
    timestamp: fireAt,
  };
  await notifee.createTriggerNotification(
    {
      id,
      title,
      body,
      data: { kind: 'blood_draw_reminder' satisfies NotificationKind },
      android: {
        channelId: CHANNEL_APPOINTMENTS,
        pressAction: { id: 'default' },
      },
      ios: iosPresentation,
    },
    trigger,
  );
}

/**
 * Schedules on-device reminders for a booked blood draw: one the day before
 * and one two hours before. Replaces any earlier blood-draw reminders.
 * Returns how many reminders were scheduled (0 if permission was declined or
 * the appointment is too close).
 */
export async function scheduleBloodDrawReminders(
  dateString: string,
  slot: string,
): Promise<number> {
  const start = parseAppointmentStart(dateString, slot);
  if (!start) {
    return 0;
  }
  const allowed = await requestNotificationPermission();
  if (!allowed) {
    return 0;
  }
  await ensureChannels();
  await cancelBloodDrawReminders();

  const startText = slot.split('-')[0].trim();
  const now = Date.now();
  let scheduled = 0;

  const dayBefore = start.getTime() - DAY_BEFORE_LEAD_MS;
  if (dayBefore - now > MIN_LEAD_MS) {
    await scheduleReminder(
      BLOOD_DRAW_DAY_BEFORE_ID,
      dayBefore,
      'Blood draw tomorrow',
      `Your Flahy blood draw is tomorrow at ${startText}.`,
    );
    scheduled += 1;
  }

  const soon = start.getTime() - SOON_LEAD_MS;
  if (soon - now > MIN_LEAD_MS) {
    await scheduleReminder(
      BLOOD_DRAW_SOON_ID,
      soon,
      'Blood draw in 2 hours',
      `Your Flahy blood draw is at ${startText} today.`,
    );
    scheduled += 1;
  }

  return scheduled;
}

// ---------------------------------------------------------------------------
// Push (server-sent) notifications
//
// Nothing below talks to Firebase/APNs yet: that needs the Firebase config
// files, an Apple push key and a backend endpoint. Once a push SDK is added,
// wire it up like this:
//   - on token:   registerPushToken(token)
//   - on message: handlePushMessage(message.data)
// ---------------------------------------------------------------------------

/** Payload the server is expected to send in the push `data` field. */
export interface PushPayload {
  kind?: string;
  title?: string;
  body?: string;
}

/**
 * Shows a server-sent message as a notification. Unknown kinds are ignored so
 * an older app version never shows something it can't handle.
 */
export async function handlePushMessage(payload: PushPayload | undefined) {
  if (!payload) {
    return;
  }
  const { kind } = payload;
  if (kind !== 'report_ready' && kind !== 'announcement') {
    return;
  }
  await ensureChannels();
  const defaults =
    kind === 'report_ready'
      ? {
          title: 'Your Flahy report is ready',
          body: 'Tap to view your results.',
        }
      : { title: 'Flahy', body: '' };

  await notifee.displayNotification({
    title: payload.title || defaults.title,
    body: payload.body || defaults.body,
    data: { kind },
    android: { channelId: CHANNEL_UPDATES, pressAction: { id: 'default' } },
    ios: iosPresentation,
  });
}

/**
 * Sends this device's push token to the backend. Does nothing until
 * PUSH_REGISTER_DEVICE_ENDPOINT is set in src/config.ts.
 */
export async function registerPushToken(token: string) {
  if (!PUSH_REGISTER_DEVICE_ENDPOINT || !useAuthStore.getState().token) {
    return;
  }
  await api.post(PUSH_REGISTER_DEVICE_ENDPOINT, {
    token,
    platform: Platform.OS,
  });
}

// ---------------------------------------------------------------------------
// Taps
// ---------------------------------------------------------------------------

/** Opens the screen that matches a tapped notification. */
function openFromNotification(kind: unknown) {
  // Screens behind login only exist once the user is signed in.
  if (!navigationRef.isReady() || !useAuthStore.getState().token) {
    return;
  }
  if (kind === 'report_ready') {
    navigationRef.navigate('Reports');
  } else {
    navigationRef.navigate('Dashboard');
  }
}

function onNotificationEvent({ type, detail }: Event) {
  if (type === EventType.PRESS) {
    openFromNotification(detail.notification?.data?.kind);
  }
}

/**
 * Starts listening for notification taps while the app is open and handles a
 * tap that launched the app. Returns a function that stops listening.
 */
export function startNotificationListeners(): () => void {
  notifee.getInitialNotification().then(initial => {
    if (initial) {
      openFromNotification(initial.notification.data?.kind);
    }
  });
  return notifee.onForegroundEvent(onNotificationEvent);
}

/**
 * Must be registered once at startup (index.js) so taps are delivered when
 * the app is in the background. The tap itself is picked up by
 * getInitialNotification / onForegroundEvent when the app comes forward.
 */
export function registerBackgroundNotificationHandler() {
  notifee.onBackgroundEvent(async () => {});
}
