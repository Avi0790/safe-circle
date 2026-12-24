import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar } from '@/components/Avatar';
import { appColors } from '@/components/ui/AppUI';
import { Icon } from '@/components/ui/Icon';
import { select } from '@/lib/haptics';
import { requestRecordingPermissionsAsync } from 'expo-audio';
import { getSosAudioEnabled, setSosAudioEnabled } from '@/lib/sosAudio';
import { ListBlock, ListRow, ListSection, SwitchRow } from '@/components/ui/List';
import { Button } from '@/components/Button';
import { InviteQr } from '@/components/InviteQr';
import { TextField } from '@/components/TextField';
import { ErrorText } from '@/components/ErrorText';
import { useAccount } from '@/contexts/AccountContext';
import { useAuth } from '@/contexts/AuthContext';
import { useCircles } from '@/contexts/CircleContext';
import { supabase } from '@/lib/supabase';
import { pickAndUploadAvatar, removeAvatar } from '@/lib/avatarUpload';
import { QUICK_STATUSES, STATUS_DURATION_MINUTES } from '@/lib/status';
import { useShakeSettings } from '@/contexts/ShakeSettingsContext';
import { useAppLock } from '@/contexts/AppLockContext';
import { applyAppearancePref, colors, radius, spacing, themed, typography, useThemeVersion } from '@/lib/theme';
import {
  getShareUntil,
  isBackgroundTaskActive,
  isTrackingActive,
  stopIfShareWindowEnded,
} from '@/lib/locationTracking';
import { SHARE_DURATIONS, startSharing, stopSharing } from '@/lib/sharingWindow';
import { formatClockTime } from '@/lib/format';
import { deregisterPushNotifications, registerForPushNotifications } from '@/lib/pushNotifications';
import { clearMembersCache } from '@/lib/membersCache';
import { exportDataToFile } from '@/lib/dataExport';
import {
  APPEARANCE_OPTIONS,
  canChooseAppearance,
  getAppearancePref,
  setAppearancePref,
  type AppearancePref,
} from '@/lib/appearance';
import { activeOrgs } from '@/lib/orgInfo';
import { applyLanguagePref, canChooseLanguage, getLanguagePref, LANGUAGE_OPTIONS, t, type LanguagePref } from '@/lib/i18n';
import { showTourAgain } from '@/lib/tour';

export default function SettingsTab() {
  useThemeVersion(); // redraw on a theme switch (lib/theme.ts)
  const router = useRouter();
  const { session } = useAuth();
  const { enabled: shakeEnabled, setEnabled: setShakeEnabled, fallEnabled, setFallEnabled } = useShakeSettings();
  // SOS evidence (lib/sosAudio.ts): off unless turned on here
  const [sosAudio, setSosAudio] = useState(false);
  const [sosAudioError, setSosAudioError] = useState<string | null>(null);
  useEffect(() => {
    getSosAudioEnabled().then(setSosAudio);
  }, []);
  async function handleToggleSosAudio(on: boolean) {
    setSosAudioError(null);
    if (on) {
      // ask now, so the permission prompt never gets in the way of an SOS
      const permission = await requestRecordingPermissionsAsync().catch(() => null);
      if (!permission?.granted) {
        setSosAudioError(t('Allow the microphone in Settings to record with SOS.'));
        return;
      }
    }
    setSosAudio(on);
    await setSosAudioEnabled(on);
  }
  const { enabled: lockEnabled, setEnabled: setLockEnabled } = useAppLock();
  const [lockError, setLockError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [appearance, setAppearance] = useState<AppearancePref>(() => getAppearancePref());
  const [languagePref, setLanguagePref] = useState<LanguagePref>(() => getLanguagePref());

  async function handleToggleLock(next: boolean) {
    setLockError(null);
    setLockError(await setLockEnabled(next));
  }

  // Everything the app holds about you, as one JSON document, through the
  // phone's share sheet (save to Files, email it to yourself, ...).
  async function handleExportData() {
    setExporting(true);
    const { data, error: rpcError } = await supabase.rpc('export_my_data');
    if (rpcError || !data) {
      setExporting(false);
      Alert.alert(t("Couldn't export your data"), t(rpcError?.message ?? 'Try again in a moment.'));
      return;
    }
    const result = await exportDataToFile(data);
    setExporting(false);
    if (!result.ok) {
      Alert.alert(t("Couldn't export your data"), t(result.error));
    }
  }
  const { circles, selectedCircle, setSelectedCircleId, refresh: refreshCircles } = useCircles();
  const { orgs, pendingInvite } = useAccount();
  const workOrgs = activeOrgs(orgs);
  const [inviteCode, setInviteCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [leavingCircleId, setLeavingCircleId] = useState<string | null>(null);
  const [deletingCircleId, setDeletingCircleId] = useState<string | null>(null);
  const [renamingCircleId, setRenamingCircleId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [renameError, setRenameError] = useState<string | null>(null);
  const [renameSaving, setRenameSaving] = useState(false);

  const [fullName, setFullName] = useState<string | null>(null);
  const [editingName, setEditingName] = useState(false);
  const [nameValue, setNameValue] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [nameSaving, setNameSaving] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [statusEmoji, setStatusEmoji] = useState<string | null>(null);
  const [statusBusy, setStatusBusy] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [phoneNumber, setPhoneNumber] = useState<string | null>(null);
  const [editingPhone, setEditingPhone] = useState(false);
  const [phoneValue, setPhoneValue] = useState('');
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [phoneSaving, setPhoneSaving] = useState(false);

  useEffect(() => {
    if (!session) return;
    (async () => {
      const { data } = await supabase
        .from('profiles')
        .select('full_name, avatar_url, status_emoji, status_expires_at, phone_number')
        .eq('id', session.user.id)
        .single();
      setFullName(data?.full_name ?? null);
      setAvatarUrl(data?.avatar_url ?? null);
      setPhoneNumber(data?.phone_number ?? null);
      setStatusEmoji(
        data?.status_expires_at && new Date(data.status_expires_at).getTime() > Date.now()
          ? (data?.status_emoji ?? null)
          : null,
      );
    })();
  }, [session]);

  function startEditPhone() {
    setPhoneValue(phoneNumber ?? '');
    setPhoneError(null);
    setEditingPhone(true);
  }

  async function handleSavePhone() {
    if (!session) return;
    const value = phoneValue.trim();
    setPhoneSaving(true);
    // RLS (profiles_update_self) already restricts this to your own row.
    // Only used for the "Text for help" SMS fallback (Map tab) — never
    // shown anywhere else.
    const { error } = await supabase
      .from('profiles')
      .update({ phone_number: value || null })
      .eq('id', session.user.id);
    setPhoneSaving(false);
    if (error) {
      setPhoneError(error.message);
      return;
    }
    setPhoneNumber(value || null);
    setEditingPhone(false);
  }

  async function handleSetStatus(emoji: string, label: string) {
    if (statusBusy) return;
    setStatusError(null);
    setStatusBusy(true);
    const isSame = statusEmoji === emoji;
    const { error } = isSame
      ? await supabase.rpc('clear_status')
      : await supabase.rpc('set_status', {
          p_emoji: emoji,
          p_text: label,
          p_minutes: STATUS_DURATION_MINUTES,
        });
    setStatusBusy(false);
    if (error) {
      setStatusError(error.message);
      return;
    }
    setStatusEmoji(isSame ? null : emoji);
  }

  async function handleChangePhoto() {
    if (!session || avatarBusy) return;
    setAvatarError(null);
    setAvatarBusy(true);
    const result = await pickAndUploadAvatar(session.user.id, avatarUrl);
    setAvatarBusy(false);
    if (result.ok) setAvatarUrl(result.url);
    else if (!result.cancelled) setAvatarError(result.error);
  }

  async function handleRemovePhoto() {
    if (!session || avatarBusy) return;
    setAvatarError(null);
    setAvatarBusy(true);
    const result = await removeAvatar(session.user.id, avatarUrl);
    setAvatarBusy(false);
    if (result.ok) setAvatarUrl(result.url);
    else if (!result.cancelled) setAvatarError(result.error);
  }

  const [sharingEnabled, setSharingEnabled] = useState(false);
  const [sharingBusy, setSharingBusy] = useState(true);
  const [sharingError, setSharingError] = useState<string | null>(null);
  const [sharingMode, setSharingMode] = useState<'background' | 'foreground' | null>(null);
  // Chosen with the chips below, applied when sharing is switched on.
  const [durationMinutes, setDurationMinutes] = useState<number | null>(null);
  // End of the running temporary window, if there is one.
  const [shareUntil, setShareUntilState] = useState<Date | null>(null);

  useEffect(() => {
    (async () => {
      const active = await isTrackingActive();
      setSharingEnabled(active);
      if (active) {
        setSharingMode((await isBackgroundTaskActive()) ? 'background' : 'foreground');
        setShareUntilState(await getShareUntil());
      }
      setSharingBusy(false);
    })();
  }, []);

  // Flip the toggle off by itself when the window runs out while this
  // screen is open (the tracking service stops itself either way).
  useEffect(() => {
    if (!sharingEnabled || !shareUntil) return;
    const timer = setTimeout(async () => {
      if (await stopIfShareWindowEnded()) {
        setSharingEnabled(false);
        setSharingMode(null);
        setShareUntilState(null);
      }
    }, Math.max(shareUntil.getTime() - Date.now(), 0) + 500);
    return () => clearTimeout(timer);
  }, [sharingEnabled, shareUntil]);

  async function handleToggleSharing(next: boolean) {
    setSharingError(null);
    setSharingBusy(true);
    // try/finally so an unexpected native throw (we've already hit one —
    // see startBackgroundTracking's comment on requestBackgroundPermissionsAsync)
    // can't leave the toggle stuck spinning forever.
    try {
      if (next) {
        const result = await startSharing(durationMinutes);
        if (!result.ok) {
          setSharingError(result.reason);
          setSharingEnabled(false);
          setSharingMode(null);
          setShareUntilState(null);
        } else {
          setSharingEnabled(true);
          setSharingMode(result.backgroundGranted ? 'background' : 'foreground');
          setShareUntilState(result.until ? new Date(result.until) : null);
        }
      } else {
        await stopSharing();
        setSharingEnabled(false);
        setSharingMode(null);
        setShareUntilState(null);
      }
    } catch (err) {
      setSharingError(err instanceof Error ? err.message : 'Something went wrong.');
      setSharingEnabled(false);
      setSharingMode(null);
    } finally {
      setSharingBusy(false);
    }
  }

  const [pushEnabled, setPushEnabled] = useState(false);
  const [pushChecking, setPushChecking] = useState(true);
  const [pushStatus, setPushStatus] = useState<string | null>(null);
  const [pushBusy, setPushBusy] = useState(false);

  useEffect(() => {
    if (!session) return;
    (async () => {
      // Reflects real state instead of always showing "Enable" — a token
      // row here means some device already registered for this account.
      const { data } = await supabase
        .from('push_tokens')
        .select('token')
        .eq('user_id', session.user.id)
        .limit(1);
      setPushEnabled((data?.length ?? 0) > 0);
      setPushChecking(false);
    })();
  }, [session]);

  async function handleTogglePush(next: boolean) {
    if (!session) return;
    setPushBusy(true);
    setPushStatus(null);
    if (next) {
      const result = await registerForPushNotifications();
      setPushEnabled(result.ok);
      setPushStatus(result.ok ? null : result.message);
    } else {
      // Same as sign-out's cleanup — no per-device token id to scope to,
      // so this clears every token row for the account (see
      // deregisterPushNotifications's docstring in lib/pushNotifications.ts).
      await deregisterPushNotifications(session.user.id);
      setPushEnabled(false);
    }
    setPushBusy(false);
  }

  const [nearbyAlerts, setNearbyAlerts] = useState(false);
  const [nearbyChecking, setNearbyChecking] = useState(true);
  const [nearbyError, setNearbyError] = useState<string | null>(null);

  useEffect(() => {
    if (!session) return;
    (async () => {
      const { data } = await supabase
        .from('profiles')
        .select('nearby_alerts')
        .eq('id', session.user.id)
        .single();
      setNearbyAlerts(data?.nearby_alerts ?? false);
      setNearbyChecking(false);
    })();
  }, [session]);

  async function handleToggleNearby(next: boolean) {
    if (!session) return;
    setNearbyError(null);
    setNearbyChecking(true);
    // RLS (profiles_update_self) already restricts this to your own row.
    const { error } = await supabase
      .from('profiles')
      .update({ nearby_alerts: next })
      .eq('id', session.user.id);
    if (error) {
      setNearbyError(error.message);
    } else {
      setNearbyAlerts(next);
    }
    setNearbyChecking(false);
  }

  async function handleGetInviteCode() {
    if (!selectedCircle) return;
    setError(null);
    setLoading(true);
    const { data, error } = await supabase.rpc('regenerate_invite_code', {
      target_circle_id: selectedCircle.id,
    });
    setLoading(false);
    if (error) {
      setError(error.message);
      return;
    }
    setInviteCode(data as string);
  }

  async function handleShareInvite() {
    if (!inviteCode || !selectedCircle) return;
    try {
      // React Native's built-in Share module — no extra dependency needed.
      // Message-only (no url), so it works the same on iOS and Android
      // instead of Android silently dropping a second param iOS supports.
      await Share.share({
        message: `Join my Safe Circle "${selectedCircle.name}"! Use invite code ${inviteCode} in the app.`,
      });
    } catch {
      // The share sheet itself failing (rare) isn't worth surfacing as an
      // app error — the code is still right there on screen to copy.
    }
  }

  async function handleSignOut() {
    // Best-effort: a network hiccup here should never block signing out.
    if (session) {
      await deregisterPushNotifications(session.user.id).catch(() => {});
    }
    // The cached member list is other people's locations on this device —
    // it mustn't outlive the account that was allowed to see it.
    await clearMembersCache();
    await supabase.auth.signOut();
  }

  function confirmLeaveCircle(circle: { id: string; name: string }) {
    Alert.alert(
      t('Leave {circle}?', { circle: circle.name }),
      t("You'll stop seeing this circle's members and they'll stop seeing your location."),
      [
        { text: t('Cancel'), style: 'cancel' },
        { text: t('Leave'), style: 'destructive', onPress: () => handleLeaveCircle(circle.id) },
      ],
    );
  }

  async function handleLeaveCircle(circleId: string) {
    if (!session) return;
    setLeavingCircleId(circleId);
    // RLS (circle_members_delete_self) already restricts this to the
    // caller's own membership row; the explicit user_id filter here is just
    // documentation of that, not what makes it safe.
    const { error } = await supabase
      .from('circle_members')
      .delete()
      .eq('circle_id', circleId)
      .eq('user_id', session.user.id);
    setLeavingCircleId(null);
    if (error) {
      setError(error.message);
      return;
    }
    // If this was the selected circle, refresh() picks another remaining
    // one (or routes back to circle-setup if that was the last one) — see
    // CircleContext's fallback logic.
    await refreshCircles();
  }

  function confirmDeleteCircle(circle: { id: string; name: string }) {
    Alert.alert(
      t('Delete {circle}?', { circle: circle.name }),
      t("This removes it for everyone in it, along with its places. This can't be undone."),
      [
        { text: t('Cancel'), style: 'cancel' },
        { text: t('Delete'), style: 'destructive', onPress: () => handleDeleteCircle(circle.id) },
      ],
    );
  }

  async function handleDeleteCircle(circleId: string) {
    setDeletingCircleId(circleId);
    // RLS (circles_delete_creator) already restricts this to circles you
    // created; the Delete link below only appears there in the first place.
    // (Creators don't get a "Leave" option — see the render logic below —
    // because leaving your own circle would orphan it: is_member_of()
    // requires a circle_members row, so circles_select_members would stop
    // returning it and you'd lose the ability to ever see or manage it
    // again, even though circles_delete_creator would still technically
    // allow deleting it by id.)
    const { error } = await supabase.from('circles').delete().eq('id', circleId);
    setDeletingCircleId(null);
    if (error) {
      setError(error.message);
      return;
    }
    await refreshCircles();
  }

  function startRenameCircle(circle: { id: string; name: string }) {
    setRenamingCircleId(circle.id);
    setRenameValue(circle.name);
    setRenameError(null);
  }

  async function handleSaveRename() {
    if (!renamingCircleId) return;
    const name = renameValue.trim();
    if (!name) {
      setRenameError('Give your circle a name.');
      return;
    }
    setRenameSaving(true);
    // RLS (circles_update_creator) already restricts this to circles you
    // created; the Rename link below only appears there in the first place.
    const { error } = await supabase.from('circles').update({ name }).eq('id', renamingCircleId);
    setRenameSaving(false);
    if (error) {
      setRenameError(error.message);
      return;
    }
    setRenamingCircleId(null);
    await refreshCircles();
  }

  function startEditName() {
    setNameValue(fullName ?? '');
    setNameError(null);
    setEditingName(true);
  }

  async function handleSaveName() {
    if (!session) return;
    const name = nameValue.trim();
    if (!name) {
      setNameError('Enter your name.');
      return;
    }
    setNameSaving(true);
    // RLS (profiles_update_self) already restricts this to your own row.
    const { error } = await supabase
      .from('profiles')
      .update({ full_name: name })
      .eq('id', session.user.id);
    setNameSaving(false);
    if (error) {
      setNameError(error.message);
      return;
    }
    setFullName(name);
    setEditingName(false);
  }

  const ownsACircle = circles.some((c) => c.created_by === session?.user.id);
  const sharingDetail =
    sharingEnabled && shareUntil
      ? t('Sharing until {time}, then it stops on its own.', { time: formatClockTime(shareUntil.toISOString()) })
      : sharingMode === 'foreground'
        ? t('Sharing while the app is open. Background sharing needs a development build (not Expo Go) — see mobile/README.md.')
        : sharingMode === 'background'
          ? t('Runs in the background, even when the app is closed.')
          : t('Choose how long to share, then switch it on.');

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text maxFontSizeMultiplier={1.3} style={styles.title} accessibilityRole="header">{t('Settings')}</Text>

        <View style={styles.profile}>
          <Pressable accessibilityRole="button" onPress={handleChangePhoto} disabled={avatarBusy} accessibilityLabel={t('Change profile photo')}>
            <View style={avatarBusy && styles.photoBusy}>
              <Avatar id={session?.user.id ?? ''} name={fullName ?? session?.user.email ?? '?'} url={avatarUrl} size={64} />
            </View>
            {avatarBusy && <ActivityIndicator style={StyleSheet.absoluteFill} />}
          </Pressable>
          <View style={styles.profileText}>
            <Text style={styles.profileName} numberOfLines={1}>{fullName ?? '…'}</Text>
            <Text style={styles.profileEmail} numberOfLines={1}>{session?.user.email}</Text>
            <View style={styles.links}>
              <Pressable accessibilityRole="button" onPress={handleChangePhoto} disabled={avatarBusy} hitSlop={8}>
                <Text style={styles.link}>{avatarUrl ? t('Change photo') : t('Choose photo')}</Text>
              </Pressable>
              {avatarUrl && (
                <Pressable accessibilityRole="button" accessibilityLabel={t('Remove profile photo')} onPress={handleRemovePhoto} disabled={avatarBusy} hitSlop={8}>
                  <Text style={styles.dangerLink}>{t('Remove')}</Text>
                </Pressable>
              )}
            </View>
          </View>
        </View>
        {avatarError && <ErrorText style={styles.error}>{avatarError}</ErrorText>}

        <ListSection
          title={t('Profile')}
          footer={t("Your phone number is only used for \"Text for help\" (Map tab) — a text-message fallback for when there's no internet for push. Never shown anywhere else.")}
        >
          {editingName ? (
            <ListBlock>
              <TextField label={t('Your name')} value={nameValue} onChangeText={setNameValue} autoCapitalize="words" />
              {nameError && <ErrorText style={styles.error}>{nameError}</ErrorText>}
              <View style={styles.buttonRow}>
                <View style={styles.flex}><Button title={t('Save')} onPress={handleSaveName} loading={nameSaving} /></View>
                <View style={styles.flex}><Button title={t('Cancel')} variant="secondary" onPress={() => setEditingName(false)} disabled={nameSaving} /></View>
              </View>
            </ListBlock>
          ) : (
            <ListRow
              icon="person"
              label={t('Name')}
              value={fullName ?? '…'}
              right={<Pressable accessibilityRole="button" accessibilityLabel={t('Edit your name')} onPress={startEditName} hitSlop={8}><Text style={styles.link}>{t('Edit')}</Text></Pressable>}
            />
          )}
          <ListRow icon="note" label={t('Email')} value={session?.user.email ?? ''} />
          {editingPhone ? (
            <ListBlock>
              <TextField label={t('Phone number')} value={phoneValue} onChangeText={setPhoneValue} keyboardType="phone-pad" placeholder="+1 555 123 4567" />
              {phoneError && <ErrorText style={styles.error}>{phoneError}</ErrorText>}
              <View style={styles.buttonRow}>
                <View style={styles.flex}><Button title={t('Save')} onPress={handleSavePhone} loading={phoneSaving} /></View>
                <View style={styles.flex}><Button title={t('Cancel')} variant="secondary" onPress={() => setEditingPhone(false)} disabled={phoneSaving} /></View>
              </View>
            </ListBlock>
          ) : (
            <ListRow
              icon="phone"
              label={t('Phone')}
              value={phoneNumber ?? t('Not set')}
              right={<Pressable accessibilityRole="button" accessibilityLabel={t('Edit your phone number')} onPress={startEditPhone} hitSlop={8}><Text style={styles.link}>{t('Edit')}</Text></Pressable>}
            />
          )}
        </ListSection>

        <ListSection
          title={t('Status')}
          footer={statusError ? <ErrorText style={styles.errorFooter}>{statusError}</ErrorText> : t('Shown next to your name and pin for {n} hours, or until you clear it.', { n: STATUS_DURATION_MINUTES / 60 })}
        >
          <ListBlock>
            <View style={styles.chipRow}>
              {QUICK_STATUSES.map((option) => {
                const selected = statusEmoji === option.emoji;
                return (
                  <Pressable
                    accessibilityRole="button"
                    key={option.emoji}
                    style={[styles.chip, selected && styles.chipSelected]}
                    onPress={() => {
                      select();
                      handleSetStatus(option.emoji, option.label);
                    }}
                    disabled={statusBusy}
                    accessibilityState={{ selected }}
                  >
                    <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{t(option.label)}</Text>
                  </Pressable>
                );
              })}
            </View>
          </ListBlock>
        </ListSection>

        <ListSection title={t('Location')} footer={sharingError ? <ErrorText style={styles.errorFooter}>{sharingError}</ErrorText> : undefined}>
          <SwitchRow icon="pin" label={t('Share my location')} detail={sharingDetail} value={sharingEnabled} onValueChange={handleToggleSharing} busy={sharingBusy} />
          {!sharingEnabled && (
            <ListBlock>
              <View style={styles.chipRow}>
                {SHARE_DURATIONS.map((option) => {
                  const selected = option.minutes === durationMinutes;
                  return (
                    <Pressable
                      accessibilityRole="button"
                      key={option.label}
                      style={[styles.chip, selected && styles.chipSelected]}
                      onPress={() => {
                        select();
                        setDurationMinutes(option.minutes);
                      }}
                      accessibilityState={{ selected }}
                    >
                      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{t(option.label)}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </ListBlock>
          )}
          <ListRow icon="pin" label={t('Places')} detail={t('Alerts when someone arrives at or leaves home, school or work.')} onPress={() => router.push('/places')} />
          <ListRow icon="home" label={t('Curfew')} detail={t("Tell your circle if you're not home by a set time.")} onPress={() => router.push('/curfew')} />
        </ListSection>

        <ListSection title={t('Safety')} footer={sosAudioError ? <ErrorText style={styles.errorFooter}>{sosAudioError}</ErrorText> : undefined}>
          <SwitchRow icon="vibrate" label={t('Shake for SOS')} detail={t('Shake hard a few times to start an SOS. It still asks first.')} value={shakeEnabled} onValueChange={setShakeEnabled} />
          <SwitchRow
            icon="fall"
            label={t('Fall detection')}
            detail={t("After a hard fall, asks \"Are you OK?\" for 30 seconds. No answer sends an SOS with your location. Works while Safe Circle is open.")}
            value={fallEnabled}
            onValueChange={setFallEnabled}
          />
          <SwitchRow
            icon="mic"
            label={t('Record audio with SOS')}
            detail={t('Records 30 seconds after you send an SOS. Only people who can see your SOS can play it, and it is deleted when you end the SOS.')}
            value={sosAudio}
            onValueChange={handleToggleSosAudio}
          />
          <ListRow icon="phone" label={t('Fake call')} detail={t('Get a realistic incoming call to leave an awkward situation.')} onPress={() => router.push('/fake-call')} />
          <ListRow icon="members" label={t('Backup contacts')} detail={t('People outside your circle to text in an emergency.')} onPress={() => router.push('/backup-contacts')} />
          <ListRow icon="medical" label={t('Medical card')} detail={t('Readable by your circle only during an SOS.')} onPress={() => router.push('/medical-card')} />
          <ListRow icon="link" label={t('Guest tracking link')} detail={t("A time-limited live link for someone without the app.")} onPress={() => router.push('/share-link')} />
        </ListSection>

        <ListSection title={t('Notifications')} footer={pushStatus || nearbyError ? <ErrorText style={styles.errorFooter}>{pushStatus ?? nearbyError}</ErrorText> : undefined}>
          <SwitchRow
            icon="bell"
            label={t('Push notifications')}
            detail={t('Arrivals, departures and SOS alerts from your circle.')}
            value={pushEnabled}
            onValueChange={handleTogglePush}
            busy={pushChecking || pushBusy}
          />
          <SwitchRow
            icon="signal"
            label={t('Nearby alerts')}
            detail={t("When someone in your circle is close by: about 500 m on foot, farther when you're driving. Needs push notifications.")}
            value={nearbyAlerts}
            onValueChange={handleToggleNearby}
            busy={nearbyChecking}
          />
        </ListSection>

        <ListSection
          title={t('Circles')}
          footer={circles.length === 0 ? t("You're not in a circle yet. Create or join one to share your location with family or friends.") : t('Tap a circle to switch to it. You stay in every circle you join.')}
        >
          {circles.map((circle) =>
            renamingCircleId === circle.id ? (
              <ListBlock key={circle.id}>
                <TextField label={t('Circle name')} value={renameValue} onChangeText={setRenameValue} autoCapitalize="words" />
                {renameError && <ErrorText style={styles.error}>{renameError}</ErrorText>}
                <View style={styles.buttonRow}>
                  <View style={styles.flex}><Button title={t('Save')} onPress={handleSaveRename} loading={renameSaving} /></View>
                  <View style={styles.flex}><Button title={t('Cancel')} variant="secondary" onPress={() => setRenamingCircleId(null)} disabled={renameSaving} /></View>
                </View>
              </ListBlock>
            ) : (
              <View key={circle.id} style={styles.circleRow}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: circle.id === selectedCircle?.id }}
                  onPress={() => setSelectedCircleId(circle.id)}
                  style={styles.circleName}
                >
                  <Icon name="family" size={21} color={colors.muted} />
                  <Text style={styles.circleNameText} numberOfLines={1}>{circle.name}</Text>
                  {circle.id === selectedCircle?.id && <Icon name="check" size={20} color={colors.accent} />}
                </Pressable>
                {circle.created_by === session?.user.id ? (
                  <>
                    <Pressable accessibilityRole="button" accessibilityLabel={`Rename ${circle.name}`} onPress={() => startRenameCircle(circle)} hitSlop={8}>
                      <Text style={styles.link}>{t('Rename')}</Text>
                    </Pressable>
                    {/* Creators delete instead of leave — leaving your own
                        circle would orphan it, see handleDeleteCircle. */}
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Delete ${circle.name}`}
                      onPress={() => confirmDeleteCircle(circle)}
                      disabled={deletingCircleId === circle.id}
                      hitSlop={8}
                    >
                      {deletingCircleId === circle.id ? <ActivityIndicator size="small" color={colors.danger} /> : <Text style={styles.dangerLink}>{t('Delete')}</Text>}
                    </Pressable>
                  </>
                ) : (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Leave ${circle.name}`}
                    onPress={() => confirmLeaveCircle(circle)}
                    disabled={leavingCircleId === circle.id}
                    hitSlop={8}
                  >
                    {leavingCircleId === circle.id ? <ActivityIndicator size="small" color={colors.danger} /> : <Text style={styles.dangerLink}>{t('Leave')}</Text>}
                  </Pressable>
                )}
              </View>
            ),
          )}
          <ListRow icon="plus" label={circles.length === 0 ? t('Create or join a circle') : t('Add another circle')} onPress={() => router.push('/add-circle')} />
          {ownsACircle && (
            <ListRow icon="shield" label={t('Join approvals')} detail={t("Approve new members before they join circles you created.")} onPress={() => router.push('/join-requests')} />
          )}
        </ListSection>

        {selectedCircle && (
          <ListSection
            title={t('Invite someone to {circle}', { circle: selectedCircle.name })}
            footer={error ? <ErrorText style={styles.errorFooter}>{t(error)}</ErrorText> : t('Creating a new code cancels the old one.')}
          >
            <ListBlock>
              {inviteCode && (
                <View style={styles.invite}>
                  <InviteQr code={inviteCode} />
                  <Text selectable style={styles.code}>{inviteCode}</Text>
                </View>
              )}
              <Button title={t('Get invite code')} onPress={handleGetInviteCode} loading={loading} />
              {inviteCode && <Button title={t('Share invite')} variant="secondary" onPress={handleShareInvite} />}
            </ListBlock>
          </ListSection>
        )}

        {/* One account for family and work: whatever was picked at signup,
            anyone can join an organization here (app/(app)/add-org.tsx). */}
        <ListSection
          title={t('Work')}
          footer={
            pendingInvite
              ? t('You started joining {org}. See what they can see before you decide.', { org: pendingInvite.name })
              : workOrgs.length === 0
                ? t("Use this account for work too. Your workplace sees you only while you're clocked in.")
                : t("You're in {orgs}. Clock in and out from the Work tab.", { orgs: workOrgs.map((o) => o.name).join(', ') })
          }
        >
          <ListRow
            icon="work"
            label={
              pendingInvite
                ? t('Finish joining {org}', { org: pendingInvite.name })
                : workOrgs.length === 0
                  ? t('Join or create an organization')
                  : t('Join another organization')
            }
            onPress={() => router.push('/add-org')}
          />
        </ListSection>

        <ListSection title={t('Privacy and security')} footer={lockError ? <ErrorText style={styles.errorFooter}>{lockError}</ErrorText> : undefined}>
          <SwitchRow icon="lock" label={t('Lock the app')} detail={t('Face ID, fingerprint or passcode to open Safe Circle.')} value={lockEnabled} onValueChange={handleToggleLock} />
          <ListRow icon="shield" label={t('How your privacy works')} onPress={() => router.push('/privacy')} />
          <ListRow icon="members" label={t("Who's checked on me")} onPress={() => router.push('/location-views')} />
          <ListRow icon="history" label={t('Location history')} onPress={() => router.push('/history-retention')} />
          <ListRow icon="eye" label={t('Ghost mode')} detail={t('Hide your location from chosen people.')} onPress={() => router.push('/ghost-mode')} />
          <ListRow icon="note" label={t('Privacy policy')} onPress={() => router.push('/privacy-policy')} />
        </ListSection>

        {(canChooseAppearance || canChooseLanguage) && (
          <ListSection title={t('Display')}>
            {canChooseAppearance && (
              <ListBlock>
                <View style={styles.blockHead}>
                  <Icon name="sun" size={21} color={colors.muted} />
                  <View style={styles.flex}>
                    <Text style={styles.blockLabel}>{t('Appearance')}</Text>
                    <Text style={styles.blockDetail}>{t("Match your iPhone's light or dark setting, or always use one.")}</Text>
                  </View>
                </View>
                <View style={styles.segment}>
                  {APPEARANCE_OPTIONS.map((option) => {
                    const selected = appearance === option.value;
                    return (
                      <Pressable
                        key={option.value}
                        style={[styles.segmentItem, selected && styles.segmentSelected]}
                        onPress={() => {
                          if (selected) return;
                          select();
                          setAppearancePref(option.value);
                          setAppearance(option.value);
                          applyAppearancePref(option.value); // switches the whole app now
                        }}
                        accessibilityRole="radio"
                        accessibilityState={{ selected }}
                      >
                        <Text style={[styles.segmentText, selected && styles.segmentTextSelected]}>{t(option.label)}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </ListBlock>
            )}
            {canChooseLanguage && (
              <ListBlock>
                <View style={styles.blockHead}>
                  <Icon name="globe" size={21} color={colors.muted} />
                  <View style={styles.flex}>
                    <Text style={styles.blockLabel} accessibilityRole="header">{t('Language')}</Text>
                    <Text style={styles.blockDetail}>{t("Follow your phone's language, or always use one.")}</Text>
                  </View>
                </View>
                <View style={styles.segment}>
                  {LANGUAGE_OPTIONS.map((option) => {
                    const selected = languagePref === option.value;
                    return (
                      <Pressable
                        key={option.value}
                        style={[styles.segmentItem, selected && styles.segmentSelected]}
                        onPress={() => {
                          if (selected) return;
                          select();
                          setLanguagePref(option.value);
                          applyLanguagePref(option.value); // switches the whole app now
                        }}
                        accessibilityRole="radio"
                        accessibilityState={{ selected }}
                        // read the language's own name in that language
                        accessibilityLanguage={option.value === 'es' ? 'es' : option.value === 'en' ? 'en' : undefined}
                      >
                        <Text style={[styles.segmentText, selected && styles.segmentTextSelected]}>
                          {option.value === 'system' ? t(option.label) : option.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </ListBlock>
            )}
          </ListSection>
        )}

        <ListSection title={t('Account')}>
          <ListRow icon="download" label={t('Download my data')} onPress={handleExportData} busy={exporting} />
          <ListRow icon="help" label={t('Show the welcome tour')} onPress={showTourAgain} />
          <ListRow icon="logout" label={t('Sign out')} onPress={handleSignOut} />
          <ListRow icon="trash" label={t('Delete my account')} destructive onPress={() => router.push('/delete-account')} />
        </ListSection>

        <View style={styles.about}>
          <Text style={styles.aboutTitle}>{t('Safe Circle')}</Text>
          <Text style={styles.blockDetail}>{t('Created and developed by Surendra B K')}</Text>
          <Text style={styles.blockDetail}>{t('github.com/surendr7a/SafeCircle')}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = themed(() => StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: appColors.page },
  content: { padding: spacing.md, paddingBottom: spacing.xl, gap: spacing.lg },
  title: { fontSize: 32, fontWeight: '700', color: appColors.ink, letterSpacing: -0.5 },
  flex: { flex: 1 },
  profile: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.xs },
  profileText: { flex: 1, gap: 2 },
  profileName: { fontSize: 20, fontWeight: '600', color: appColors.ink },
  profileEmail: { fontSize: 14, color: appColors.muted },
  links: { flexDirection: 'row', gap: spacing.md, marginTop: 4 },
  link: { color: colors.accent, fontSize: 15, fontWeight: '500' },
  dangerLink: { color: colors.danger, fontSize: 15, fontWeight: '500' },
  photoBusy: { opacity: 0.4 },
  buttonRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: { borderRadius: radius.full, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: colors.chip },
  chipSelected: { backgroundColor: colors.accentFill },
  chipText: { fontSize: 14, color: appColors.ink, fontWeight: '500' },
  chipTextSelected: { color: '#fff' },
  circleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingRight: spacing.md, minHeight: 48 },
  circleName: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingLeft: spacing.md },
  circleNameText: { flexShrink: 1, fontSize: 16, color: appColors.ink },
  invite: { alignItems: 'center', gap: spacing.sm, paddingBottom: spacing.xs },
  code: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: 4,
    color: appColors.ink,
    fontVariant: ['tabular-nums'],
  },
  blockHead: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  blockLabel: { fontSize: 16, color: appColors.ink },
  blockDetail: { fontSize: 13, lineHeight: 18, color: appColors.muted },
  segment: { flexDirection: 'row', backgroundColor: colors.chip, borderRadius: 10, padding: 3, gap: 3 },
  segmentItem: { flex: 1, alignItems: 'center', paddingVertical: 7, borderRadius: 8 },
  segmentSelected: { backgroundColor: colors.card, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  segmentText: { fontSize: 14, color: appColors.muted, fontWeight: '500' },
  segmentTextSelected: { color: appColors.ink, fontWeight: '600' },
  about: { alignItems: 'center', gap: 2, paddingTop: spacing.sm },
  aboutTitle: { fontSize: 13, color: appColors.ink, fontWeight: '600' },
  error: { color: colors.danger, fontSize: 14 },
  errorFooter: { color: colors.danger, fontSize: 13, paddingHorizontal: spacing.md },
}));
