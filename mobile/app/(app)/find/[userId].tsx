import { useEffect, useMemo, useRef, useState } from 'react';
import { Linking, Platform, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { FindArrow } from '@/components/three/FindArrow';
import { useCircleMembers } from '@/hooks/useCircleMembers';
import { externalMapsUrl } from '@/lib/externalMaps';
import {
  ALIGNED_DEG,
  bearingDeg,
  DIRECTION_TEXT,
  directionOf,
  distanceMeters,
  NEARBY_METERS,
  relativeDeg,
} from '@/lib/findThem';
import { timeAgo } from '@/lib/format';
import { success, tap } from '@/lib/haptics';
import { t } from '@/lib/i18n';
import { formatNavDistance } from '@/lib/navigation';
import { colors, spacing, themed, useThemeVersion } from '@/lib/theme';

// "Find them": a 3D arrow that points at someone in your circle as you turn
// your phone, with how far away they are. The phone buzzes when you face
// them, and keeps ticking while you walk toward them. Uses your phone's
// compass and location while this screen is open, nothing more.

export default function FindScreen() {
  useThemeVersion();
  const { userId } = useLocalSearchParams<{ userId: string }>();
  const { members } = useCircleMembers();
  const person = members.find((m) => m.id === userId);
  const { width } = useWindowDimensions();

  const [me, setMe] = useState<Location.LocationObjectCoords | null>(null);
  const [heading, setHeading] = useState<number | null>(null);
  const [denied, setDenied] = useState(false);

  useEffect(() => {
    let posSub: Location.LocationSubscription | null = null;
    let headSub: Location.LocationSubscription | null = null;
    let cancelled = false;
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setDenied(true);
        return;
      }
      posSub = await Location.watchPositionAsync({ accuracy: Location.Accuracy.BestForNavigation, distanceInterval: 1, timeInterval: 1000 }, (p) => {
        if (!cancelled) setMe(p.coords);
      });
      if (Platform.OS !== 'web') {
        headSub = await Location.watchHeadingAsync((h) => {
          if (cancelled) return;
          const deg = h.trueHeading >= 0 ? h.trueHeading : h.magHeading;
          if (deg >= 0) setHeading(deg);
        }).catch(() => null);
      }
    })();
    return () => {
      cancelled = true;
      posSub?.remove();
      headSub?.remove();
    };
  }, []);

  const target = person?.location;
  const geo = useMemo(() => {
    if (!me || !target) return null;
    const bearing = bearingDeg(me, target);
    const rel = heading == null ? bearing : relativeDeg(bearing, heading);
    return { distance: distanceMeters(me, target), rel };
  }, [me, target, heading]);

  const aligned = !!geo && heading != null && Math.abs(geo.rel) <= ALIGNED_DEG;
  const nearby = !!geo && geo.distance <= NEARBY_METERS;

  // buzz once on turning to face them, then a light tick every so often
  const wasAligned = useRef(false);
  useEffect(() => {
    if (aligned && !wasAligned.current) success();
    wasAligned.current = aligned;
    if (!aligned) return;
    const timer = setInterval(tap, 1500);
    return () => clearInterval(timer);
  }, [aligned]);

  const name = person?.full_name?.split(' ')[0] ?? t('They');
  const arrowSize = Math.min(width - spacing.lg * 2, 360);

  let headline: string;
  let detail: string;
  if (denied) {
    headline = t('Location is off');
    detail = t('Allow location for Safe Circle to point you to {name}.', { name });
  } else if (!person) {
    headline = t('Not in your circle');
    detail = t("This person isn't in the circle you're viewing.");
  } else if (!target) {
    headline = t("{name} isn't sharing right now", { name });
    detail = t("You'll be able to find them once they share their location.");
  } else if (!geo) {
    headline = t('Finding you…');
    detail = t('Hold your phone flat in front of you.');
  } else if (nearby) {
    headline = t("You're right there");
    detail = t('{name} is within a few steps. Look around.', { name });
  } else {
    headline = formatNavDistance(geo.distance);
    detail = heading == null ? t('Your compass isn\'t available here, so the arrow points as if north is up.') : t(DIRECTION_TEXT[directionOf(geo.rel)]);
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <Stack.Screen options={{ title: t('Find {name}', { name }) }} />
      <View style={styles.content}>
        <View style={styles.person}>
          {person && <Avatar id={person.id} name={person.full_name} url={person.avatar_url} size={44} />}
          <View style={{ flex: 1 }}>
            <Text style={styles.name} numberOfLines={1}>{person?.full_name ?? ''}</Text>
            {target && <Text style={styles.sub}>{t('Location updated {ago}', { ago: timeAgo(target.recorded_at) })}</Text>}
          </View>
        </View>

        <View style={styles.arrowWrap}>
          <FindArrow relative={geo?.rel ?? 0} heading={heading} aligned={aligned || nearby} size={arrowSize} />
        </View>

        <View style={styles.readout} accessibilityLiveRegion="polite">
          <Text style={[styles.headline, (aligned || nearby) && { color: colors.accent }]}>{headline}</Text>
          <Text style={styles.detail}>{detail}</Text>
          {me?.accuracy != null && me.accuracy > 40 && (
            <Text style={styles.note}>{t('Your location is rough right now. Stepping outside helps.')}</Text>
          )}
        </View>

        {target && (
          <Button
            title={t('Directions in Maps')}
            variant="secondary"
            onPress={() => Linking.openURL(externalMapsUrl({ latitude: target.latitude, longitude: target.longitude }, Platform.OS, 'walk'))}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: colors.page },
    content: { flex: 1, padding: spacing.lg, gap: spacing.md },
    person: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    name: { fontSize: 18, fontWeight: '600', color: colors.ink },
    sub: { fontSize: 13, color: colors.muted },
    arrowWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    readout: { alignItems: 'center', gap: 6, minHeight: 110 },
    headline: { fontSize: 44, fontWeight: '700', color: colors.ink, letterSpacing: -1, fontVariant: ['tabular-nums'], textAlign: 'center' },
    detail: { fontSize: 17, color: colors.muted, textAlign: 'center' },
    note: { fontSize: 13, color: colors.muted, textAlign: 'center' },
  }),
);
