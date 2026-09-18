import {
  Track,
  type Room,
  type LocalTrackPublication,
  type RemoteParticipant,
  type RemoteTrackPublication,
} from 'livekit-client';
import type {
  LocalSources,
  MediaKind,
  RemoteSource,
} from '@/features/live-collaboration/types/media.types';
export const sourceFor = (kind: MediaKind) =>
  kind === 'audio' ? Track.Source.Microphone : Track.Source.Camera;
export function remoteSource(
  publication: RemoteTrackPublication,
  participant: RemoteParticipant,
): RemoteSource | undefined {
  const track = publication.track;
  if (!track || publication.isMuted) return;
  let role: string;
  try {
    role = JSON.parse(participant.metadata || '{}').role;
  } catch {
    return;
  }
  const kind = publication.trackName as MediaKind;
  const allowed =
    role === 'AUXILIARY'
      ? ['probe']
      : ['HOST', 'OPERATOR'].includes(role)
        ? ['ultrasound', 'probe', 'camera', 'audio']
        : ['camera', 'audio'];
  if (!allowed.includes(kind) || publication.source !== sourceFor(kind)) return;
  return {
    peer: {
      id: participant.identity,
      userId: participant.identity,
      name: participant.name || 'Participant',
      role,
    },
    kind,
    stream: new MediaStream([track.mediaStreamTrack]),
  };
}
export class LiveKitPublisher {
  private publications = new Map<MediaKind, LocalTrackPublication>();
  private queue = Promise.resolve();
  private stopped = false;
  constructor(
    private room: Room,
    private error: (message: string) => void,
  ) {}
  update(sources: LocalSources) {
    this.queue = this.queue
      .then(async () => {
        if (this.stopped) return;
        for (const kind of ['ultrasound', 'probe', 'camera', 'audio'] as const) {
          const track = sources[kind]?.getTracks()[0],
            current = this.publications.get(kind);
          if (track && track.readyState === 'ended') continue;
          if (!track && current?.track) {
            await this.room.localParticipant.unpublishTrack(current.track, false);
            this.publications.delete(kind);
          } else if (track && current?.track && current.track.mediaStreamTrack !== track)
            await current.track.replaceTrack(track, true);
          else if (track && !current) {
            const main = kind === 'ultrasound';
            track.contentHint = kind === 'audio' ? 'speech' : main ? 'detail' : 'motion';
            const publication = await this.room.localParticipant.publishTrack(track, {
              name: kind,
              source: sourceFor(kind),
              simulcast: kind !== 'audio',
              videoCodec: 'vp8',
              degradationPreference: main ? 'maintain-resolution' : 'maintain-framerate',
              videoEncoding: { maxBitrate: main ? 6000000 : 700000, maxFramerate: main ? 30 : 20 },
              stopMicTrackOnMute: false,
            });
            if (this.stopped) {
              await this.room.localParticipant.unpublishTrack(publication.track!, false);
              return;
            }
            this.publications.set(kind, publication);
          }
        }
      })
      .catch(() => {
        if (!this.stopped)
          this.error(
            'Unable to publish a media source to LiveKit. Check device access and reconnect.',
          );
      });
    return this.queue;
  }
  stop() {
    this.stopped = true;
  }
}
