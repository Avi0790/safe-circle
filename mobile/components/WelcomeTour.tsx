import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { TourVisualView } from '@/components/tour/TourVisuals';
import { select } from '@/lib/haptics';
import { t } from '@/lib/i18n';
import { colors, radius, spacing, themed, useThemeVersion } from '@/lib/theme';
import { markTourSeen, onShowTour, TOUR_PAGES, tourSeen } from '@/lib/tour';

// Four short pages the first time the app opens signed in (lib/tour.ts):
// what Safe Circle is, SOS, work mode, and privacy. Skippable at every step.
export function WelcomeTour() {
  useThemeVersion(); // redraw on a theme or language switch (lib/theme.ts)
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(0);
  const enter = useRef(new Animated.Value(1)).current;
  const direction = useRef(1);

  function go(next: number) {
    if (next < 0 || next >= TOUR_PAGES.length) return;
    direction.current = next > page ? 1 : -1;
    select();
    enter.setValue(0);
    setPage(next);
    Animated.timing(enter, { toValue: 1, duration: 320, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }

  // swipe left and right between pages (the globe keeps its own drags)
  const pageRef = useRef(page);
  pageRef.current = page;
  const swipe = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 14 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
      onPanResponderRelease: (_e, g) => {
        if (g.dx < -50) goRef.current(pageRef.current + 1);
        else if (g.dx > 50) goRef.current(pageRef.current - 1);
      },
    }),
  ).current;
  const goRef = useRef(go);
  goRef.current = go;

  useEffect(() => {
    tourSeen().then((seen) => {
      if (!seen) setOpen(true);
    });
    return onShowTour(() => {
      setPage(0);
      setOpen(true);
    });
  }, []);

  function finish() {
    setOpen(false);
    enter.setValue(1);
    markTourSeen();
  }

  if (!open) return null;
  const p = TOUR_PAGES[page];
  const last = page === TOUR_PAGES.length - 1;

  return (
    <Modal visible animationType="fade" presentationStyle="fullScreen" onRequestClose={finish}>
      <SafeAreaView style={styles.page}>
        <View style={styles.top}>
          <Pressable accessibilityRole="button" onPress={finish} hitSlop={12}>
            <Text style={styles.skip}>{t('Skip')}</Text>
          </Pressable>
        </View>
        <Animated.View
          {...swipe.panHandlers}
          style={[
            styles.middle,
            {
              opacity: enter,
              transform: [{ translateX: enter.interpolate({ inputRange: [0, 1], outputRange: [40 * direction.current, 0] }) }],
            },
          ]}
          accessibilityLiveRegion="polite"
        >
          <View style={styles.visual}>
            <TourVisualView visual={p.visual} />
          </View>
          <Text accessibilityRole="header" style={styles.title}>{t(p.title)}</Text>
          <Text style={styles.body}>{t(p.body)}</Text>
        </Animated.View>
        <View
          style={styles.dots}
          accessible
          accessibilityLabel={t('Page {n} of {total}', { n: page + 1, total: TOUR_PAGES.length })}
        >
          {TOUR_PAGES.map((_, i) => (
            <View key={i} style={[styles.dot, i === page && styles.dotOn]} />
          ))}
        </View>
        <View style={styles.buttons}>
          {page > 0 && (
            <View style={{ flex: 1 }}>
              <Button title={t('Back')} variant="secondary" onPress={() => go(page - 1)} />
            </View>
          )}
          <View style={{ flex: 1 }}>
            <Button title={last ? t('Get started') : t('Next')} onPress={() => (last ? finish() : go(page + 1))} />
          </View>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = themed(() => StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: spacing.xl, paddingBottom: spacing.lg },
  top: { alignItems: 'flex-end', paddingTop: spacing.md },
  skip: { color: colors.accent, fontWeight: '600', fontSize: 16 },
  middle: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: spacing.md },
  visual: { minHeight: 300, width: '100%', alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md },
  title: { fontSize: 26, fontWeight: '700', color: colors.textHeading, textAlign: 'center', letterSpacing: -0.4 },
  body: { fontSize: 16, color: colors.muted, textAlign: 'center', lineHeight: 23 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginBottom: spacing.lg },
  dot: { width: 8, height: 8, borderRadius: radius.full, backgroundColor: colors.border },
  dotOn: { backgroundColor: colors.accent, width: 20 },
  buttons: { flexDirection: 'row', gap: spacing.sm },
}));
