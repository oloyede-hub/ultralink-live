import { Badge } from '@/components/ui/badge';
import { Sparkles } from 'lucide-react';

export function HeroBadge(): React.JSX.Element {
  return (
    <Badge variant="secondary" className="mb-6 gap-2 px-4 py-1">
      <Sparkles className="size-3.5" />
      Healthcare Intelligence Platform
    </Badge>
  );
}
