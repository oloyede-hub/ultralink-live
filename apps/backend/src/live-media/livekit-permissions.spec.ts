import { liveKitPublishSources } from './livekit-permissions';
import { TrackSource } from 'livekit-server-sdk';

describe('liveKitPublishSources', () => {
  it('allows session participants to publish only their permitted LiveKit sources', () => {
    expect(liveKitPublishSources('HOST')).toEqual([
      TrackSource.CAMERA,
      TrackSource.MICROPHONE,
    ]);
    expect(liveKitPublishSources('EXPERT')).toEqual([
      TrackSource.CAMERA,
      TrackSource.MICROPHONE,
    ]);
    expect(liveKitPublishSources('OPERATOR')).toEqual([
      TrackSource.CAMERA,
      TrackSource.MICROPHONE,
    ]);
    expect(liveKitPublishSources('AUXILIARY', true)).toEqual([
      TrackSource.CAMERA,
    ]);
    expect(liveKitPublishSources('OBSERVER')).toEqual([]);
  });
});
