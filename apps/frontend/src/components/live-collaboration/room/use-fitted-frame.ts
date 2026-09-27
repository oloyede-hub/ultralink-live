import { useCallback, useState } from 'react';

// Fit the image and annotation plane together so letterboxing preserves pointer coordinates.
export function useFittedFrame(width: number, height: number) {
  const [bounds, setBounds] = useState({ width: 0, height: 0 });
  const measure = useCallback((element: HTMLDivElement | null) => {
    if (!element) return;
    const observer = new ResizeObserver(([entry]) =>
      setBounds({ width: entry.contentRect.width, height: entry.contentRect.height }),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const scale = Math.min(bounds.width / width, bounds.height / height);
  return {
    measure,
    style: {
      width: scale > 0 ? width * scale : '100%',
      height: scale > 0 ? height * scale : undefined,
      aspectRatio: width + '/' + height,
    },
  };
}
