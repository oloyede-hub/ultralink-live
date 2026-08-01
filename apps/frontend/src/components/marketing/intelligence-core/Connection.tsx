'use client';

interface ConnectionProps {
  from?: {
    id: string;
    label: string;
    x: number;
    y: number;
    color: string;
  };
  to?: {
    id: string;
    label: string;
    x: number;
    y: number;
    color: string;
  };
}

export function Connection(_props: ConnectionProps) {
  return null;
}
