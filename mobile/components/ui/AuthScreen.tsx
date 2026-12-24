import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { colors, themed } from '@/lib/theme';
import { t } from '@/lib/i18n';

// The Safe Circle mark: you at the centre, your circle around you.
export function LogoMark({ size = 44 }: { size?: number }) {
  return (
    <View style={[styles.logo, { width: size, height: size, borderRadius: size * 0.28 }]}>
      <Svg width={size * 0.68} height={size * 0.68} viewBox="0 0 100 100">
        <Circle cx="50" cy="50" r="42" stroke="#fff" strokeOpacity={0.45} strokeWidth="7" fill="none" />
        <Circle cx="50" cy="50" r="15" fill="#fff" />
      </Svg>
    </View>
  );
}

// The sign-in, sign-up and reset screens: the mark and name at the top,
// a plain heading, the form, and the links to the other screens below it.
// Flat on purpose: the people opening this may be worried about someone,
// so it should read as a tool, not an advert.
export function AuthScreen({
  title,
  subtitle,
  tagline = t('Family location sharing that respects your battery and your privacy.'),
  children,
  footer,
}: {
  title?: string;
  subtitle?: string;
  tagline?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.flex}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <View style={styles.brand}>
              <LogoMark />
              <View style={styles.flex}>
                <Text maxFontSizeMultiplier={1.3} style={styles.appName} accessibilityRole="header">
                  Safe Circle
                </Text>
                <Text style={styles.tagline}>{tagline}</Text>
              </View>
            </View>
            <View style={styles.form}>
              {title ? (
                <Text style={styles.title} accessibilityRole="header">
                  {title}
                </Text>
              ) : null}
              {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
              {children}
            </View>
            {footer ? <View style={styles.footer}>{footer}</View> : null}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

// A setup step opened from inside the app (under a normal header): the same
// white card, on the app's grey background.
export function CardScreen({ children }: { children: ReactNode }) {
  return (
    <ScrollView
      style={{ backgroundColor: colors.page }}
      contentContainerStyle={styles.cardScreen}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.card}>{children}</View>
    </ScrollView>
  );
}

// For the links under the form.
export const authStyles = themed(() => StyleSheet.create({
  footerText: { fontSize: 15, color: colors.muted },
  footerLink: { fontSize: 15, color: colors.accent, fontWeight: '600' },
  cardLink: { fontSize: 15, color: colors.accent, fontWeight: '600', textAlign: 'center' },
  error: { color: colors.danger, fontSize: 14 },
  form: { gap: 14 },
}));

const styles = themed(() => StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.page },
  flex: { flex: 1 },
  content: { flexGrow: 1, padding: 24, paddingTop: 32, gap: 28 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  logo: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accentFill },
  appName: { fontSize: 20, fontWeight: '700', color: colors.ink },
  tagline: { fontSize: 13, color: colors.muted, lineHeight: 18 },
  form: { gap: 14 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 20,
    gap: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
  },
  title: { fontSize: 30, fontWeight: '700', color: colors.ink, letterSpacing: -0.5 },
  subtitle: { fontSize: 16, color: colors.muted, lineHeight: 22, marginTop: -6, marginBottom: 4 },
  footer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6 },
  cardScreen: { flexGrow: 1, justifyContent: 'center', padding: 16 },
}));
