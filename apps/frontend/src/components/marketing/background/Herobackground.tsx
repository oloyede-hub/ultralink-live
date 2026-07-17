import { DotPattern } from './DotPattern';
import { Glow } from './Glow';
import { GridPattern } from './GridPattern';

export function HeroBackground(): React.JSX.Element {
  return (
    <>
      <Glow />

      <GridPattern />

      <DotPattern />
    </>
  );
}
