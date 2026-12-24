import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { CircleGlobe } from '@/components/three/CircleGlobe';
import { Icon } from '@/components/ui/Icon';
import { select, tap, warning } from '@/lib/haptics';
import { t } from '@/lib/i18n';
import { colors, radius, spacing, themed } from '@/lib/theme';
import type { TourVisual } from '@/lib/tour';

// The picture at the top of each welcome-tour page. Each one can be
// touched: spin the globe, tap the SOS, clock in and out, hide from someone.

export function TourVisualView({ visual }: { visual: TourVisual }) {
  const { width } = useWindowDimensions();
  const size = Math.min(width - spacing.xl * 2, 300);
  switch (visual) {
    case 'globe':
      return <CircleGlobe size={size} />;
    case 'sos':
      return <SosPulse />;
    case 'shift':
      return <ShiftDemo />;
    case 'ghost':
      return <GhostDemo />;
  }
}

function useReduceMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduce).catch(() => {});
  }, []);
  return reduce;
}

function SosPulse() {
  const reduce = useReduceMotion();
  const rings = [useRef(new Animated.Value(0)).current, useRef(new Animated.Value(0)).current];
  const press = useRef(new Animated.Value(1)).current;
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (reduce) return;
    const loops = rings.map((v, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 900),
          Animated.timing(v, { toValue: 1, duration: 1800, easing: Easing.out(Easing.quad), useNativeDriver: true }),
          Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: true }),
        ]),
      ),
    );
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduce]);

  function onPress() {
    warning();
    setSent(true);
    Animated.sequence([
      Animated.timing(press, { toValue: 0.9, duration: 90, useNativeDriver: true }),
      Animated.spring(press, { toValue: 1, friction: 3, useNativeDriver: true }),
    ]).start();
    setTimeout(() => setSent(false), 2200);
  }

  return (
    <View style={styles.sosWrap}>
      {rings.map((v, i) => (
        <Animated.View
          key={i}
          style={[
            styles.sosRing,
            { opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0] }), transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.75] }) }] },
          ]}
        />
      ))}
      <Animated.View style={{ transform: [{ scale: press }] }}>
        <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={t('Try the SOS button. Nothing is sent.')} style={styles.sosButton}>
          <Text style={styles.sosText}>SOS</Text>
        </Pressable>
      </Animated.View>
      <Text style={styles.caption} accessibilityLiveRegion="polite">
        {sent ? t('Your circle would get your location now.') : t('Tap to try it. Nothing is sent.')}
      </Text>
    </View>
  );
}

function ShiftDemo() {
  const [on, setOn] = useState(true);
  const knob = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.spring(knob, { toValue: on ? 1 : 0, friction: 7, useNativeDriver: true }).start();
  }, [on, knob]);
  return (
    <View style={styles.demo}>
      <Pressable
        onPress={() => {
          tap();
          setOn((v) => !v);
        }}
        accessibilityRole="switch"
        accessibilityState={{ checked: on }}
        accessibilityLabel={t('On shift')}
        style={styles.shiftCard}
      >
        <View style={[styles.iconTile, on && styles.iconTileOn]}>
          <Icon name="site" size={26} color={on ? '#fff' : colors.muted} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.cardTitle}>{on ? t('On shift') : t('Off shift')}</Text>
          <Text style={styles.cardSub}>{on ? t('Your managers can see where you are.') : t('Hidden from work. Only your circle sees you.')}</Text>
        </View>
        <View style={[styles.track, on && styles.trackOn]}>
          <Animated.View style={[styles.knob, { transform: [{ translateX: knob.interpolate({ inputRange: [0, 1], outputRange: [2, 22] }) }] }]} />
        </View>
      </Pressable>
      <Text style={styles.caption}>{t('Tap to clock in and out.')}</Text>
    </View>
  );
}

const PEOPLE = [
  { name: 'Mom', color: '#e07a5f' },
  { name: 'Sam', color: '#3d8bd4' },
  { name: 'Ana', color: '#7b6cd9' },
];

function GhostDemo() {
  const [hidden, setHidden] = useState<string | null>('Sam');
  return (
    <View style={styles.demo}>
      <View style={styles.people}>
        {PEOPLE.map((p) => {
          const off = hidden === p.name;
          return (
            <Pressable
              key={p.name}
              onPress={() => {
                select();
                setHidden(off ? null : p.name);
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: off }}
              accessibilityLabel={off ? t('Show your location to {name}', { name: p.name }) : t('Hide your location from {name}', { name: p.name })}
              style={styles.person}
            >
              <View style={[styles.face, { backgroundColor: p.color }, off && styles.faceOff]}>
                <Text style={styles.faceText}>{p.name[0]}</Text>
                {off && (
                  <View style={styles.badge}>
                    <Icon name="eye" size={14} color={colors.ink} />
                  </View>
                )}
              </View>
              <Text style={styles.personName}>{p.name}</Text>
              <Text style={[styles.personState, off && { color: colors.danger }]}>{off ? t('Hidden') : t('Sees you')}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={styles.caption}>{t('Tap someone to hide from just them.')}</Text>
    </View>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    sosWrap: { alignItems: 'center', justifyContent: 'center', height: 300, gap: 70 },
    sosRing: { position: 'absolute', top: 47, width: 120, height: 120, borderRadius: 60, backgroundColor: colors.dangerFill },
    sosButton: { width: 120, height: 120, borderRadius: 60, backgroundColor: colors.dangerFill, alignItems: 'center', justifyContent: 'center' },
    sosText: { color: '#fff', fontSize: 30, fontWeight: '800', letterSpacing: 1 },
    caption: { fontSize: 14, color: colors.muted, textAlign: 'center' },
    demo: { width: '100%', alignItems: 'center', gap: spacing.md },
    shiftCard: {
      width: '100%',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      padding: spacing.md,
      borderRadius: 16,
      backgroundColor: colors.card,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.line,
    },
    iconTile: { width: 48, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.chip },
    iconTileOn: { backgroundColor: colors.accentFill },
    cardTitle: { fontSize: 17, fontWeight: '600', color: colors.ink },
    cardSub: { fontSize: 13, color: colors.muted, marginTop: 2 },
    track: { width: 46, height: 26, borderRadius: 13, backgroundColor: colors.inputBorder, justifyContent: 'center' },
    trackOn: { backgroundColor: colors.accentFill },
    knob: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#fff' },
    people: { flexDirection: 'row', gap: spacing.lg },
    person: { alignItems: 'center', gap: 4 },
    face: { width: 72, height: 72, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
    faceOff: { opacity: 0.3 },
    faceText: { color: '#fff', fontSize: 26, fontWeight: '700' },
    badge: { position: 'absolute', right: -2, bottom: -2, width: 26, height: 26, borderRadius: 13, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.line },
    personName: { fontSize: 15, fontWeight: '600', color: colors.ink, marginTop: 4 },
    personState: { fontSize: 12, color: colors.muted },
  }),
);
