import { BadRequestException } from '@nestjs/common';
import { isUUID } from 'class-validator';
export interface Point {
  x: number;
  y: number;
}
export interface Annotation {
  id: string;
  type: 'draw' | 'arrow' | 'rectangle' | 'circle' | 'text' | 'measure';
  points: Point[];
  text?: string;
  authorId?: string;
}
export function annotations(value: unknown): Annotation[] {
  if (!Array.isArray(value) || value.length > 100)
    throw new BadRequestException('Use at most 100 annotations.');
  return value.map((item: unknown) => {
    if (!item || typeof item !== 'object')
      throw new BadRequestException('Invalid annotation.');
    const entry = item as Annotation;
    if (
      !isUUID(entry.id) ||
      !['draw', 'arrow', 'rectangle', 'circle', 'text', 'measure'].includes(
        entry.type,
      ) ||
      !Array.isArray(entry.points) ||
      !entry.points.length ||
      entry.points.length > 512 ||
      entry.points.some(
        (p) =>
          !p ||
          !Number.isFinite(p.x) ||
          !Number.isFinite(p.y) ||
          p.x < 0 ||
          p.x > 1 ||
          p.y < 0 ||
          p.y > 1,
      ) ||
      (entry.text !== undefined &&
        (typeof entry.text !== 'string' || entry.text.length > 120))
    )
      throw new BadRequestException('Invalid normalized annotation.');
    return {
      id: entry.id,
      type: entry.type,
      points: entry.points.map((p) => ({ x: p.x, y: p.y })),
      ...(entry.text ? { text: entry.text } : {}),
    };
  });
}
