export interface MailAddress {
  email: string;
  name?: string;
}

export interface SendMailOptions<T = Record<string, unknown>> {
  to: MailAddress | MailAddress[];
  subject: string;
  template: string;
  context: T;
}

export interface VerifyEmailContext {
  firstName: string;
  verificationUrl: string;
}

export interface ResetPasswordContext {
  firstName: string;
  resetUrl: string;
}

export interface WorkspaceInvitationContext {
  inviterName: string;
  workspaceName: string;
  invitationUrl: string;
  invitationCode: string;
}

export interface WelcomeContext {
  firstName: string;
}

export interface VerifyEmailContext {
  firstName: string;
  verificationUrl: string;
  subject: string;
}
