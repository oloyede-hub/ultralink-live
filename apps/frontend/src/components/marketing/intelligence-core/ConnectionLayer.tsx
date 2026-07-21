import { Connection } from './Connection';
import { nodes } from './NodeData';

export function ConnectionLayer() {
  return (
    <>
      <Connection from={nodes[0]} to={nodes[1]} />

      <Connection from={nodes[0]} to={nodes[2]} />

      <Connection from={nodes[1]} to={nodes[4]} />

      <Connection from={nodes[3]} to={nodes[4]} />
    </>
  );
}
