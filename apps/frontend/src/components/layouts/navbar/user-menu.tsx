import * as React from 'react';
import { ChevronDown } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

export default function UserMenu(): React.JSX.Element {
  return (
    <button
      type="button"
      className="flex h-9 items-center gap-2 rounded-lg border border-border bg-background px-2 hover:bg-secondary transition-colors cursor-pointer"
      aria-label="User contextual profile settings menu"
    >
      <Avatar className="size-6 rounded-full">
        <AvatarImage src="/avatars/alexandro.png" alt="Alexandro profile avatar" />
        <AvatarFallback className="text-[10px] font-bold">AR</AvatarFallback>
      </Avatar>
      <ChevronDown className="size-3.5 text-muted-foreground" />
    </button>
  );
}
