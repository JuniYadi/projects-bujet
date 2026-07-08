import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { router } from 'expo-router';
import { track } from '@/lib/analytics';
import { useSessionStore } from '@/stores/session-store';

const OPT_OUT_KEY = 'bujet.notificationsOptOut.v1';
const DAILY_REMINDER_ID_KEY = 'bujet.dailyReminderId.v1';
const ANDROID_CHANNEL_ID = 'daily-reminder';

/**
 * Returns true if a daily-reminder notification tap happened within the last
 * 60 seconds. Used by the expense save flow to determine whether to fire
 * `expense_saved_from_notification`.
 *
 * Reads from the session store, which is set by the notification response
 * handler. The caller should clear the timestamp after consuming it to
 * prevent double-firing.
 */
export function wasNotificationTapRecent(now?: number): boolean {
  const tap = useSessionStore.getState().lastNotificationTapAt;
  if (tap === null || tap === undefined) return false;
  return (now ?? Date.now()) - tap <= 60_000;
}

/**
 * Schedule the daily 20:00 local reminder.
 *
 * Checks the opt-out key in AsyncStorage first. If opted out, cancels any
 * existing reminder and returns null. Otherwise cancels any previous
 * reminder, requests notification permission, and schedules a new one.
 *
 * Returns the notification identifier on success, or null if permission was
 * denied or the user opted out.
 */
export async function scheduleDailyReminder(): Promise<string | null> {
  const optedOut = await AsyncStorage.getItem(OPT_OUT_KEY);
  if (optedOut === 'true') {
    await cancelDailyReminder();
    return null;
  }

  // Cancel existing before scheduling a duplicate
  await cancelDailyReminder();

  // Android channel (required for local notifications on Android 8+)
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
      name: 'Pengingat Harian',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }

  // Request permission
  const { status } = await Notifications.requestPermissionsAsync();
  if (status !== 'granted') return null;

  const identifier = await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Bujet',
      body: 'Berapa pengeluaran kamu hari ini? Tap untuk catat.',
      data: { type: 'daily-reminder' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: 20,
      minute: 0,
      channelId: ANDROID_CHANNEL_ID,
    },
  });

  // Persist identifier so we can cancel/reschedule later
  await AsyncStorage.setItem(DAILY_REMINDER_ID_KEY, identifier);
  return identifier;
}

/**
 * Cancel the currently scheduled daily reminder, if one exists.
 * Removes the stored identifier from AsyncStorage.
 */
export async function cancelDailyReminder(): Promise<void> {
  const existingId = await AsyncStorage.getItem(DAILY_REMINDER_ID_KEY);
  if (existingId) {
    await Notifications.cancelScheduledNotificationAsync(existingId);
    await AsyncStorage.removeItem(DAILY_REMINDER_ID_KEY);
  }
}

/**
 * Register notification handlers for the app lifecycle.
 *
 * Sets the foreground notification handler (shows alert, no sound, no badge).
 * Listens for notification response taps; on a daily-reminder tap it records
 * the timestamp, tracks the event, and navigates to Today with a focus flag.
 *
 * Returns a cleanup function that removes the response listener. Call it
 * during component unmount or app teardown.
 */
export function registerNotificationHandlers(): () => void {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });

  const subscription = Notifications.addNotificationResponseReceivedListener(
    (response) => {
      const data = response.notification.request.content
        .data as Record<string, unknown> | null;
      if (data?.type === 'daily-reminder') {
        const now = Date.now();
        useSessionStore.getState().setLastNotificationTapAt(now);
        track('notification_tapped');
        router.replace('/(tabs)/today?focusInput=1');
      }
    },
  );

  return () => {
    subscription.remove();
  };
}
