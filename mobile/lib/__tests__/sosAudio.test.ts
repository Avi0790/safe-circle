// SOS evidence (lib/sosAudio.ts): an opt-in recording uploaded and attached
// to your own active SOS, against a stand-in server.
const mockUploads: { bucket: string; path: string; contentType?: string }[] = [];
const mockRemoved: string[] = [];
const mockRpc = jest.fn();

jest.mock('@/lib/supabase', () => ({
  supabase: {
    rpc: (...args: unknown[]) => mockRpc(...args),
    storage: {
      from: (bucket: string) => ({
        upload: async (path: string, _bytes: unknown, opts: { contentType?: string }) => {
          mockUploads.push({ bucket, path, contentType: opts?.contentType });
          return { error: null };
        },
        remove: async (paths: string[]) => {
          mockRemoved.push(...paths);
          return { error: null };
        },
        createSignedUrl: async (path: string) => ({ data: { signedUrl: `https://signed/${path}` } }),
      }),
    },
  },
}));
jest.mock('expo-file-system', () => ({
  File: jest.fn().mockImplementation(() => ({ arrayBuffer: async () => new ArrayBuffer(8) })),
}));

import {
  getSosAudioEnabled,
  getSosAudioStatus,
  notifySosSent,
  onSosAudioStatus,
  onSosSent,
  setSosAudioEnabled,
  setSosAudioStatus,
  sosAudioUrl,
  uploadSosAudio,
} from '@/lib/sosAudio';

beforeEach(() => {
  mockUploads.length = 0;
  mockRemoved.length = 0;
  mockRpc.mockReset();
});

describe('SOS recording setting', () => {
  it('is off until you turn it on', async () => {
    expect(await getSosAudioEnabled()).toBe(false);
    await setSosAudioEnabled(true);
    expect(await getSosAudioEnabled()).toBe(true);
    await setSosAudioEnabled(false);
    expect(await getSosAudioEnabled()).toBe(false);
  });
});

describe('SOS recording upload', () => {
  it("uploads into your own folder and attaches it to your SOS", async () => {
    mockRpc.mockResolvedValue({ data: 7, error: null });
    const result = await uploadSosAudio('user-1', 'file:///rec.m4a');
    expect(result).toEqual({ ok: true });
    expect(mockUploads).toHaveLength(1);
    expect(mockUploads[0].bucket).toBe('sos-audio');
    expect(mockUploads[0].path).toMatch(/^user-1\/\d+\.m4a$/);
    expect(mockUploads[0].contentType).toBe('audio/mp4');
    expect(mockRpc).toHaveBeenCalledWith('attach_sos_audio', { p_path: mockUploads[0].path });
  });

  it('removes the file again if there is no active SOS to attach it to', async () => {
    mockRpc.mockResolvedValue({ data: null, error: { message: 'You have no active SOS to attach it to.' } });
    const result = await uploadSosAudio('user-1', 'file:///rec.m4a');
    expect(result).toEqual({ ok: false, message: 'You have no active SOS to attach it to.' });
    expect(mockRemoved).toEqual([mockUploads[0].path]);
  });

  it('plays from a short-lived signed link', async () => {
    expect(await sosAudioUrl('user-1/1.m4a')).toBe('https://signed/user-1/1.m4a');
  });
});

describe('SOS recording signals', () => {
  it('tells the recorder when an SOS goes out', () => {
    const heard = jest.fn();
    const stop = onSosSent(heard);
    notifySosSent();
    stop();
    notifySosSent();
    expect(heard).toHaveBeenCalledTimes(1);
  });

  it('shares the recording status with the banner', () => {
    const seen: string[] = [];
    const stop = onSosAudioStatus((s) => seen.push(s.state));
    setSosAudioStatus({ state: 'recording', secondsLeft: 30 });
    setSosAudioStatus({ state: 'uploading' });
    setSosAudioStatus({ state: 'attached' });
    stop();
    expect(seen).toEqual(['recording', 'uploading', 'attached']);
    expect(getSosAudioStatus()).toEqual({ state: 'attached' });
  });
});
