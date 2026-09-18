export type Point = { x: number; y: number };
export type AnnotationKind = 'draw' | 'arrow' | 'rectangle' | 'circle' | 'text' | 'measure';
export type Annotation = {
  id: string;
  type: AnnotationKind;
  points: Point[];
  text?: string;
  authorId?: string;
};
export type Tool = AnnotationKind | 'pointer';
export type CapturedFrame = { canvas: HTMLCanvasElement; capturedAt: string };
export type FramePair = { ultrasound: CapturedFrame; probe?: CapturedFrame; requestId: string };
export function pixelDistance(points: Point[], width: number, height: number) {
  const a = points[0],
    b = points[points.length - 1];
  return a && b ? Math.hypot((b.x - a.x) * width, (b.y - a.y) * height) : 0;
}
export function normalizedPoint(
  clientX: number,
  clientY: number,
  rect: { left: number; top: number; width: number; height: number },
): Point {
  return {
    x: Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)),
    y: Math.max(0, Math.min(1, (clientY - rect.top) / rect.height)),
  };
}
