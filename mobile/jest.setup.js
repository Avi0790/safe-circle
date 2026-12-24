// Native modules with no JavaScript fallback get a stand-in for tests.

// expo-audio: SOS recordings (components/SosAudioRecorder.tsx) and playback
// (components/SosBanner.tsx). Tests that care override these per test.
jest.mock('expo-audio', () => {
  const recorder = {
    prepareToRecordAsync: jest.fn(async () => {}),
    record: jest.fn(),
    stop: jest.fn(async () => {}),
    uri: null,
  };
  return {
    RecordingPresets: { HIGH_QUALITY: {}, LOW_QUALITY: {} },
    useAudioRecorder: () => recorder,
    createAudioPlayer: jest.fn(() => ({
      play: jest.fn(),
      pause: jest.fn(),
      remove: jest.fn(),
      seekTo: jest.fn(),
      addListener: jest.fn(() => ({ remove: jest.fn() })),
    })),
    requestRecordingPermissionsAsync: jest.fn(async () => ({ granted: true, status: 'granted' })),
    getRecordingPermissionsAsync: jest.fn(async () => ({ granted: true, status: 'granted' })),
    setAudioModeAsync: jest.fn(async () => {}),
  };
});
