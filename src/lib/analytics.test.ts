import { describe, it, expect, mock, beforeEach } from 'bun:test';
// bun test env does not have __DEV__; define it for the analytics module under test
(globalThis as any).__DEV__ = false;

// Exception: dynamic import below mock.module() — testing module loading boundaries
// so the mock is in effect before the module evaluates.

const mockCapture = mock<(event: string, properties?: Record<string, unknown>) => void>();
const mockOptOut = mock<() => Promise<void>>();
const mockOptIn = mock<() => Promise<void>>();

mock.module('posthog-react-native', () => ({
  PostHog: mock(function PostHog() {
    return {
      capture: mockCapture,
      optOut: mockOptOut,
      optIn: mockOptIn,
      ready: mock<() => Promise<void>>(),
      flush: mock<() => Promise<void>>(),
      reset: mock(),
    };
  }),
}));

process.env.EXPO_PUBLIC_POSTHOG_API_KEY = 'test-ph-key';
process.env.EXPO_PUBLIC_POSTHOG_HOST = 'https://us.i.posthog.com';

// Exception: test exercising module loading boundary — import must follow mock.module()
const { track, optOutAnalytics, optInAnalytics, getPostHogClient } = await import('@/lib/analytics');

const ALL_EVENTS: readonly string[] = [
  'signup_completed',
  'device_key_registered',
  'family_created',
  'invite_created',
  'join_request_created',
  'join_request_approved',
  'expense_saved',
  'category_corrected',
  'today_viewed',
  'week_report_viewed',
  'month_report_viewed',
  'privacy_viewed',
  'notification_tapped',
  'expense_saved_from_notification',
];

describe('analytics', () => {
  beforeEach(() => {
    mockCapture.mockClear();
    mockOptOut.mockClear();
    mockOptIn.mockClear();
  });

  describe('track', () => {
    it('captures every AnalyticsEvent name', () => {
      for (const event of ALL_EVENTS) {
        track(event as any, { source: 'test' });
      }
      expect(mockCapture).toHaveBeenCalledTimes(ALL_EVENTS.length);
      for (const event of ALL_EVENTS) {
        expect(mockCapture).toHaveBeenCalledWith(event, { source: 'test' });
      }
    });

    it('strips forbidden property keys silently', () => {
      track('expense_saved', {
        amount: 15000,
        category: 'food',
        item: 'Nasi goreng',
        rawInput: 'nasi goreng 15000',
        note: 'enak banget',
        safeProp: 'allowed',
      } as any);

      expect(mockCapture).toHaveBeenCalledTimes(1);
      const [, props] = mockCapture.mock.calls[0];
      expect(props).toEqual({ safeProp: 'allowed' });
      expect(props).not.toHaveProperty('amount');
      expect(props).not.toHaveProperty('category');
      expect(props).not.toHaveProperty('item');
      expect(props).not.toHaveProperty('rawInput');
      expect(props).not.toHaveProperty('note');
    });

    it('strips all forbidden key variants', () => {
      track('privacy_viewed', {
        itemName: 'secret',
        raw_input: 'secret input',
        notes: 'my notes',
        encrypted_item_data: 'abc123',
        encryptedPayload: 'xyz456',
        payload: 'some payload',
      } as any);

      expect(mockCapture).toHaveBeenCalledTimes(1);
      const [, props] = mockCapture.mock.calls[0];
      expect(props).toBeUndefined();
    });

    it('forwards allowed properties unchanged', () => {
      track('family_created', {
        familySize: 2,
        hasMembers: true,
        sourceScreen: 'onboarding',
      });

      expect(mockCapture).toHaveBeenCalledTimes(1);
      const [, props] = mockCapture.mock.calls[0];
      expect(props).toEqual({
        familySize: 2,
        hasMembers: true,
        sourceScreen: 'onboarding',
      });
    });

    it('amount, category, and raw text are never sent', () => {
      track('expense_saved', {
        amount: 50000,
        category: 'transport',
        item: 'Grab',
        rawInput: 'grab 50rb',
        note: 'ke kantor',
      } as any);

      expect(mockCapture).toHaveBeenCalledTimes(1);
      const [, props] = mockCapture.mock.calls[0];
      expect(props).toBeUndefined();
    });

    it('is a no-op when EXPO_PUBLIC_POSTHOG_API_KEY is missing (no crash)', () => {
      const key = process.env.EXPO_PUBLIC_POSTHOG_API_KEY;
      delete process.env.EXPO_PUBLIC_POSTHOG_API_KEY;
      try {
        track('today_viewed');
      } finally {
        process.env.EXPO_PUBLIC_POSTHOG_API_KEY = key;
      }
    });
  });

  describe('opt out/in', () => {
    it('optOutAnalytics calls PostHog optOut', async () => {
      await optOutAnalytics();
      expect(mockOptOut).toHaveBeenCalledTimes(1);
    });

    it('optInAnalytics calls PostHog optIn', async () => {
      await optInAnalytics();
      expect(mockOptIn).toHaveBeenCalledTimes(1);
    });
  });
});
