import type { Annotation, FramePair } from './annotation.types';
export interface SavedCapture {
  id: string;
  fileName: string;
  captureMetadata?: { label?: string; note?: string; capturedAt?: string };
}
export interface SaveCaptureInput {
  pair: FramePair;
  items: Annotation[];
  label: string;
  note: string;
}
export interface PhonePairing {
  credential: string;
  workspaceId: string;
  sessionId: string;
  expiresAt: string;
}
