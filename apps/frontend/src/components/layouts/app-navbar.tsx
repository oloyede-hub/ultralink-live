'use client';

import * as React from 'react';
import { Menu, MoreHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import MessageButton from './navbar/message-button';
import NotificationButton from './navbar/notification-button';
import UserMenu from './navbar/user-menu';
import ThemeToggle from './navbar/theme-toggle';

interface AppNavbarProps {
  readonly isCollapsed: boolean | string;
  readonly onToggleMenu: () => void;
}

export default function AppNavbar({
  onToggleMenu,
  isCollapsed,
}: AppNavbarProps): React.JSX.Element {
  const hasCollapsedCondition = Boolean(isCollapsed);
  return (
    <header className="flex h-16 w-full items-center justify-between border-b border-border bg-background px-6 select-none">
      <div className="flex items-center">
        <div className={hasCollapsedCondition ? 'block' : 'lg:hidden'}>
          <Button
            variant="outline"
            size="sm"
            onClick={onToggleMenu}
            aria-label="Toggle Side Platform Navigation Drawer"
            leftIcon={<Menu className="size-4 text-muted-foreground" />}
          />
        </div>
      </div>
      <div className="flex items-center gap-2">
        <ThemeToggle />
        <MessageButton />
        <NotificationButton />
        <UserMenu />

        <Button
          variant="ghost"
          size="sm"
          aria-label="More platform setting channels"
          className="size-9 rounded-lg"
          leftIcon={<MoreHorizontal className="size-4 text-muted-foreground" />}
        />
      </div>
    </header>
  );
}
