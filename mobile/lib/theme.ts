import { useSyncExternalStore } from 'react';
import { Appearance } from 'react-native';
import { getAppearancePref, resolveScheme, type AppearancePref, type Scheme } from './appearance';

// Shared design tokens (Avi owns the design system, per the proposal).
//
// Light or dark: the choice in Settings → Appearance (lib/appearance.ts),
// which by default matches the phone, and switches while the app is open.
// How a switch reaches every screen without each one being rewritten:
//  - `colors` is one object whose values are swapped in place, so anything
//    reading `colors.x` while rendering gets the current palette;
//  - style sheets are wrapped in themed(), which rebuilds them the first
//    time they're used after a switch;
//  - each screen calls useThemeVersion(), so it re-renders on a switch (and
//    with it everything it draws).
const initialPref = getAppearancePref();

// Warm paper, near-black ink and one deep green accent. Green reads as
// "safe" without competing with the SOS red, and the flat surfaces keep
// the map, not the chrome, in front.
const light = {
  bg: '#ffffff',
  bgElevated: '#faf9f6',
  border: '#e3dfd6',
  text: '#3f454b',
  textHeading: '#16191c',
  accent: '#0b6b5a',
  accentPressed: '#08574a',
  accentFill: '#0b6b5a', // behind white text (buttons, selected chips)
  danger: '#c62828',
  dangerFill: '#d32f2f', // behind white text: SOS, overdue banners, destructive buttons
  online: '#2e9e5b',
  stale: '#d98a00',
  offline: '#c9c4ba',
  page: '#f4f2ed', // grouped background behind cards
  card: '#ffffff',
  ink: '#16191c', // headings on cards
  muted: '#5f666e', // secondary text
  line: '#e6e2d9', // hairlines inside cards
  chip: '#ece9e2', // unselected chips, secondary buttons
  tint: '#e2eeea', // icon tiles, soft accent backgrounds
  input: '#faf9f6',
  inputBorder: '#d9d4ca',
  warnBg: '#fdf6e3',
  warnBorder: '#e8c46a',
  dangerBg: '#fbeeed',
  dangerBorder: '#e9a6a3',
  chevron: '#b9b3a8',
};

const dark: typeof light = {
  bg: '#0e1012',
  bgElevated: '#16191c',
  border: '#2a2e33',
  text: '#c9ccd0',
  textHeading: '#f2f1ed',
  accent: '#5cc7ae',
  accentPressed: '#46b39a',
  accentFill: '#0b6b5a',
  danger: '#ef7b73',
  dangerFill: '#d32f2f', // SOS stays a strong red in the dark
  online: '#4cc27f',
  stale: '#f0b84a',
  offline: '#3a3f45',
  page: '#0e1012',
  card: '#181b1e',
  ink: '#f2f1ed',
  muted: '#9aa1a9',
  line: '#2a2e33',
  chip: '#23272b',
  tint: '#16302a',
  input: '#1d2024',
  inputBorder: '#33383e',
  warnBg: '#2a2312',
  warnBorder: '#9a7419',
  dangerBg: '#2c1615',
  dangerBorder: '#a33a34',
  chevron: '#4a5057',
};

let dark_ = resolveScheme(initialPref, Appearance.getColorScheme()) === 'dark';
// Live: re-read it while rendering, never copy it into a module constant.
export let isDark = dark_;
export const colors: typeof light = { ...(dark_ ? dark : light) };

let version = 0;
const listeners = new Set<() => void>();

// Switch the palette everywhere. Screens re-render through useThemeVersion().
export function applyColorScheme(scheme: Scheme): void {
  const nextDark = scheme === 'dark';
  if (nextDark === dark_) return;
  dark_ = nextDark;
  isDark = nextDark;
  Object.assign(colors, nextDark ? dark : light);
  version += 1;
  listeners.forEach((listener) => listener());
}

// Redraw every screen without changing the palette: after the language
// changes (lib/i18n.ts), so text built while rendering is built again.
export function redrawAll(): void {
  version += 1;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function themeVersion(): number {
  return version;
}

// Call at the top of a screen so it redraws when the theme changes.
export function useThemeVersion(): number {
  return useSyncExternalStore(subscribe, themeVersion, themeVersion);
}

// A style sheet (or any object built from colours) that rebuilds itself the
// first time it's read after a theme switch:
//   const styles = themed(() => StyleSheet.create({ ... colors.card ... }));
export function themed<T extends object>(factory: () => T): T {
  let builtFor = -1;
  let current: T;
  const now = (): T => {
    if (builtFor !== version) {
      current = factory();
      builtFor = version;
    }
    return current;
  };
  return new Proxy({} as T, {
    get: (_target, key) => (now() as Record<PropertyKey, unknown>)[key],
    has: (_target, key) => key in now(),
    ownKeys: () => Reflect.ownKeys(now()),
    getOwnPropertyDescriptor: (_target, key) => {
      const descriptor = Reflect.getOwnPropertyDescriptor(now(), key);
      return descriptor ? { ...descriptor, configurable: true } : undefined;
    },
  });
}

// What the phone itself is set to, while "Match iPhone" is chosen.
function phoneScheme(): Scheme {
  return Appearance.getColorScheme() === 'dark' ? 'dark' : 'light';
}

// A forced choice also tells iOS, so the keyboard, alerts, the status bar
// and the map match the app rather than the phone.
function tellIos(pref: AppearancePref) {
  try {
    Appearance.setColorScheme(pref === 'system' ? 'unspecified' : pref);
  } catch {
    // older platforms: only Safe Circle's own screens follow the choice
  }
}

if (initialPref !== 'system') tellIos(initialPref);

// Settings → Appearance: apply a new choice right away.
export function applyAppearancePref(pref: AppearancePref): void {
  tellIos(pref);
  applyColorScheme(pref === 'system' ? phoneScheme() : pref);
}

// While "Match iPhone" is chosen, follow the phone switching (at sunset, from
// Control Centre) with the app open. Returns the unsubscribe.
export function followPhoneAppearance(): () => void {
  const subscription = Appearance.addChangeListener(({ colorScheme }) => {
    if (getAppearancePref() === 'system') applyColorScheme(colorScheme === 'dark' ? 'dark' : 'light');
  });
  return () => subscription.remove();
}

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

export const radius = {
  sm: 8,
  md: 12,
  full: 999,
};

export const typography = themed(() => ({
  title: { fontSize: 28, fontWeight: '700' as const, letterSpacing: -0.4, color: colors.textHeading },
  heading: { fontSize: 18, fontWeight: '600' as const, color: colors.textHeading },
  body: { fontSize: 15, color: colors.text },
  caption: { fontSize: 13, color: colors.text },
}));
