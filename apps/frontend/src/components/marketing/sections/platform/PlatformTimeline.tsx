'use client';

import { platformNodes } from './platform.data';
import { PlatformNode } from './PlatformNode';

export function PlatformTimeline(): React.JSX.Element {
  return (
    <div className="space-y-8 lg:hidden">
      {platformNodes.map((node, index) => (
        <div key={node.id} className="relative">
          {index !== platformNodes.length - 1 && (
            <div className="absolute left-7 top-16 h-14 w-px bg-border" />
          )}

          <PlatformNode node={node} />
        </div>
      ))}
    </div>
  );
}
