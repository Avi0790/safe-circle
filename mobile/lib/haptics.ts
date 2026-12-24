import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

// Light taps of the phone's vibration motor, so touches feel like they land.
// One place for all of them: they do nothing on the web, and a phone that
// can't (or a test) never sees an error.

const ok = Platform.OS === 'ios' || Platform.OS === 'android';

function run(fn: () => Promise<void>) {
  if (!ok) return;
  fn().catch(() => {});
}

/** A light tick: a switch, a chip, a tab, grabbing something. */
export function tap() {
  run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
}

/** Picking one of several options. */
export function select() {
  run(() => Haptics.selectionAsync());
}

/** A firmer thud: holding down SOS, a long press. */
export function thud() {
  run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy));
}

/** Something went through: sent, saved, checked in. */
export function success() {
  run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
}

/** An alert went out or something needs attention. */
export function warning() {
  run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning));
}
