import { syncFreeMonthReminder } from '@/services/notifications';

/** The app promises one message before the free month ends: is it really there, and gone when it no longer matters? */
const mockPlanned = new Map<string, { title: string; at: Date; channel: string }>();
const mockNow = new Date(2026, 11, 29, 14).getTime();
const mockHas: { freeUntil: number | null; apps: number } = { freeUntil: null, apps: 0 };

jest.mock('react-native', () => ({ Platform: { OS: 'android' } }));
jest.mock('expo-notifications', () => ({
  AndroidImportance: {},
  AndroidNotificationPriority: {},
  SchedulableTriggerInputTypes: { DATE: 'date', WEEKLY: 'weekly' },
  cancelScheduledNotificationAsync: async (id: string) => void mockPlanned.delete(id),
  scheduleNotificationAsync: async (n: { identifier: string; content: { title: string }; trigger: { date: Date; channelId: string } }) =>
    void mockPlanned.set(n.identifier, { title: n.content.title, at: n.trigger.date, channel: n.trigger.channelId }),
}));
jest.mock('@/native/TurtleNative', () => ({ TurtleNative: {} }));
jest.mock('@/db/repositories', () => ({ getSetting: async (_: string, fallback: unknown) => fallback, setSetting: async () => undefined }));
jest.mock('@/store/permissions', () => ({ usePermissions: { getState: () => ({}) } }));
jest.mock('@/store/settings', () => ({ useSettings: { getState: () => ({}) } }));
jest.mock('@/store/premium', () => ({ usePremium: { getState: () => ({ freeUntil: mockHas.freeUntil }) } }));
jest.mock('@/store/usage', () => ({
  useUsage: { getState: () => ({ apps: [...Array.from({ length: mockHas.apps }, (_, i) => ({ package: `a${i}`, category: 'scroll', selected: true })), { package: 'chat', category: 'ai', selected: true }, { package: 'off', category: 'scroll', selected: false }] }) },
}));

beforeEach(() => {
  jest.useFakeTimers({ now: mockNow });
  mockPlanned.clear();
  Object.assign(mockHas, { freeUntil: new Date(2027, 0, 29, 6).getTime(), apps: 3 });
});
afterEach(() => jest.useRealTimers());

it('is planned once, however often it is checked', async () => {
  await syncFreeMonthReminder();
  await syncFreeMonthReminder();
  expect([...mockPlanned.values()]).toEqual([{ title: 'Your free month ends on 29\u00a0January', at: new Date(2027, 0, 27, 17), channel: 'turtle-news' }]);
});

it('goes away when Premium is bought, or when one app is left: AI apps and apps that are off do not count', async () => {
  await syncFreeMonthReminder();
  mockHas.freeUntil = null;
  await syncFreeMonthReminder();
  expect(mockPlanned.size).toBe(0);
  Object.assign(mockHas, { freeUntil: new Date(2027, 0, 29, 6).getTime(), apps: 1 });
  await syncFreeMonthReminder();
  expect(mockPlanned.size).toBe(0);
});
