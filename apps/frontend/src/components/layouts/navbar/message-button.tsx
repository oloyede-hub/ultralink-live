'use client';

import { Mail } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';

export default function MessageButton() {
  const router = useRouter();

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label="Messages"
      onClick={() => router.push('/messages')}
    >
      <Mail className="size-5" />
    </Button>
  );
}
