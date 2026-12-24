import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

// Fake call: a realistic incoming call at a time you pick, to get out of an
// uncomfortable situation. Entirely on this phone: nobody is called and
// nothing goes to a server. While Safe Circle is open it rings full screen
// (components/FakeCallHost.tsx); if you've left the app, a notification
// arrives instead and the call screen is waiting when you open it.

const NOTIFICATION_ID = 'safecircle-fake-call';
// a call nobody answered stops ringing, like a real one
export const RING_FOR_MS = 45_000;

export type FakeCall = { caller: string; at: number } | null;

let current: FakeCall = null;
const listeners = new Set<(c: FakeCall) => void>();

export function getFakeCall(): FakeCall {
  return current;
}

export function onFakeCall(listener: (c: FakeCall) => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function set(next: FakeCall) {
  current = next;
  listeners.forEach((l) => l(next));
}

export async function scheduleFakeCall(caller: string, delaySeconds: number): Promise<void> {
  const at = Date.now() + delaySeconds * 1000;
  set({ caller, at });
  if (Platform.OS === 'web') return;
  try {
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status;
    if (status !== 'granted') return; // still rings while the app is open
    await Notifications.scheduleNotificationAsync({
      identifier: NOTIFICATION_ID,
      content: { title: caller, body: 'Incoming call', sound: 'default', data: { kind: 'fake_call' } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(at) },
    });
  } catch {
    // no notification: it still rings while the app is open
  }
}

/** Cancel a call that hasn't rung yet, or end one that is ringing. */
export async function clearFakeCall(): Promise<void> {
  set(null);
  if (Platform.OS === 'web') return;
  await Notifications.cancelScheduledNotificationAsync(NOTIFICATION_ID).catch(() => {});
  await Notifications.dismissNotificationAsync(NOTIFICATION_ID).catch(() => {});
}

/** "1:05" for a call that has lasted 65 seconds. */
export function callClock(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}
