import { useEffect, useRef, useState } from 'react';
import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { timeAgo } from '@/lib/format';
import { formatMedicalCard } from '@/lib/medicalCard';
import type { SosEvent } from '@/lib/types';
import { colors, radius, spacing, themed, typography } from '@/lib/theme';
import { t } from '@/lib/i18n';
import { IconLabel } from '@/components/ui/IconLabel';
import { localizeSosMessage } from '@/lib/sosMessages';
import { Icon } from '@/components/ui/Icon';
import { deleteSosAudio, getSosAudioStatus, onSosAudioStatus, sosAudioUrl, type SosAudioStatus } from '@/lib/sosAudio';

export function SosBanner({ events, onChanged }: { events: SosEvent[]; onChanged: () => void }) {
  const { session } = useAuth();
  const [resolvingId, setResolvingId] = useState<number | null>(null);
  const [acknowledgingId, setAcknowledgingId] = useState<number | null>(null);

  if (events.length === 0) return null;

  async function handleResolve(id: number) {
    setResolvingId(id);
    const event = events.find((e) => e.id === id);
    await supabase
      .from('sos_events')
      .update({ resolved_at: new Date().toISOString(), resolved_by: session?.user.id })
      .eq('id', id);
    // your own recording goes when you end your SOS
    if (event?.audio_path && event.user_id === session?.user.id) await deleteSosAudio(event.audio_path);
    setResolvingId(null);
    onChanged();
  }

  // RLS only returns the card while this person's SOS is active (migration
  // ...000042_medical_card.sql) — so this can never leak it outside one.
  async function handleMedical(event: SosEvent) {
    const { data } = await supabase
      .from('medical_cards')
      .select('*')
      .eq('user_id', event.user_id)
      .maybeSingle();
    const name = event.profiles?.full_name ?? t('They');
    Alert.alert(
      t("🩺 {name}'s medical card", { name }),
      formatMedicalCard(data) ?? t("{name} hasn't added any medical information.", { name }),
    );
  }

  async function handleAcknowledge(id: number) {
    setAcknowledgingId(id);
    await supabase.rpc('acknowledge_sos', { p_sos_event_id: id });
    setAcknowledgingId(null);
    onChanged();
  }

  return (
    <View style={styles.container}>
      {events.map((event) => {
        const isMine = event.user_id === session?.user.id;
        const acks = event.sos_acknowledgements ?? [];
        const iAcknowledged = acks.some((a) => a.user_id === session?.user.id);
        return (
          <View key={event.id} style={styles.banner}>
            <IconLabel
              style={styles.title}
              size={20}
              text={isMine ? t('🆘 Your SOS is active') : t('🆘 {name} needs help', { name: event.profiles?.full_name ?? t('Someone') })}
            />
            {event.message && <Text style={styles.message}>"{localizeSosMessage(event.message)}"</Text>}
            {isMine && acks.length > 0 && (
              <IconLabel
                style={styles.acks}
                text={t(acks.length === 1 ? '👀 {names} is on it' : '👀 {names} are on it', {
                  names: acks.map((a) => a.profiles?.full_name ?? t('Someone')).join(', '),
                })}
              />
            )}
            {isMine && <MyRecordingStatus />}
            {event.audio_path ? <PlayRecording path={event.audio_path} /> : null}
            <View style={styles.footer}>
              <Text style={styles.time}>{timeAgo(event.created_at)}</Text>
              <View style={styles.buttonRow}>
                {!isMine && (
                  <Pressable accessibilityRole="button" style={styles.button} onPress={() => handleMedical(event)}>
                    <IconLabel style={styles.buttonText} size={16} text={t('🩺 Medical')} />
                  </Pressable>
                )}
                {!isMine && (
                  <Pressable
                    accessibilityRole="button"
                    style={styles.button}
                    onPress={() => handleAcknowledge(event.id)}
                    disabled={acknowledgingId === event.id || iAcknowledged}
                  >
                    {acknowledgingId === event.id ? (
                      <ActivityIndicator color="#fff" size="small" />
                    ) : (
                      <IconLabel style={styles.buttonText} size={16} text={iAcknowledged ? t("✓ You're on it") : t("I'm on my way")} />
                    )}
                  </Pressable>
                )}
                <Pressable
                  accessibilityRole="button"
                  style={styles.button}
                  onPress={() => handleResolve(event.id)}
                  disabled={resolvingId === event.id}
                >
                  {resolvingId === event.id ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <Text style={styles.buttonText}>{isMine ? t('Cancel SOS') : t('Mark resolved')}</Text>
                  )}
                </Pressable>
              </View>
            </View>
          </View>
        );
      })}
    </View>
  );
}

// On your own SOS: what the optional recording is doing (lib/sosAudio.ts).
function MyRecordingStatus() {
  const [status, setStatus] = useState<SosAudioStatus>(getSosAudioStatus());
  useEffect(() => onSosAudioStatus(setStatus), []);
  if (status.state === 'idle' || status.state === 'attached') return null;
  const text =
    status.state === 'recording'
      ? t('Recording audio for your circle · {s}s left', { s: status.secondsLeft })
      : status.state === 'uploading'
        ? t('Sending the recording…')
        : t("Couldn't send the recording: {reason}", { reason: status.message });
  return (
    <View style={styles.recRow} accessibilityLiveRegion="polite">
      {status.state === 'recording' && <View style={styles.recDot} />}
      <Icon name="mic" size={16} color="#fff" />
      <Text style={styles.acks}>{text}</Text>
    </View>
  );
}

// Anyone who can see the SOS can play its recording, streamed from a link
// that works for ten minutes.
function PlayRecording({ path }: { path: string }) {
  const player = useRef<AudioPlayer | null>(null);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  useEffect(
    () => () => {
      player.current?.remove();
      player.current = null;
    },
    [],
  );
  async function toggle() {
    if (playing && player.current) {
      player.current.pause();
      setPlaying(false);
      return;
    }
    if (!player.current) {
      setLoading(true);
      const url = await sosAudioUrl(path);
      setLoading(false);
      if (!url) {
        Alert.alert(t("Couldn't play the recording"), t('Try again in a moment.'));
        return;
      }
      player.current = createAudioPlayer(url);
      player.current.addListener('playbackStatusUpdate', (st) => {
        if (st.didJustFinish) {
          setPlaying(false);
          player.current?.seekTo(0);
        }
      });
    }
    player.current.play();
    setPlaying(true);
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={playing ? t('Pause the SOS recording') : t('Play the SOS recording')}
      onPress={toggle}
      style={({ pressed }) => [styles.playButton, pressed && { opacity: 0.8 }]}
    >
      {loading ? <ActivityIndicator color="#fff" size="small" /> : <Icon name={playing ? 'pause' : 'play'} size={18} color="#fff" />}
      <Text style={styles.buttonText}>{playing ? t('Pause recording') : t('Play recording')}</Text>
    </Pressable>
  );
}

const styles = themed(() => StyleSheet.create({
  container: { gap: spacing.xs, padding: spacing.sm },
  banner: {
    backgroundColor: colors.dangerFill,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
  },
  title: { color: '#fff', fontWeight: '700', fontSize: 15 },
  message: { ...typography.caption, color: '#fff', opacity: 0.9 },
  acks: { ...typography.caption, color: '#fff', opacity: 0.95, fontWeight: '600' },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
    gap: spacing.xs,
  },
  buttonRow: { flexDirection: 'row', gap: spacing.xs },
  recRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  recDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#fff' },
  playButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    backgroundColor: 'rgba(0,0,0,0.22)',
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    marginTop: 2,
  },
  time: { color: '#fff', fontSize: 12, opacity: 0.85 },
  button: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.sm,
  },
  buttonText: { color: '#fff', fontWeight: '600', fontSize: 13 },
}));
