import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { TextField } from '@/components/TextField';
import { ListBlock, ListSection } from '@/components/ui/List';
import { callClock, clearFakeCall, getFakeCall, onFakeCall, scheduleFakeCall, type FakeCall } from '@/lib/fakeCall';
import { select, success } from '@/lib/haptics';
import { t } from '@/lib/i18n';
import { colors, radius, spacing, themed, useThemeVersion } from '@/lib/theme';

// Set up a fake call (lib/fakeCall.ts): who "calls" and when. The call
// itself is shown by components/FakeCallHost.tsx wherever you are in the app.

const CALLERS = ['Mom', 'Dad', 'Roommate', 'Work'];
const DELAYS: { seconds: number; label: string }[] = [
  { seconds: 5, label: 'In 5 seconds' },
  { seconds: 30, label: 'In 30 seconds' },
  { seconds: 60, label: 'In 1 minute' },
  { seconds: 300, label: 'In 5 minutes' },
];

export default function FakeCallScreen() {
  useThemeVersion();
  const [caller, setCaller] = useState('Mom');
  const [custom, setCustom] = useState('');
  const [delay, setDelay] = useState(30);
  const [call, setCall] = useState<FakeCall>(getFakeCall());
  const [now, setNow] = useState(Date.now());

  useEffect(() => onFakeCall(setCall), []);
  useEffect(() => {
    if (!call) return;
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, [call]);

  const name = custom.trim() || t(caller);
  const secondsLeft = call ? Math.max(0, Math.ceil((call.at - now) / 1000)) : 0;

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <Stack.Screen options={{ title: t('Fake call') }} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.intro}>
          {t('Your phone rings with a call that looks real, so you have a reason to step away. Nobody is actually called.')}
        </Text>

        {call ? (
          <ListSection footer={t("If you leave the app, the call arrives as a notification. Open it and the call is waiting.")}>
            <ListBlock>
              <Text style={styles.countLabel}>{t('{name} calls in', { name: call.caller })}</Text>
              <Text style={styles.count} accessibilityLiveRegion="polite">
                {callClock(secondsLeft)}
              </Text>
              <Button title={t('Cancel the call')} variant="secondary" onPress={() => clearFakeCall()} />
            </ListBlock>
          </ListSection>
        ) : (
          <>
            <ListSection title={t('Who calls')}>
              <ListBlock>
                <View style={styles.chips}>
                  {CALLERS.map((c) => {
                    const selected = !custom.trim() && caller === c;
                    return (
                      <Pressable
                        key={c}
                        accessibilityRole="radio"
                        accessibilityState={{ selected }}
                        onPress={() => {
                          select();
                          setCaller(c);
                          setCustom('');
                        }}
                        style={[styles.chip, selected && styles.chipOn]}
                      >
                        <Text style={[styles.chipText, selected && styles.chipTextOn]}>{t(c)}</Text>
                      </Pressable>
                    );
                  })}
                </View>
                <TextField label={t('Or type a name')} value={custom} onChangeText={setCustom} autoCapitalize="words" placeholder={t('Aunt Priya')} />
              </ListBlock>
            </ListSection>

            <ListSection title={t('When')}>
              <ListBlock>
                <View style={styles.chips}>
                  {DELAYS.map((d) => {
                    const selected = delay === d.seconds;
                    return (
                      <Pressable
                        key={d.seconds}
                        accessibilityRole="radio"
                        accessibilityState={{ selected }}
                        onPress={() => {
                          select();
                          setDelay(d.seconds);
                        }}
                        style={[styles.chip, selected && styles.chipOn]}
                      >
                        <Text style={[styles.chipText, selected && styles.chipTextOn]}>{t(d.label)}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </ListBlock>
            </ListSection>

            <Button
              title={t('Ring me')}
              onPress={async () => {
                await scheduleFakeCall(name, delay);
                success();
              }}
            />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: colors.page },
    content: { padding: spacing.md, gap: spacing.lg },
    intro: { fontSize: 15, lineHeight: 21, color: colors.muted },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
    chip: { borderRadius: radius.full, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: colors.chip },
    chipOn: { backgroundColor: colors.accentFill },
    chipText: { fontSize: 14, fontWeight: '500', color: colors.ink },
    chipTextOn: { color: '#fff' },
    countLabel: { fontSize: 15, color: colors.muted, textAlign: 'center' },
    count: { fontSize: 56, fontWeight: '300', color: colors.ink, textAlign: 'center', fontVariant: ['tabular-nums'], letterSpacing: -1 },
  }),
);
