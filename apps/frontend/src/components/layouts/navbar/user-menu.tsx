'use client';
import Link from 'next/link';
import { useAuthStore } from '@/features/auth/store/auth.store';
import * as React from 'react';
import { ChevronDown } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

export default function UserMenu(): React.JSX.Element {
  const user = useAuthStore((state) => state.user);
  const name = [user?.firstName, user?.lastName].filter(Boolean).join(' ');
  return (
    <Link
      href="/profile/setup"
      className="flex h-9 items-center gap-2 rounded-lg border border-border bg-background px-2 hover:bg-secondary transition-colors cursor-pointer"
      aria-label={`Profile for ${name || 'your account'}`}
    >
      <Avatar className="size-6 rounded-full">
        {user?.avatarUrl && <AvatarImage src={user.avatarUrl} alt={name} />}
        <AvatarFallback className="text-[10px] font-bold">
          {[user?.firstName?.[0], user?.lastName?.[0]].filter(Boolean).join('')}
        </AvatarFallback>
      </Avatar>
      <ChevronDown className="size-3.5 text-muted-foreground" />
    </Link>
  );
}
