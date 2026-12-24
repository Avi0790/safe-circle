import type { ReactElement } from 'react';
import type { ColorValue } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { colors } from '@/lib/theme';

// One line-icon set for the whole app, drawn on a 24-point grid with a
// 1.8-point stroke. Replaces the emoji that used to stand in for icons:
// emoji look different on every phone and ignore the theme colour.

export type IconName =
  | 'map' | 'work' | 'members' | 'chat' | 'settings' | 'pin' | 'car' | 'walk' | 'bus' | 'train' | 'plane'
  | 'clock' | 'timer' | 'alert' | 'check' | 'close' | 'link' | 'share' | 'battery' | 'compass' | 'calendar'
  | 'megaphone' | 'bell' | 'eye' | 'signal' | 'medical' | 'person' | 'family' | 'site' | 'stop' | 'note'
  | 'phone' | 'help' | 'more' | 'satellite' | 'layers'
  | 'lock' | 'shield' | 'sun' | 'globe' | 'download' | 'logout' | 'trash' | 'chevron' | 'plus' | 'qr' | 'home' | 'vibrate' | 'fall' | 'history' | 'search' | 'volume' | 'volumeOff' | 'target' | 'mic' | 'play' | 'pause' | 'navigate' | 'handset';

const paths: Record<IconName, (c: ColorValue) => ReactElement> = {
  map: (c) => <Path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Zm0 0v14m6-12v14" stroke={c} />,
  work: (c) => (
    <>
      <Rect x="3" y="7" width="18" height="13" rx="2" stroke={c} />
      <Path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 12h18" stroke={c} />
    </>
  ),
  members: (c) => (
    <>
      <Circle cx="9" cy="8" r="3.5" stroke={c} />
      <Path d="M2.5 20c.6-3.4 3.2-5.5 6.5-5.5s5.9 2.1 6.5 5.5M16 4.8a3.5 3.5 0 0 1 0 6.4M18.5 14.8c1.6.8 2.7 2.6 3 5.2" stroke={c} />
    </>
  ),
  chat: (c) => <Path d="M4 5h16v11H9l-5 4V5Z" stroke={c} />,
  settings: (c) => (
    <>
      <Circle cx="12" cy="12" r="3" stroke={c} />
      <Path d="M12 2.5v3m0 13v3M2.5 12h3m13 0h3M5.3 5.3l2.1 2.1m9.2 9.2 2.1 2.1m0-13.4-2.1 2.1m-9.2 9.2-2.1 2.1" stroke={c} />
    </>
  ),
  pin: (c) => (
    <>
      <Path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z" stroke={c} />
      <Circle cx="12" cy="9.5" r="2.5" stroke={c} />
    </>
  ),
  car: (c) => (
    <>
      <Path d="M4 16v-4l2-5h12l2 5v4M4 16h16v2H4v-2Z" stroke={c} />
      <Path d="M4 12h16" stroke={c} />
      <Circle cx="7.5" cy="14" r=".6" stroke={c} />
      <Circle cx="16.5" cy="14" r=".6" stroke={c} />
    </>
  ),
  walk: (c) => (
    <>
      <Circle cx="13" cy="4.5" r="1.8" stroke={c} />
      <Path d="m10 21 2-6 3 3v3m-3-6 1-5-4 2-1 3m4-5 2 3h3" stroke={c} />
    </>
  ),
  bus: (c) => (
    <>
      <Rect x="5" y="3" width="14" height="15" rx="2" stroke={c} />
      <Path d="M5 11h14M8 18v2m8-2v2M8 14.5h.01M16 14.5h.01" stroke={c} />
    </>
  ),
  train: (c) => (
    <>
      <Rect x="6" y="3" width="12" height="14" rx="3" stroke={c} />
      <Path d="M6 10h12M9 17l-2 4m8-4 2 4M9.5 13.5h.01m5 0h.01" stroke={c} />
    </>
  ),
  plane: (c) => <Path d="m3 13 7-2V5a2 2 0 0 1 4 0v6l7 2v2l-7-1v4l2 2v1l-4-1-4 1v-1l2-2v-4l-7 1v-2Z" stroke={c} />,
  clock: (c) => (
    <>
      <Circle cx="12" cy="12" r="8.5" stroke={c} />
      <Path d="M12 7.5V12l3 2" stroke={c} />
    </>
  ),
  timer: (c) => (
    <>
      <Circle cx="12" cy="13.5" r="7.5" stroke={c} />
      <Path d="M12 9.5v4l2.5 1.5M10 2.5h4" stroke={c} />
    </>
  ),
  alert: (c) => <Path d="M12 3.5 2.5 20h19L12 3.5Zm0 6v5m0 2.5v.01" stroke={c} />,
  check: (c) => <Path d="m5 12.5 4.5 4.5L19 7.5" stroke={c} />,
  close: (c) => <Path d="m6 6 12 12M18 6 6 18" stroke={c} />,
  link: (c) => <Path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1" stroke={c} />,
  share: (c) => <Path d="M12 15V3.5m0 0L8 7.5m4-4 4 4M5 12v7.5h14V12" stroke={c} />,
  battery: (c) => (
    <>
      <Rect x="2.5" y="7" width="17" height="10" rx="2" stroke={c} />
      <Path d="M21.5 10.5v3M5.5 10v4" stroke={c} />
    </>
  ),
  compass: (c) => (
    <>
      <Circle cx="12" cy="12" r="8.5" stroke={c} />
      <Path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" stroke={c} />
    </>
  ),
  calendar: (c) => (
    <>
      <Rect x="3.5" y="5" width="17" height="15" rx="2" stroke={c} />
      <Path d="M3.5 10h17M8 3v4m8-4v4" stroke={c} />
    </>
  ),
  megaphone: (c) => <Path d="M4 10v4h3l8 4V6L7 10H4Zm3 4 1.5 5.5H11M18.5 9.5a3 3 0 0 1 0 5" stroke={c} />,
  bell: (c) => <Path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15L6 16Zm4 4a2 2 0 0 0 4 0" stroke={c} />,
  eye: (c) => (
    <>
      <Path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" stroke={c} />
      <Circle cx="12" cy="12" r="3" stroke={c} />
    </>
  ),
  signal: (c) => <Path d="M5 19v-3m4.5 3v-6.5M14 19V9.5M18.5 19V5" stroke={c} />,
  medical: (c) => (
    <>
      <Rect x="3.5" y="3.5" width="17" height="17" rx="4" stroke={c} />
      <Path d="M12 8v8m-4-4h8" stroke={c} />
    </>
  ),
  person: (c) => (
    <>
      <Circle cx="12" cy="7.5" r="3.5" stroke={c} />
      <Path d="M5 20.5c.7-4 3.4-6.5 7-6.5s6.3 2.5 7 6.5" stroke={c} />
    </>
  ),
  family: (c) => (
    <>
      <Circle cx="8" cy="7" r="2.8" stroke={c} />
      <Circle cx="16" cy="7" r="2.8" stroke={c} />
      <Circle cx="12" cy="14" r="2" stroke={c} />
      <Path d="M3 18.5c.4-3 2.4-5 5-5m13 5c-.4-3-2.4-5-5-5M8.5 21c.4-1.8 1.8-3 3.5-3s3.1 1.2 3.5 3" stroke={c} />
    </>
  ),
  site: (c) => <Path d="M3 17.5h18v2H3v-2Zm2 0V15a7 7 0 0 1 14 0v2.5M10 8.2V5.5h4v2.7M12 5.5V15" stroke={c} />,
  stop: (c) => <Rect x="6" y="6" width="12" height="12" rx="2" stroke={c} />,
  note: (c) => <Path d="M5 3.5h10l4 4v13H5v-17Zm9 0v4h5M8.5 12h7m-7 4h5" stroke={c} />,
  phone: (c) => (
    <>
      <Rect x="7" y="2.5" width="10" height="19" rx="2.5" stroke={c} />
      <Path d="M11 18.5h2" stroke={c} />
    </>
  ),
  help: (c) => (
    <>
      <Circle cx="12" cy="12" r="8.5" stroke={c} />
      <Path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 1-1 1.7v.5m0 3v.01" stroke={c} />
    </>
  ),
  more: (c) => <Path d="M5.5 12h.01M12 12h.01M18.5 12h.01" stroke={c} />,
  satellite: (c) => (
    <>
      <Path d="m7 3 4 4-4 4-4-4 4-4Zm10 10 4 4-4 4-4-4 4-4ZM9 9l6 6" stroke={c} />
      <Path d="M14 4.5a5 5 0 0 1 5.5 5.5" stroke={c} />
    </>
  ),
  layers: (c) => <Path d="m12 3.5 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5m-18 4 9 5 9-5" stroke={c} />,
  lock: (c) => (
    <>
      <Rect x="5" y="10.5" width="14" height="10" rx="2" stroke={c} />
      <Path d="M8 10.5V8a4 4 0 0 1 8 0v2.5M12 14.5v2" stroke={c} />
    </>
  ),
  shield: (c) => <Path d="M12 3 5 6v5.5c0 4.4 3 8 7 9.5 4-1.5 7-5.1 7-9.5V6l-7-3Zm-3 9 2 2 4-4" stroke={c} />,
  sun: (c) => (
    <>
      <Circle cx="12" cy="12" r="4" stroke={c} />
      <Path d="M12 2.5v2m0 15v2M2.5 12h2m15 0h2M5.3 5.3l1.4 1.4m10.6 10.6 1.4 1.4m0-13.4-1.4 1.4M6.7 17.3l-1.4 1.4" stroke={c} />
    </>
  ),
  globe: (c) => (
    <>
      <Circle cx="12" cy="12" r="9" stroke={c} />
      <Path d="M3 12h18M12 3c2.5 2.6 3.7 5.6 3.7 9s-1.2 6.4-3.7 9c-2.5-2.6-3.7-5.6-3.7-9S9.5 5.6 12 3Z" stroke={c} />
    </>
  ),
  download: (c) => <Path d="M12 4v11m-4.5-4.5L12 15l4.5-4.5M5 19.5h14" stroke={c} />,
  logout: (c) => <Path d="M14 4.5H6.5a1.5 1.5 0 0 0-1.5 1.5v12a1.5 1.5 0 0 0 1.5 1.5H14M10.5 12H20m-3.5-3.5L20 12l-3.5 3.5" stroke={c} />,
  trash: (c) => <Path d="M4.5 7h15M10 7V4.5h4V7m-7.5 0 1 12.5a1.5 1.5 0 0 0 1.5 1.5h6a1.5 1.5 0 0 0 1.5-1.5l1-12.5M10 11v6m4-6v6" stroke={c} />,
  chevron: (c) => <Path d="m9.5 6 6 6-6 6" stroke={c} />,
  plus: (c) => <Path d="M12 5v14M5 12h14" stroke={c} />,
  qr: (c) => (
    <>
      <Rect x="4" y="4" width="6" height="6" rx="1" stroke={c} />
      <Rect x="14" y="4" width="6" height="6" rx="1" stroke={c} />
      <Rect x="4" y="14" width="6" height="6" rx="1" stroke={c} />
      <Path d="M14 14h2.5v2.5H14V14Zm3.5 3.5H20V20h-2.5v-2.5Z" stroke={c} />
    </>
  ),
  home: (c) => <Path d="M4 11 12 4l8 7v8.5a1 1 0 0 1-1 1h-4.5V15h-5v5.5H5a1 1 0 0 1-1-1V11Z" stroke={c} />,
  vibrate: (c) => (
    <>
      <Rect x="8" y="3.5" width="8" height="17" rx="2" stroke={c} />
      <Path d="M4.5 8.5v7M2 10.5v3m17.5-5v7M22 10.5v3" stroke={c} />
    </>
  ),
  fall: (c) => (
    <>
      <Circle cx="15.5" cy="5" r="2" stroke={c} />
      <Path d="M14 9 9.5 12l3 3-2 5.5M9.5 12 5 11M14 9l3.5 4.5L21 13M3 21h18" stroke={c} />
    </>
  ),
  history: (c) => <Path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5M4 4v4.5h4.5M12 8v4.5l3 2" stroke={c} />,
  search: (c) => (
    <>
      <Circle cx="10.5" cy="10.5" r="6" stroke={c} />
      <Path d="m15 15 5 5" stroke={c} />
    </>
  ),
  volume: (c) => <Path d="M4 9.5v5h3.5L12 18V6L7.5 9.5H4Zm11.5-.5a4 4 0 0 1 0 6m2.5-8.5a7.5 7.5 0 0 1 0 11" stroke={c} />,
  volumeOff: (c) => <Path d="M4 9.5v5h3.5L12 18V6L7.5 9.5H4Zm11 .5 5 5m0-5-5 5" stroke={c} />,
  target: (c) => (
    <>
      <Circle cx="12" cy="12" r="8" stroke={c} />
      <Circle cx="12" cy="12" r="3" stroke={c} />
    </>
  ),
  mic: (c) => (
    <>
      <Rect x="9" y="3" width="6" height="11" rx="3" stroke={c} />
      <Path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" stroke={c} />
    </>
  ),
  play: (c) => <Path d="M8 5.5v13l10-6.5-10-6.5Z" stroke={c} />,
  pause: (c) => <Path d="M8.5 5.5v13m7-13v13" stroke={c} />,
  navigate: (c) => <Path d="M12 3 19 20l-7-3.5L5 20 12 3Z" stroke={c} />,
  handset: (c) => (
    <Path
      d="M20.5 16.6v2.7a1.8 1.8 0 0 1-2 1.8 17.8 17.8 0 0 1-7.8-2.8 17.5 17.5 0 0 1-5.4-5.4 17.8 17.8 0 0 1-2.8-7.8A1.8 1.8 0 0 1 4.3 3.1H7a1.8 1.8 0 0 1 1.8 1.5c.1.9.4 1.7.7 2.5a1.8 1.8 0 0 1-.4 1.9L7.9 10.2a14.4 14.4 0 0 0 5.4 5.4l1.2-1.2a1.8 1.8 0 0 1 1.9-.4c.8.3 1.6.6 2.5.7a1.8 1.8 0 0 1 1.6 1.9Z"
      stroke={c}
    />
  ),
};

export function Icon({ name, size = 22, color }: { name: IconName; size?: number; color?: ColorValue }) {
  const draw = paths[name];
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    >
      {draw(color ?? colors.ink)}
    </Svg>
  );
}

// The emoji the app used to show, mapped to the icon that replaces it.
const fromEmoji: Record<string, IconName> = {
  '📍': 'pin', '🚗': 'car', '🚶': 'walk', '🚌': 'bus', '🚆': 'train', '✈': 'plane', '✈️': 'plane',
  '⏰': 'clock', '🕒': 'clock', '⏱': 'timer', '⏱️': 'timer', '⏳': 'timer', '⚠': 'alert', '⚠️': 'alert',
  '✓': 'check', '✅': 'check', '✕': 'close', '🔗': 'link', '📤': 'share', '🪫': 'battery', '👥': 'members',
  '👪': 'family', '🧭': 'compass', '📅': 'calendar', '📣': 'megaphone', '⚙': 'settings', '⚙️': 'settings',
  '💬': 'chat', '🩺': 'medical', '👀': 'eye', '📶': 'signal', '🔔': 'bell', '🗺': 'map', '🗺️': 'map',
  '🧍': 'person', '🏗️': 'site', '🏗': 'site', '⏹': 'stop', '📝': 'note', '📲': 'phone', '❓': 'help',
  '⋯': 'more', '🛰️': 'satellite', '🦺': 'work',
  '🔋': 'battery', '📞': 'phone', '📌': 'pin', '👤': 'person', '🔒': 'lock', '🔍': 'search', '🔊': 'volume',
  '🔉': 'volume', '🔇': 'volumeOff', '◎': 'target', '💥': 'alert', '➕': 'plus', '🆘': 'alert', '🛡️': 'shield',
  '🏠': 'home', '🗑️': 'trash', '⛽': 'pin', '🎯': 'navigate',
};

export function iconForEmoji(emoji: string | undefined): IconName | undefined {
  return emoji ? fromEmoji[emoji.trim()] : undefined;
}

// "📍 Couldn't get your location" → the icon name and the words after it.
export function splitLeadingEmoji(label: string): { icon?: IconName; text: string } {
  const space = label.indexOf(' ');
  if (space > 0) {
    const icon = iconForEmoji(label.slice(0, space));
    if (icon) return { icon, text: label.slice(space + 1) };
  }
  return { text: label };
}
