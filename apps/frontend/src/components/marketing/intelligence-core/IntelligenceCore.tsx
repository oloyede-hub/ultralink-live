import { ConnectionLayer } from './ConnectionLayer';
import { Core } from './Core';
import { FloatingNode } from './FloatingNode';
import { GlowLayer } from './GlowLayer';
import { nodes } from './NodeData';
import { OrbitRing } from './OrbitRing';
import { ParticleLayer } from './ParticleLayer';

export function IntelligenceCore() {
  return (
    <div className="relative h-[700px] w-full">
      <GlowLayer />

      <ParticleLayer />

      <OrbitRing />

      <ConnectionLayer />
      <div className="absolute inset-0 flex items-center justify-center">
        <Core />
      </div>

      {nodes.map((node) => (
        <FloatingNode key={node.id} {...node} />
      ))}
    </div>
  );
}
