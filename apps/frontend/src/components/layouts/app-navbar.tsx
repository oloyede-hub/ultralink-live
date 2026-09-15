'use client';

import * as React from 'react';
import { MoreHorizontal, Search, Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';
import MessageButton from './navbar/message-button';
import NotificationButton from './navbar/notification-button';
import UserMenu from './navbar/user-menu';
import ThemeToggle from './navbar/theme-toggle';
import { InviteMemberButton } from '../common/InviteMemberButton';
import { InviteMemberDialog } from '../onboarding/dialog/InviteMemberDialog';

interface AppNavbarProps {
  readonly isCollapsed: boolean | string;
  readonly onToggleMenu?: () => void;
  readonly isMobileOpen?: boolean;
}

export default function AppNavbar({
  isCollapsed,
  onToggleMenu,
  isMobileOpen,
}: AppNavbarProps): React.JSX.Element {
  const hasCollapsedCondition = Boolean(isCollapsed);
  const [isOpen, setIsOpen] = React.useState<boolean>(false);
  return (
    <header className="flex h-16 w-full items-center justify-between border-b border-border bg-background px-6 select-none">
      <div className="flex items-center w-full gap-2">
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          aria-label="Open navigation"
          aria-expanded={Boolean(isMobileOpen)}
          onClick={onToggleMenu}
        >
          <Menu className="size-5" />
        </Button>
        {hasCollapsedCondition && (
          <div className="relative w-full max-w-xl px-2 transition-all duration-200">
            <Search className="absolute left-5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search"
              className="h-10 w-full rounded-xl border border-border bg-background pl-10 pr-4 text-sm outline-hidden focus:border-primary/50"
            />
          </div>
        )}
      </div>
      <div className="flex items-center gap-2">
        <InviteMemberButton open={isOpen} onOpen={setIsOpen} />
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

      {isOpen && <InviteMemberDialog open={isOpen} onOpenChange={setIsOpen} />}
    </header>
  );
}
