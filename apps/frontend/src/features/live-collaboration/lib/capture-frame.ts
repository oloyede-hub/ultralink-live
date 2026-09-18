import type { CapturedFrame } from '@/features/live-collaboration/types/annotation.types';
export function captureFrame(video: HTMLVideoElement | null): CapturedFrame {
  if (!video || video.readyState < 2 || !video.videoWidth || !video.videoHeight)
    throw new Error('Wait for a live video frame before capturing.');
  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Frame capture is unavailable in this browser.');
  context.drawImage(video, 0, 0);
  return { canvas, capturedAt: new Date().toISOString() };
}
export function frameBlob(frame: CapturedFrame): Promise<Blob> {
  return new Promise((resolve, reject) =>
    frame.canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Could not encode the frame.'))),
      'image/png',
    ),
  );
}
