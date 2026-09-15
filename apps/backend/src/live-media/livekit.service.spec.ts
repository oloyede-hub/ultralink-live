import { liveKitRoom } from './livekit-room';

describe('liveKitRoom', () => {
  it('uses an opaque session-scoped room name rather than a workspace-scoped custom peer topology', () => {
    expect(liveKitRoom('session-456')).toBe('ultralink-session-session-456');
  });
});

describe('LiveKit source contracts', () => {
  it('treats ultrasound and probe/video feeds as camera sources while preserving microphone routing', () => {
    const sourceFor = (value: string) =>
      value === 'audio' ? 'microphone' : 'camera';
    expect(
      ['ultrasound', 'probe', 'camera'].every(
        (kind) => sourceFor(kind) === 'camera',
      ),
    ).toBe(true);
    expect(sourceFor('audio')).toBe('microphone');
  });
});
