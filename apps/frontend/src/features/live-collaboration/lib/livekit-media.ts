import {
  Room,
  RoomEvent,
  ConnectionQuality,
  DisconnectReason,
  type Participant,
  type RemoteParticipant,
  type RemoteTrackPublication,
} from 'livekit-client';
import { LiveKitPublisher, remoteSource } from './livekit-tracks';
import type {
  LocalSources,
  MediaState,
  NetworkStats,
  RemoteSource,
} from '@/features/live-collaboration/types/media.types';
export interface LiveKitGrant {
  serverUrl: string;
  token: string;
  roomName: string;
  identity: string;
  provider: 'LIVEKIT';
}
export class LiveKitMedia {
  readonly room = new Room({
    adaptiveStream: false,
    dynacast: true,
    stopLocalTrackOnUnpublish: false,
  });
  private publisher: LiveKitPublisher;
  private sources = new Map<string, RemoteSource>();
  private timer?: ReturnType<typeof setInterval>;
  private closed = false;
  private ready = false;
  private pendingSources: LocalSources = {};
  constructor(
    private onRemote: (sources: RemoteSource[]) => void,
    private onState: (state: MediaState) => void,
    private onNetwork: (stats: NetworkStats) => void,
    private onError: (error: string) => void,
  ) {
    this.publisher = new LiveKitPublisher(this.room, onError);
    const refresh = (publication: RemoteTrackPublication, participant: RemoteParticipant) => {
      const source = remoteSource(publication, participant);
      if (source) this.sources.set(publication.trackSid, source);
      else this.sources.delete(publication.trackSid);
      this.onRemote([...this.sources.values()]);
    };
    this.room.on(RoomEvent.TrackSubscribed, (_track, publication, participant) =>
      refresh(publication, participant),
    );
    this.room.on(RoomEvent.TrackUnsubscribed, (_track, publication) => {
      this.sources.delete(publication.trackSid);
      this.onRemote([...this.sources.values()]);
    });
    this.room.on(RoomEvent.TrackMuted, (publication, participant) => {
      if (!participant.isLocal)
        refresh(publication as RemoteTrackPublication, participant as RemoteParticipant);
    });
    this.room.on(RoomEvent.TrackUnmuted, (publication, participant) => {
      if (!participant.isLocal)
        refresh(publication as RemoteTrackPublication, participant as RemoteParticipant);
    });
    this.room.on(RoomEvent.ParticipantDisconnected, (participant) => {
      for (const [id, source] of this.sources)
        if (source.peer.id === participant.identity) this.sources.delete(id);
      this.onRemote([...this.sources.values()]);
    });
    this.room.on(RoomEvent.Reconnecting, () => this.onState('RECONNECTING'));
    this.room.on(RoomEvent.SignalReconnecting, () => this.onState('RECONNECTING'));
    this.room.on(RoomEvent.Reconnected, () => {
      this.onState('LIVE');
      this.onError('');
    });
    this.room.on(RoomEvent.Disconnected, (reason) => {
      if (this.closed) return;
      this.onRemote([]);
      const ended =
        reason === DisconnectReason.PARTICIPANT_REMOVED ||
        reason === DisconnectReason.ROOM_DELETED ||
        reason === DisconnectReason.DUPLICATE_IDENTITY;
      this.onState(ended ? 'ENDED' : 'FAILED');
      this.onError(
        ended
          ? 'Live session access ended or this session was opened elsewhere.'
          : 'LiveKit connection ended. Retry the session connection.',
      );
    });
    this.room.on(
      RoomEvent.ConnectionQualityChanged,
      (_quality: ConnectionQuality, participant: Participant) => {
        if (participant.isLocal) void this.stats();
      },
    );
    this.room.on(RoomEvent.MediaDevicesError, () =>
      this.onError('A media device is unavailable. Check device settings.'),
    );
  }
  async connect(grant: LiveKitGrant, sources: LocalSources, auxiliary: boolean) {
    this.pendingSources = sources;
    this.onState('CONNECTING');
    await this.room.connect(grant.serverUrl, grant.token, { autoSubscribe: !auxiliary });
    if (this.closed) {
      await this.room.disconnect(false);
      return;
    }
    this.ready = true;
    await this.publisher.update(this.pendingSources);
    if (this.closed) return;
    this.onState('LIVE');
    this.timer = setInterval(() => void this.stats(), 4000);
  }
  update(sources: LocalSources) {
    this.pendingSources = sources;
    return this.ready && !this.closed ? this.publisher.update(sources) : Promise.resolve();
  }
  private async stats() {
    if (this.closed) return;
    const quality = this.room.localParticipant.connectionQuality;
    let latencyMs: number | undefined,
      uploadKbps = 0;
    for (const publication of this.room.localParticipant.trackPublications.values()) {
      const track = publication.track;
      if (!track) continue;
      uploadKbps += track.currentBitrate / 1000;
      const report = await track.getRTCStatsReport().catch(() => undefined);
      report?.forEach((item) => {
        if (
          item.type === 'candidate-pair' &&
          item.state === 'succeeded' &&
          typeof item.currentRoundTripTime === 'number'
        )
          latencyMs = Math.max(latencyMs || 0, item.currentRoundTripTime * 1000);
      });
    }
    if (!this.closed)
      this.onNetwork({
        quality:
          quality === ConnectionQuality.Excellent || quality === ConnectionQuality.Good
            ? 'good'
            : quality === ConnectionQuality.Poor || quality === ConnectionQuality.Lost
              ? 'poor'
              : 'checking',
        latencyMs,
        uploadKbps,
      });
  }
  close() {
    this.closed = true;
    clearInterval(this.timer);
    this.publisher.stop();
    this.room.removeAllListeners();
    this.sources.clear();
    this.onRemote([]);
    void this.room.disconnect(false);
  }
}
