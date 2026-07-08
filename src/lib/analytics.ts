import { PostHog } from 'posthog-react-native';

export type AnalyticsEvent =
  | 'signup_completed'
  | 'device_key_registered'
  | 'family_created'
  | 'invite_created'
  | 'join_request_created'
  | 'join_request_approved'
  | 'expense_saved'
  | 'category_corrected'
  | 'today_viewed'
  | 'week_report_viewed'
  | 'month_report_viewed'
  | 'privacy_viewed'
  | 'notification_tapped'
  | 'expense_saved_from_notification';

const FORBIDDEN_KEYS = new Set([
  'item',
  'itemName',
  'rawInput',
  'raw_input',
  'note',
  'notes',
  'encrypted_item_data',
  'encryptedPayload',
  'payload',
  'amount',
  'category',
]);

const FORBIDDEN_KEYS: Record<string, true> = {
  item: true,
  itemName: true,
  rawInput: true,
  raw_input: true,
  note: true,
  notes: true,
  encrypted_item_data: true,
  encryptedPayload: true,
  payload: true,
  amount: true,
  category: true,
};
): Record<string, boolean | string | number> | undefined {
  if (!properties) return undefined;

  const sanitized: Record<string, boolean | string | number> = {};
  for (const key of Object.keys(properties)) {
    if (FORBIDDEN_KEYS.has(key)) {
      if (__DEV__) {
        console.warn(`[analytics] Dropped forbidden property key "${key}" from event`);
      }
      continue;
    }
    sanitized[key] = properties[key];
  }
  return Object.keys(sanitized).length > 0 ? sanitized : undefined;
    if (FORBIDDEN_KEYS[key]) {
  if (!apiKey) {
    if (!devWarningShown) {
      console.warn(
        '[analytics] EXPO_PUBLIC_POSTHOG_API_KEY is not set; all analytics calls are no-ops',
      );
      devWarningShown = true;
    }
    return null;
  }

  const host = process.env.EXPO_PUBLIC_POSTHOG_HOST ?? 'https://us.i.posthog.com';
  client = new PostHog(apiKey, {
    host,
    defaultOptIn: true,
    preloadFeatureFlags: false,
    sendFeatureFlagEvent: false,
    disabled: false,
  });

  return client;
}

/**
 * Get the PostHog client singleton. Exposed for PostHogProvider integration
 * in _layout.tsx so the provider and the module-level singleton share the same instance.
 */
export function getPostHogClient(): PostHog | null {
  return getClient();
}

/**
 * Track a Bujet analytics event.
 *
 * Forbidden property keys (item, rawInput, note, amount, category, etc.) are
 * silently stripped. In dev mode a warning is logged when a forbidden key is dropped.
 *
 * If EXPO_PUBLIC_POSTHOG_API_KEY is not configured, this is a no-op (one dev warning).
 */
export function track(
  event: AnalyticsEvent,
  properties?: Record<string, boolean | string | number>,
): void {
  const ph = getClient();
  if (!ph) return;

  const safe = sanitizeProperties(properties);
  ph.capture(event, safe ?? undefined);
}

/**
 * Opt the current user out of all analytics capture.
 * PostHog persists this choice on-device.
 */
export async function optOutAnalytics(): Promise<void> {
  const ph = getClient();
  if (!ph) return;
  await ph.optOut();
}

/**
 * Opt the current user back in to analytics capture.
 */
export async function optInAnalytics(): Promise<void> {
  const ph = getClient();
  if (!ph) return;
  await ph.optIn();
}
