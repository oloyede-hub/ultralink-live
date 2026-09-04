export interface MessageSender {
  id: string;
  firstName: string;
  lastName: string;
  professionalTitle: string | null;
}

export interface WorkspaceMessage {
  id: string;
  workspaceId: string;
  senderId: string;
  recipientId: string | null;
  content: string;
  createdAt: string;
  updatedAt: string;
  sender: MessageSender;
}

export interface CreateMessageDto {
  content: string;
  recipientId?: string;
}
