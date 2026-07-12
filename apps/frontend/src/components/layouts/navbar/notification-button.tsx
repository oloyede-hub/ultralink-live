'use client';

import { BellRing } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function NotificationButton() {
  return (
    <div className="relative">
      <Button variant="ghost" size="icon" aria-label="Notifications">
        <BellRing className="size-5" />
      </Button>

      <span className="absolute right-2 top-2 size-2 rounded-full bg-destructive" />
    </div>
  );
}
