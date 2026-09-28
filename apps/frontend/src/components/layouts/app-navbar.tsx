'use client';

import * as React from 'react';
import { MoreHorizontal, Search, Menu } from 'lucide-react';
import { useAuthStore } from '@/features/auth/store/auth.store';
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
  const membershipRole = useAuthStore((state) => state.currentMember?.role);
  const platform = useAuthStore((state) => state.user?.role) === 'SUPER_ADMIN';
  const canInvite = !platform && (membershipRole === 'OWNER' || membershipRole === 'MANAGER');
  const hasCollapsedCondition = Boolean(isCollapsed);
  const [isOpen, setIsOpen] = React.useState<boolean>(false);
  return (
    <header className="flex h-16 w-full items-center justify-between border-b border-border bg-background px-4 sm:px-6 select-none">
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <Button
          variant="ghost"
          size="icon"
          className="shrink-0 lg:hidden"
          aria-label="Open navigation"
          aria-expanded={Boolean(isMobileOpen)}
          onClick={onToggleMenu}
        >
          <Menu className="size-5" />
        </Button>
        {hasCollapsedCondition && !platform && (
          <div className="relative hidden w-full max-w-xl px-2 transition-all duration-200 sm:block">
            <Search className="absolute left-5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search"
              className="h-10 w-full rounded-xl border border-border bg-background pl-10 pr-4 text-sm outline-hidden focus:border-primary/50"
            />
          </div>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {canInvite && (
          <InviteMemberButton
            open={isOpen}
            onOpen={setIsOpen}
            aria-label="Invite Member"
            showSparkles={false}
            className="size-9 p-0 sm:h-11 sm:w-auto sm:px-4"
          >
            <span className="hidden sm:inline">Invite Member</span>
          </InviteMemberButton>
        )}
        <ThemeToggle />
        {!platform && <MessageButton />}
        <NotificationButton />
        <UserMenu />
        {!platform && (
          <Button
            variant="ghost"
            size="sm"
            aria-label="More platform setting channels"
            className="hidden size-9 rounded-lg sm:inline-flex"
            leftIcon={<MoreHorizontal className="size-4 text-muted-foreground" />}
          />
        )}
      </div>

      {canInvite && isOpen && <InviteMemberDialog open={isOpen} onOpenChange={setIsOpen} />}
    </header>
  );
}
