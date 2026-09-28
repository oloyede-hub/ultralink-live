'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Clock3, Link2, Mail, ShieldCheck } from 'lucide-react';

import { AuthFooter, AuthHeader } from '@/components/auth';
import { Button } from '@/components/ui/button';
import { APP_SHORT_NAME } from '@/constants/app';
import { useCurrentUser } from '@/features/auth/hook/use-current-user';
import { useAuthStore } from '@/features/auth/store/auth.store';
import { useJoinWorkspace } from '@/features/workspace/hooks/useJoinWorkspace';
import { useWorkspaceInvitation } from '@/features/workspace/hooks/useWorkspaceInvitation';
import Image from 'next/image';

function messageFromError(error: unknown): string {
  if (error instanceof Error && 'response' in error) {
    const message = (error as { response?: { data?: { message?: string | string[] } } }).response
      ?.data?.message;
    return Array.isArray(message)
      ? message.join(', ')
      : (message ?? 'Unable to accept invitation.');
  }
  return error instanceof Error ? error.message : 'Unable to accept invitation.';
}

function invitationStatusFromError(error: unknown) {
  if (error instanceof Error && 'response' in error) {
    const status = (error as { response?: { data?: { status?: string } } }).response?.data?.status;
    if (status === 'ACCEPTED' || status === 'EXPIRED' || status === 'REVOKED') {
      return status;
    }
  }
  return null;
}

interface InvitationFrameProps {
  readonly title: string;
  readonly description: string;
  readonly children: React.ReactNode;
}

function InvitationFrame({
  title,
  description,
  children,
}: InvitationFrameProps): React.JSX.Element {
  return (
    <div className="flex min-h-screen flex-col bg-muted/40">
      <header className="border-b border-border bg-background">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-3" aria-label={`${APP_SHORT_NAME} home`}>
            <Image src="/core/screen.png" alt="UltraLink" width={50} height={50} />
            <span className="text-sm font-semibold">{APP_SHORT_NAME}</span>
          </Link>

          <span className="rounded-md border border-border px-2.5 py-1 text-xs text-muted-foreground">
            Workspace invitation
          </span>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6 sm:py-16">
        <section className="w-full max-w-lg rounded-lg border border-border bg-card p-6 shadow-sm sm:p-9">
          <div className="space-y-8">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-lg  text-primary">
              <Image src="/core/screen.png" alt="UltraLink" width={60} height={60} />
            </div>
            <AuthHeader title={title} description={description} />
            {children}
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-background">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:px-6">
          <span>{APP_SHORT_NAME}</span>
          <span>Invitation access is limited to the invited email address.</span>
        </div>
      </footer>
    </div>
  );
}

export default function InvitationPage() {
  const { token } = useParams<{ token: string }>();
  const accessToken = useAuthStore((state) => state.accessToken);
  const invitationQuery = useWorkspaceInvitation(token);
  const userQuery = useCurrentUser(Boolean(accessToken));
  const acceptInvitation = useJoinWorkspace();
  const invitation = invitationQuery.data;
  const loginHref = `/login?invite=${encodeURIComponent(token)}`;
  const registerHref = `/register?invite=${encodeURIComponent(token)}`;
  const userEmail = userQuery.data?.email?.trim().toLowerCase();
  const invitationEmail = invitation?.email.trim().toLowerCase();

  if (invitationQuery.isPending || (accessToken && userQuery.isPending)) {
    return (
      <InvitationFrame title="Loading invitation" description="Checking your invitation details.">
        <p className="text-center text-sm text-muted-foreground" aria-live="polite">
          Loading invitation...
        </p>
      </InvitationFrame>
    );
  }

  if (invitationQuery.isError || !invitation) {
    const status = invitationStatusFromError(invitationQuery.error);
    if (status) {
      const statusText = {
        ACCEPTED: 'This invitation has already been accepted.',
        EXPIRED: 'This invitation has expired.',
        REVOKED: 'This invitation has been revoked.',
      }[status];
      return (
        <InvitationFrame title={`Invitation ${status.toLowerCase()}`} description={statusText}>
          <p className="text-center text-sm text-muted-foreground" role="status">
            This invitation can no longer be used.
          </p>
        </InvitationFrame>
      );
    }
    return (
      <InvitationFrame
        title="Invitation unavailable"
        description="This invitation is invalid or no longer available."
      >
        <p className="text-center text-sm text-destructive" role="alert">
          Check the invitation link or ask the workspace owner to send a new one.
        </p>
      </InvitationFrame>
    );
  }

  if (invitation.status !== 'PENDING') {
    const statusText = {
      ACCEPTED: 'This invitation has already been accepted.',
      EXPIRED: 'This invitation has expired.',
      REVOKED: 'This invitation has been revoked.',
      PENDING: '',
    }[invitation.status];

    return (
      <InvitationFrame
        title={`Invitation ${invitation.status.toLowerCase()}`}
        description={statusText}
      >
        <p className="text-center text-sm text-muted-foreground" role="status">
          This invitation can no longer be used.
        </p>
      </InvitationFrame>
    );
  }

  const details = (
    <div className="space-y-3">
      <div className="flex min-w-0 items-center gap-3 rounded-lg border border-border bg-background px-4 py-3">
        <Mail className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="text-xs text-muted-foreground">Invited email</p>
          <p className="break-all text-sm font-medium text-foreground">{invitation.email}</p>
        </div>
      </div>
      <div className="flex items-center gap-3 rounded-lg border border-border bg-muted/40 px-4 py-3">
        <ShieldCheck className="size-5 shrink-0 text-primary" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium">Workspace access</p>
          <p className="break-words text-sm text-muted-foreground">{invitation.workspaceName}</p>
        </div>
        <span className="shrink-0 rounded-md border border-border bg-background px-2.5 py-1 text-xs font-medium capitalize">
          {invitation.role.toLowerCase()}
        </span>
      </div>
      <p className="flex items-center gap-2 text-xs text-muted-foreground">
        <Clock3 className="size-3.5" aria-hidden="true" />
        Expires{' '}
        {new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(
          new Date(invitation.expiresAt),
        )}
      </p>
    </div>
  );

  if (!accessToken) {
    return (
      <InvitationFrame
        title="You're invited"
        description={`You've been invited to join ${invitation.workspaceName} as ${invitation.role.toLowerCase()}.`}
      >
        {details}
        <div className="space-y-5">
          <Button asChild size="lg" className="w-full">
            <Link href={invitation.hasAccount ? loginHref : registerHref}>
              {invitation.hasAccount
                ? 'Sign in to accept'
                : `Create your ${APP_SHORT_NAME} account`}
            </Link>
          </Button>
          {!invitation.hasAccount && (
            <AuthFooter text="Already have an account?" linkText="Log in" href={loginHref} />
          )}
        </div>
      </InvitationFrame>
    );
  }

  if (userQuery.isError || !userQuery.data) {
    return (
      <InvitationFrame
        title="Sign in to continue"
        description="Your session could not be verified. Sign in with the invited account to continue."
      >
        {details}
        <Button asChild size="lg" className="w-full">
          <Link href={loginHref}>Sign in</Link>
        </Button>
      </InvitationFrame>
    );
  }

  if (userEmail !== invitationEmail) {
    return (
      <InvitationFrame
        title="Different account"
        description={`This invitation is for ${invitation.email}. Sign in with that account to accept it.`}
      >
        {details}
        <Button asChild size="lg" className="w-full">
          <Link href={loginHref}>Switch account</Link>
        </Button>
      </InvitationFrame>
    );
  }

  return (
    <InvitationFrame
      title={`Join ${invitation.workspaceName}`}
      description={`You're invited to join as ${invitation.role.toLowerCase()}.`}
    >
      {details}
      <Button
        type="button"
        size="lg"
        className="w-full"
        loading={acceptInvitation.isPending}
        onClick={() => acceptInvitation.mutate({ token })}
      >
        Accept invitation
      </Button>
      {acceptInvitation.isError && (
        <p role="alert" className="text-center text-sm text-destructive">
          {messageFromError(acceptInvitation.error)}
        </p>
      )}
    </InvitationFrame>
  );
}
