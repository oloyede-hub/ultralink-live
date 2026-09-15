import { TrackSource } from 'livekit-server-sdk';

export const liveKitPublishSources = (
  role: string,
  auxiliary = false,
): TrackSource[] => {
  if (auxiliary) return [TrackSource.CAMERA];
  if (['HOST', 'OPERATOR', 'EXPERT'].includes(role))
    return [TrackSource.CAMERA, TrackSource.MICROPHONE];
  return [];
};
