'use client';

import { PlatformNode } from './PlatformNode';
import { platformNodes } from './platform.data';

const positionClasses = {
  top: 'col-start-2 row-start-1',
  left: 'col-start-1 row-start-2',
  center: 'col-start-2 row-start-2',
  right: 'col-start-3 row-start-2',
  bottom: 'col-start-2 row-start-3',
};

export function PlatformGrid(): React.JSX.Element {
  return (
    <div className="relative hidden min-h-[760px] lg:grid grid-cols-3 grid-rows-3 gap-10">
      {platformNodes.map((node) => (
        <div key={node.id} className={positionClasses[node.position]}>
          <PlatformNode node={node} />
        </div>
      ))}
    </div>
  );
}
