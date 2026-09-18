export type MediaKind = 'ultrasound' | 'probe' | 'camera' | 'audio';
export type MediaState = 'READY' | 'CONNECTING' | 'LIVE' | 'RECONNECTING' | 'FAILED' | 'ENDED';
export type LocalSources = Partial<Record<MediaKind, MediaStream>>;
export interface MediaPeer {
  id: string;
  userId: string;
  role: string;
  name: string;
}
export interface RemoteSource {
  peer: MediaPeer;
  kind: MediaKind;
  stream: MediaStream;
}
export interface NetworkStats {
  quality: 'checking' | 'good' | 'fair' | 'poor';
  latencyMs?: number;
  uploadKbps?: number;
}
