'use client';

import { Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function MessageButton() {
  return (
    <Button variant="ghost" size="icon" aria-label="Messages">
      <Mail className="size-5" />
    </Button>
  );
}
