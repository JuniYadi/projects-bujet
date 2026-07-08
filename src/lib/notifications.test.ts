import { describe, it, expect, mock, beforeEach } from 'bun:test';

// ---------------------------------------------------------------------------
// Shared state for mocks
// ---------------------------------------------------------------------------

/** In-memory key-value store that backs @react-native-async-storage/async-storage. */
const _storage = new Map<string, string>();

/** In-memory session store state so wasNotificationTapRecent reads back real values. */
const _sessionState: { lastNotificationTapAt: number | null } = {
  lastNotificationTapAt: null,
};

/** Captures the callback passed to addNotificationResponseReceivedListener. */
let _notificationCallback: ((response: object) => void) | null = null;

// ---------------------------------------------------------------------------
// Module mocks (must run before any dynamic import)
// ---------------------------------------------------------------------------

mock.module('react-native', () => ({
  Platform: { OS: 'ios' },
}));

const mockScheduleNotificationAsync = mock(() =>
  Promise.resolve('scheduled-id'),
);
const mockCancelScheduledNotificationAsync = mock(() => Promise.resolve());
const mockRequestPermissionsAsync = mock(() =>
  Promise.resolve({ status: 'granted' }),
);
const mockSetNotificationChannelAsync = mock(() => Promise.resolve());
const mockSetNotificationHandler = mock(() => {});
const mockAddNotificationResponseReceivedListener = mock(
  (cb: (r: object) => void) => {
    _notificationCallback = cb;
    return { remove: mock(() => { _notificationCallback = null; }) };
  },
);

mock.module('expo-notifications', () => ({
  scheduleNotificationAsync: mockScheduleNotificationAsync,
  cancelScheduledNotificationAsync: mockCancelScheduledNotificationAsync,
  requestPermissionsAsync: mockRequestPermissionsAsync,
  setNotificationChannelAsync: mockSetNotificationChannelAsync,
  setNotificationHandler: mockSetNotificationHandler,
  addNotificationResponseReceivedListener:
    mockAddNotificationResponseReceivedListener,
  SchedulableTriggerInputTypes: { DAILY: 'daily' },
  AndroidImportance: { DEFAULT: 3 },
}));

mock.module('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: (key: string) => Promise.resolve(_storage.get(key) ?? null),
    setItem: (key: string, value: string) => {
      _storage.set(key, value);
      return Promise.resolve();
    },
    removeItem: (key: string) => {
      _storage.delete(key);
      return Promise.resolve();
    },
  },
}));

mock.module('@/lib/analytics', () => ({
  track: mock(() => {}),
}));

mock.module('expo-router', () => ({
  router: { replace: mock(() => {}) },
}));

// Session store that actually stores the tap timestamp, so
// wasNotificationTapRecent can read back state changes.
mock.module('@/stores/session-store', () => ({
  useSessionStore: {
    getState: () => ({
      lastNotificationTapAt: _sessionState.lastNotificationTapAt,
      setLastNotificationTapAt: (ts: number | null) => {
        _sessionState.lastNotificationTapAt = ts;
      },
    }),
  },
}));

// ---------------------------------------------------------------------------
// Import module under test and mocked dependencies
// ---------------------------------------------------------------------------

const {
  scheduleDailyReminder,
  cancelDailyReminder,
  registerNotificationHandlers,
  wasNotificationTapRecent,
} = await import('@/lib/notifications');

const { track: mockTrack } = await import('@/lib/analytics');
const { router: mockRouter } = await import('expo-router');

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('notifications', () => {
  beforeEach(() => {
    _storage.clear();
    _notificationCallback = null;
    _sessionState.lastNotificationTapAt = null;

    mockScheduleNotificationAsync.mockClear();
    mockCancelScheduledNotificationAsync.mockClear();
    mockRequestPermissionsAsync.mockClear();
    mockSetNotificationChannelAsync.mockClear();
    mockSetNotificationHandler.mockClear();
    mockAddNotificationResponseReceivedListener.mockClear();
    mockTrack.mockClear();
    mockRouter.replace.mockClear();
  });

  // ── scheduleDailyReminder ─────────────────────────────────────────────

  describe('scheduleDailyReminder', () => {
    it('schedules daily notification at 20:00 with Indonesian body', async () => {
      const id = await scheduleDailyReminder();

      expect(id).toBe('scheduled-id');
      expect(mockScheduleNotificationAsync).toHaveBeenCalledTimes(1);

      const call = mockScheduleNotificationAsync.mock.calls[0][0];
      expect(call.content.title).toBe('Bujet');
      expect(call.content.body).toBe(
        'Berapa pengeluaran kamu hari ini? Tap untuk catat.',
      );
      expect(call.content.data).toEqual({ type: 'daily-reminder' });
      expect(call.trigger.type).toBe('daily');
      expect(call.trigger.hour).toBe(20);
      expect(call.trigger.minute).toBe(0);
      expect(_storage.get('bujet.dailyReminderId.v1')).toBe('scheduled-id');
    });

    it('cancels existing reminder before scheduling a new one', async () => {
      _storage.set('bujet.dailyReminderId.v1', 'existing-id');

      await scheduleDailyReminder();

      expect(mockCancelScheduledNotificationAsync).toHaveBeenCalledWith(
        'existing-id',
      );
    });

    it('returns null and cancels existing when opted out', async () => {
      _storage.set('bujet.notificationsOptOut.v1', 'true');
      _storage.set('bujet.dailyReminderId.v1', 'existing-id');

      const id = await scheduleDailyReminder();

      expect(id).toBeNull();
      expect(mockCancelScheduledNotificationAsync).toHaveBeenCalledWith(
        'existing-id',
      );
      expect(mockScheduleNotificationAsync).not.toHaveBeenCalled();
    });

    it('returns null when notification permission is denied', async () => {
      mockRequestPermissionsAsync.mockResolvedValueOnce({
        status: 'denied',
      });

      const id = await scheduleDailyReminder();

      expect(id).toBeNull();
      expect(mockScheduleNotificationAsync).not.toHaveBeenCalled();
    });
  });

  // ── cancelDailyReminder ───────────────────────────────────────────────

  describe('cancelDailyReminder', () => {
    it('cancels existing scheduled notification and removes stored id', async () => {
      _storage.set('bujet.dailyReminderId.v1', 'reminder-id');

      await cancelDailyReminder();

      expect(mockCancelScheduledNotificationAsync).toHaveBeenCalledWith(
        'reminder-id',
      );
      expect(_storage.has('bujet.dailyReminderId.v1')).toBeFalse();
    });

    it('does nothing when no reminder is scheduled', async () => {
      await cancelDailyReminder();

      expect(mockCancelScheduledNotificationAsync).not.toHaveBeenCalled();
    });
  });

  // ── wasNotificationTapRecent ──────────────────────────────────────────

  describe('wasNotificationTapRecent', () => {
    it('returns true when tap was within 60 seconds', () => {
      registerNotificationHandlers();
      _sessionState.lastNotificationTapAt = 0; // simulate tap at t=0

      expect(wasNotificationTapRecent(1000)).toBeTrue();   // 1s later
      expect(wasNotificationTapRecent(59000)).toBeTrue();  // 59s later
    });

    it('returns false when tap was more than 60 seconds ago', () => {
      registerNotificationHandlers();
      _sessionState.lastNotificationTapAt = 0;

      expect(wasNotificationTapRecent(61001)).toBeFalse(); // 61s later
    });

    it('returns false when no tap has occurred', () => {
      expect(wasNotificationTapRecent(5000)).toBeFalse();
    });
  });

  // ── registerNotificationHandlers ──────────────────────────────────────

  describe('registerNotificationHandlers', () => {
    it('sets notification handler and returns a cleanup function', () => {
      const cleanup = registerNotificationHandlers();

      expect(mockSetNotificationHandler).toHaveBeenCalledTimes(1);
      expect(
        mockAddNotificationResponseReceivedListener,
      ).toHaveBeenCalledTimes(1);
      expect(typeof cleanup).toBe('function');
    });

    it('tracks notification_tapped and routes on daily-reminder tap', () => {
      registerNotificationHandlers();

      _notificationCallback!({
        notification: {
          request: { content: { data: { type: 'daily-reminder' } } },
        },
      });

      expect(mockTrack).toHaveBeenCalledWith('notification_tapped');
      expect(mockRouter.replace).toHaveBeenCalledWith(
        '/(tabs)/today?focusInput=1',
      );
    });

    it('sets lastNotificationTapAt in session store on daily-reminder tap', () => {
      registerNotificationHandlers();

      expect(_sessionState.lastNotificationTapAt).toBeNull();

      _notificationCallback!({
        notification: {
          request: { content: { data: { type: 'daily-reminder' } } },
        },
      });

      // The callback sets Date.now(), which is a positive timestamp
      expect(_sessionState.lastNotificationTapAt).toBeGreaterThan(0);
    });

    it('ignores taps with a different data type', () => {
      registerNotificationHandlers();

      _notificationCallback!({
        notification: {
          request: { content: { data: { type: 'other-type' } } },
        },
      });

      expect(mockTrack).not.toHaveBeenCalled();
      expect(mockRouter.replace).not.toHaveBeenCalled();
      expect(_sessionState.lastNotificationTapAt).toBeNull();
    });

    it('ignores taps with no data type field', () => {
      registerNotificationHandlers();

      _notificationCallback!({
        notification: {
          request: { content: { data: {} } },
        },
      });

      expect(mockTrack).not.toHaveBeenCalled();
      expect(mockRouter.replace).not.toHaveBeenCalled();
    });
  });
});
