import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, ActivityIndicator, Alert, Animated, Easing, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { announce } from '@/lib/announce';
import { success, thud, warning } from '@/lib/haptics';
import { sendSos, offerTextForHelp } from '@/lib/sos';
import { colors, spacing, themed } from '@/lib/theme';
import { t } from '@/lib/i18n';

// One-tap emergency alert (the proposal's last stretch goal, page 3).
// Confirms first to avoid accidental fires, then shares current location
// with everyone in the circle via sos_events -> notify_sos_event trigger
// -> send-sos-push Edge Function.
export function SosButton({ onSent }: { onSent?: () => void }) {
  const router = useRouter();
  const [sending, setSending] = useState(false);
  // a slow ring breathing out from the button, so it reads as live
  // (still with Reduce Motion on)
  const breath = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    let loop: Animated.CompositeAnimation | null = null;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((reduce) => {
        if (reduce) return;
        loop = Animated.loop(
          Animated.sequence([
            Animated.timing(breath, { toValue: 1, duration: 2200, easing: Easing.out(Easing.quad), useNativeDriver: true }),
            Animated.delay(600),
          ]),
        );
        loop.start();
      })
      .catch(() => {});
    return () => loop?.stop();
  }, [breath]);

  function handlePress() {
    thud();
    // "Call 911" rides along on the same confirm dialog the one-tap design
    // already required (see the comment above) — a genuine emergency
    // safety-app should offer real emergency services right here, and this
    // adds zero extra taps to the existing SOS flow rather than a separate
    // button/screen that would.
    Alert.alert(
      t('Send SOS?'),
      t('This alerts everyone in your circle with your current location.'),
      [
        { text: t('Cancel'), style: 'cancel' },
        { text: t('Call 911'), onPress: callEmergencyServices },
        { text: t('Send SOS'), style: 'destructive', onPress: handleSendSos },
      ],
    );
  }

  function callEmergencyServices() {
    Linking.openURL('tel:911').catch(() => {
      Alert.alert(t('Could not open the phone dialer.'));
    });
  }

  async function handleSendSos() {
    setSending(true);
    const result = await sendSos();
    setSending(false);
    if (!result.ok) {
      warning();
      offerTextForHelp(result.message, () => router.push('/text-for-help'));
      return;
    }
    success();
    announce(t('SOS sent. Your circle has your location.'));
    onSent?.();
  }

  return (
    <View style={styles.wrap} pointerEvents="box-none">
    <Animated.View
      pointerEvents="none"
      style={[
        styles.breath,
        {
          opacity: breath.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0] }),
          transform: [{ scale: breath.interpolate({ inputRange: [0, 1], outputRange: [1, 1.5] }) }],
        },
      ]}
    />
    <Pressable
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      onPress={handlePress}
      disabled={sending}
      accessibilityRole="button"
      accessibilityLabel={t('Send SOS')}
      accessibilityHint={t('Asks first, then alerts everyone in your circle with your location')}
      accessibilityState={{ busy: sending }}
    >
      {sending ? <ActivityIndicator color="#fff" /> : <Text style={styles.text} maxFontSizeMultiplier={1.3}>
          {t('SOS')}
        </Text>}
    </Pressable>
    </View>
  );
}

const styles = themed(() => StyleSheet.create({
  wrap: { position: 'absolute', bottom: spacing.lg, right: spacing.lg, width: 64, height: 64 },
  breath: { position: 'absolute', width: 64, height: 64, borderRadius: 32, backgroundColor: colors.dangerFill },
  pressed: { transform: [{ scale: 0.94 }] },
  button: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.dangerFill,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  text: { color: '#fff', fontWeight: '700', fontSize: 15 },
}));
