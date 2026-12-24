import { useEffect, useRef, useState } from 'react';
import { Animated, AppState, Easing, Modal, Pressable, StyleSheet, Text, Vibration, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon, type IconName } from '@/components/ui/Icon';
import { callClock, clearFakeCall, getFakeCall, onFakeCall, RING_FOR_MS, type FakeCall } from '@/lib/fakeCall';
import { tap } from '@/lib/haptics';
import { t } from '@/lib/i18n';

// Shows the fake call (lib/fakeCall.ts) full screen when it comes due:
// ringing with vibration, then a call in progress with a running clock.
// Mounted once for the signed-in app; draws nothing the rest of the time.
// It looks like a phone call on purpose, but nothing is dialled.

type Phase = 'waiting' | 'ringing' | 'talking';

export function FakeCallHost() {
  const [call, setCall] = useState<FakeCall>(getFakeCall());
  const [phase, setPhase] = useState<Phase>('waiting');
  const [seconds, setSeconds] = useState(0);
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(false);

  useEffect(() => onFakeCall(setCall), []);

  // ring when it's due, now or when you come back to the app
  useEffect(() => {
    if (!call) {
      setPhase('waiting');
      return;
    }
    const check = () => {
      const late = Date.now() - call.at;
      if (late >= RING_FOR_MS) clearFakeCall();
      else if (late >= 0) setPhase((p) => (p === 'waiting' ? 'ringing' : p));
    };
    check();
    const timer = setInterval(check, 500);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && check());
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [call]);

  // buzz like a phone while it rings
  useEffect(() => {
    if (phase !== 'ringing') return;
    Vibration.vibrate([0, 900, 600, 900, 1600], true);
    return () => Vibration.cancel();
  }, [phase]);

  // the call clock
  useEffect(() => {
    if (phase !== 'talking') return;
    setSeconds(0);
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [phase]);

  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (phase !== 'ringing') return;
    const loop = Animated.loop(
      Animated.timing(pulse, { toValue: 1, duration: 1400, easing: Easing.out(Easing.quad), useNativeDriver: true }),
    );
    loop.start();
    return () => loop.stop();
  }, [phase, pulse]);

  function end() {
    Vibration.cancel();
    setMuted(false);
    setSpeaker(false);
    clearFakeCall();
  }

  if (!call || phase === 'waiting') return null;
  const initial = call.caller.trim().charAt(0).toUpperCase() || '?';

  return (
    <Modal visible animationType="slide" presentationStyle="fullScreen" onRequestClose={end} statusBarTranslucent>
      <View style={styles.screen}>
        <SafeAreaView style={styles.safe}>
          <View style={styles.top}>
            <Text style={styles.subtitle}>{phase === 'ringing' ? t('mobile') : callClock(seconds)}</Text>
            <Text style={styles.caller} numberOfLines={1} accessibilityRole="header">
              {call.caller}
            </Text>
          </View>

          <View style={styles.middle}>
            {phase === 'ringing' && (
              <Animated.View
                style={[
                  styles.ring,
                  {
                    opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.4, 0] }),
                    transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.6] }) }],
                  },
                ]}
              />
            )}
            <View style={styles.photo}>
              <Text style={styles.photoText}>{initial}</Text>
            </View>
          </View>

          {phase === 'talking' ? (
            <View style={styles.bottom}>
              <View style={styles.controls}>
                <Control icon="volumeOff" label={t('mute')} on={muted} onPress={() => setMuted((v) => !v)} />
                <Control icon="more" label={t('keypad')} />
                <Control icon="volume" label={t('speaker')} on={speaker} onPress={() => setSpeaker((v) => !v)} />
              </View>
              <RoundButton color="#e5483f" icon="handset" rotate label={t('End call')} onPress={end} />
            </View>
          ) : (
            <View style={styles.answerRow}>
              <View style={styles.answerCol}>
                <RoundButton color="#e5483f" icon="handset" rotate label={t('Decline')} onPress={end} />
                <Text style={styles.answerText}>{t('Decline')}</Text>
              </View>
              <View style={styles.answerCol}>
                <RoundButton
                  color="#34c759"
                  icon="handset"
                  label={t('Accept')}
                  onPress={() => {
                    Vibration.cancel();
                    setPhase('talking');
                  }}
                />
                <Text style={styles.answerText}>{t('Accept')}</Text>
              </View>
            </View>
          )}
        </SafeAreaView>
      </View>
    </Modal>
  );
}

function RoundButton({ color, icon, label, onPress, rotate }: { color: string; icon: IconName; label: string; onPress: () => void; rotate?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [styles.round, { backgroundColor: color }, pressed && { transform: [{ scale: 0.94 }] }]}
    >
      <View style={rotate ? { transform: [{ rotate: '135deg' }] } : undefined}>
        <Icon name={icon} size={32} color="#fff" />
      </View>
    </Pressable>
  );
}

function Control({ icon, label, on, onPress }: { icon: IconName; label: string; on?: boolean; onPress?: () => void }) {
  return (
    <Pressable
      accessibilityRole={onPress ? 'switch' : 'button'}
      accessibilityState={onPress ? { checked: !!on } : undefined}
      accessibilityLabel={label}
      onPress={() => {
        tap();
        onPress?.();
      }}
      style={styles.controlCol}
    >
      <View style={[styles.control, on && styles.controlOn]}>
        <Icon name={icon} size={28} color={on ? '#111' : '#fff'} />
      </View>
      <Text style={styles.controlText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#1c1f22' },
  safe: { flex: 1, justifyContent: 'space-between', paddingHorizontal: 32, paddingBottom: 24 },
  top: { alignItems: 'center', paddingTop: 48, gap: 6 },
  subtitle: { color: 'rgba(255,255,255,0.65)', fontSize: 17, fontVariant: ['tabular-nums'] },
  caller: { color: '#fff', fontSize: 38, fontWeight: '400', letterSpacing: -0.5 },
  middle: { alignItems: 'center', justifyContent: 'center', flex: 1 },
  ring: { position: 'absolute', width: 132, height: 132, borderRadius: 66, backgroundColor: 'rgba(255,255,255,0.35)' },
  photo: { width: 132, height: 132, borderRadius: 66, backgroundColor: '#5f6870', alignItems: 'center', justifyContent: 'center' },
  photoText: { color: '#fff', fontSize: 56, fontWeight: '500' },
  answerRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 12, paddingBottom: 24 },
  answerCol: { alignItems: 'center', gap: 10 },
  answerText: { color: '#fff', fontSize: 15 },
  bottom: { gap: 48, alignItems: 'center', paddingBottom: 24 },
  controls: { flexDirection: 'row', justifyContent: 'space-between', alignSelf: 'stretch' },
  controlCol: { alignItems: 'center', gap: 8 },
  control: { width: 78, height: 78, borderRadius: 39, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' },
  controlOn: { backgroundColor: '#fff' },
  controlText: { color: '#fff', fontSize: 14 },
  round: { width: 78, height: 78, borderRadius: 39, alignItems: 'center', justifyContent: 'center' },
});
