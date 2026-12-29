import { notify } from './phone';

export const AndroidImportance = { HIGH: 4, DEFAULT: 3, LOW: 2, MIN: 1 };
export const AndroidNotificationPriority = { HIGH: 'high' };
export const SchedulableTriggerInputTypes = { TIME_INTERVAL: 'timeInterval', DATE: 'date', WEEKLY: 'weekly' };
export const DEFAULT_ACTION_IDENTIFIER = 'default';
const sub = { remove() {} };
export const setNotificationHandler = () => {};
export const setNotificationChannelAsync = async () => null;
// notif=0: off. asked=no: someone says no to Android's question; asked=never: Android no longer shows it.
export const getPermissionsAsync = async () => ({ granted: notify.on(), canAskAgain: notify.answer !== 'never' });
export const requestPermissionsAsync = async () => { if (notify.answer === 'yes') notify.allow(); return getPermissionsAsync(); };
// Those with a date come then, as on a phone; the ones of every week are left out.
const waiting = {};
export const cancelScheduledNotificationAsync = async (id) => { clearTimeout(waiting[id]); delete waiting[id]; };
export const scheduleNotificationAsync = async ({ identifier = 'id', content, trigger }) => {
  const show = () => { if (notify.on()) window.phone.messages[identifier] = content.title; };
  if (!trigger?.type) show();
  else if (trigger.type === 'date') { await cancelScheduledNotificationAsync(identifier); waiting[identifier] = setTimeout(show, Math.min(2 ** 31 - 1, new Date(trigger.date).getTime() - Date.now())); }
  return identifier;
};
export const setNotificationCategoryAsync = async () => null;
export const getAllScheduledNotificationsAsync = async () => [];
export const getLastNotificationResponseAsync = async () => null;
export const addNotificationResponseReceivedListener = () => sub;
export const dismissNotificationAsync = async (id) => { delete window.phone.messages[id]; };
export const cancelAllScheduledNotificationsAsync = async () => { for (const id of Object.keys(waiting)) await cancelScheduledNotificationAsync(id); };
export const dismissAllNotificationsAsync = async () => {};
