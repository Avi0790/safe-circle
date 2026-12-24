import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { File } from 'expo-file-system';
import { supabase } from '@/lib/supabase';

// SOS evidence: an optional 30-second recording that goes out with your SOS.
// Off unless you turn it on (Settings → Safety). The recording itself is done
// by components/SosAudioRecorder.tsx, mounted once for the signed-in app;
// this file holds the setting, the live status the SOS banner shows, and
// the upload. Who can play it back is decided by the database (migration
// ...000082_sos_audio.sql): the same people who can see the SOS.

export const SOS_AUDIO_SECONDS = 30;
const PREF_KEY = 'safecircle.sosAudio.v1';
export const SOS_AUDIO_BUCKET = 'sos-audio';

export async function getSosAudioEnabled(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(PREF_KEY)) === '1';
  } catch {
    return false;
  }
}

export async function setSosAudioEnabled(on: boolean): Promise<void> {
  try {
    await AsyncStorage.setItem(PREF_KEY, on ? '1' : '0');
  } catch {
    // a setting that didn't save just stays off; nothing else breaks
  }
}

export type SosAudioStatus =
  | { state: 'idle' }
  | { state: 'recording'; secondsLeft: number }
  | { state: 'uploading' }
  | { state: 'attached' }
  | { state: 'failed'; message: string };

let status: SosAudioStatus = { state: 'idle' };
const statusListeners = new Set<(s: SosAudioStatus) => void>();

export function getSosAudioStatus(): SosAudioStatus {
  return status;
}

export function setSosAudioStatus(next: SosAudioStatus) {
  status = next;
  statusListeners.forEach((l) => l(next));
}

export function onSosAudioStatus(listener: (s: SosAudioStatus) => void): () => void {
  statusListeners.add(listener);
  return () => statusListeners.delete(listener);
}

// lib/sos.ts calls this after an SOS goes through; the recorder listens.
const sentListeners = new Set<() => void>();

export function notifySosSent() {
  sentListeners.forEach((l) => l());
}

export function onSosSent(listener: () => void): () => void {
  sentListeners.add(listener);
  return () => sentListeners.delete(listener);
}

async function readBytes(uri: string): Promise<ArrayBuffer> {
  if (Platform.OS === 'web') return (await fetch(uri)).arrayBuffer();
  return new File(uri).arrayBuffer();
}

/** Upload a finished recording and attach it to your newest active SOS. */
export async function uploadSosAudio(userId: string, uri: string): Promise<{ ok: true } | { ok: false; message: string }> {
  try {
    const web = Platform.OS === 'web';
    const path = `${userId}/${Date.now()}.${web ? 'webm' : 'm4a'}`;
    const bytes = await readBytes(uri);
    const { error: uploadError } = await supabase.storage
      .from(SOS_AUDIO_BUCKET)
      .upload(path, bytes, { contentType: web ? 'audio/webm' : 'audio/mp4' });
    if (uploadError) return { ok: false, message: uploadError.message };
    const { error } = await supabase.rpc('attach_sos_audio', { p_path: path });
    if (error) {
      await supabase.storage.from(SOS_AUDIO_BUCKET).remove([path]).catch(() => {});
      return { ok: false, message: error.message };
    }
    return { ok: true };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : String(e) };
  }
}

/** A link to play a recording, good for ten minutes. */
export async function sosAudioUrl(path: string): Promise<string | null> {
  const { data } = await supabase.storage.from(SOS_AUDIO_BUCKET).createSignedUrl(path, 60 * 10);
  return data?.signedUrl ?? null;
}

/** Remove your own recording (when you end your SOS). */
export async function deleteSosAudio(path: string): Promise<void> {
  await supabase.storage.from(SOS_AUDIO_BUCKET).remove([path]).catch(() => {});
}
