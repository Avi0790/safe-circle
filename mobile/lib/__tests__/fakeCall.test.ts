// Fake call scheduling (lib/fakeCall.ts): on the phone only, nobody is called.
import * as Notifications from 'expo-notifications';
import { callClock, clearFakeCall, getFakeCall, onFakeCall, scheduleFakeCall } from '@/lib/fakeCall';

jest.mock('expo-notifications', () => ({
  getPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  requestPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  scheduleNotificationAsync: jest.fn(async () => 'id'),
  cancelScheduledNotificationAsync: jest.fn(async () => {}),
  dismissNotificationAsync: jest.fn(async () => {}),
  SchedulableTriggerInputTypes: { DATE: 'date' },
}));

afterEach(async () => {
  await clearFakeCall();
  jest.clearAllMocks();
});

describe('fake call', () => {
  it('schedules the call for later, with a notification for when the app is closed', async () => {
    const seen: unknown[] = [];
    const stop = onFakeCall((c) => seen.push(c));
    const before = Date.now();
    await scheduleFakeCall('Mom', 30);
    stop();

    const call = getFakeCall();
    expect(call?.caller).toBe('Mom');
    expect(call!.at).toBeGreaterThanOrEqual(before + 30_000);
    expect(seen).toHaveLength(1);
    const scheduled = (Notifications.scheduleNotificationAsync as jest.Mock).mock.calls[0][0];
    expect(scheduled.content.title).toBe('Mom');
    expect(scheduled.content.body).toBe('Incoming call');
    expect(scheduled.trigger.date.getTime()).toBe(call!.at);
  });

  it('still rings in the app when notifications are not allowed', async () => {
    (Notifications.getPermissionsAsync as jest.Mock).mockResolvedValueOnce({ status: 'denied' });
    (Notifications.requestPermissionsAsync as jest.Mock).mockResolvedValueOnce({ status: 'denied' });
    await scheduleFakeCall('Work', 5);
    expect(getFakeCall()?.caller).toBe('Work');
    expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('cancelling clears the call and its notification', async () => {
    await scheduleFakeCall('Dad', 60);
    await clearFakeCall();
    expect(getFakeCall()).toBeNull();
    expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith('safecircle-fake-call');
  });

  it('shows the call length like a phone does', () => {
    expect(callClock(0)).toBe('0:00');
    expect(callClock(9)).toBe('0:09');
    expect(callClock(65)).toBe('1:05');
    expect(callClock(600)).toBe('10:00');
  });
});
