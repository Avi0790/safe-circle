import { useEffect, useRef } from 'react';
import { RecordingPresets, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioRecorder } from 'expo-audio';
import { useAuth } from '@/contexts/AuthContext';
import {
  getSosAudioEnabled,
  onSosSent,
  setSosAudioStatus,
  SOS_AUDIO_SECONDS,
  uploadSosAudio,
} from '@/lib/sosAudio';
import { t } from '@/lib/i18n';

// Records the 30 seconds after an SOS goes out, when you've turned that on
// (Settings → Safety → Record audio with SOS), then uploads it so your
// circle can play it from the SOS banner. Mounted once in the signed-in
// app; draws nothing. Every way of sending an SOS (button, shake, fall,
// CarPlay) goes through lib/sos.ts, which tells this.
export function SosAudioRecorder() {
  const { session } = useAuth();
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const busy = useRef(false);
  const userId = session?.user.id;

  useEffect(() => {
    if (!userId) return;
    return onSosSent(async () => {
      if (busy.current || !(await getSosAudioEnabled())) return;
      busy.current = true;
      let tick: ReturnType<typeof setInterval> | null = null;
      try {
        const permission = await requestRecordingPermissionsAsync();
        if (!permission.granted) {
          setSosAudioStatus({ state: 'failed', message: t('Allow the microphone in Settings to record with SOS.') });
          return;
        }
        await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
        await recorder.prepareToRecordAsync();
        recorder.record();
        let left = SOS_AUDIO_SECONDS;
        setSosAudioStatus({ state: 'recording', secondsLeft: left });
        await new Promise<void>((done) => {
          tick = setInterval(() => {
            left -= 1;
            if (left <= 0) {
              if (tick) clearInterval(tick);
              done();
            } else setSosAudioStatus({ state: 'recording', secondsLeft: left });
          }, 1000);
        });
        await recorder.stop();
        await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => {});
        const uri = recorder.uri;
        if (!uri) {
          setSosAudioStatus({ state: 'failed', message: t("The recording didn't save.") });
          return;
        }
        setSosAudioStatus({ state: 'uploading' });
        const result = await uploadSosAudio(userId, uri);
        setSosAudioStatus(result.ok ? { state: 'attached' } : { state: 'failed', message: result.message });
      } catch (e) {
        setSosAudioStatus({ state: 'failed', message: e instanceof Error ? e.message : String(e) });
      } finally {
        if (tick) clearInterval(tick);
        busy.current = false;
      }
    });
  }, [userId, recorder]);

  return null;
}
