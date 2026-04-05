export interface TelegramUser {
  id: string;
  firstName: string;
  lastName?: string;
  username?: string;
  phone: string;
}

export interface ChannelInfo {
  id: string;
  title: string;
  username?: string;
  participantsCount?: number;
  isChannel: boolean;
  isGroup: boolean;
  isMegagroup: boolean;
}

export interface FileInfo {
  messageId: number;
  fileName: string;
  fileSize: number;
  mimeType: string;
  date: number;
  caption?: string;
}

export interface SendCodeResponse {
  phoneCodeHash: string;
}

export interface AuthResponse {
  session: string;
  user: TelegramUser;
}

export interface AuthStatusResponse {
  authenticated: boolean;
  user?: TelegramUser;
}
