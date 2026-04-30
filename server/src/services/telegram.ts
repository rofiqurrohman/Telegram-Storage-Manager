import { TelegramClient, Api } from 'telegram';
import { StringSession } from 'telegram/sessions/index.js';
import { CustomFile } from 'telegram/client/uploads.js';
import type { TelegramUser, ChannelInfo, FileInfo } from '../types.js';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SESSION_FILE = path.join(__dirname, '../../session.json');

interface SessionData {
  session?: string;
  apiId?: number;
  apiHash?: string;
}

export class TelegramService {
  private client: TelegramClient | null = null;
  private apiId: number = 0;
  private apiHash: string = '';
  private session: StringSession;
  private phoneCodeHash: string = '';
  private initialized: boolean = false;

  constructor() {
    // Load persisted session data (api creds + session string)
    const saved = this.loadSessionData();

    // Prefer saved credentials, fallback to env vars
    this.apiId = saved.apiId || parseInt(process.env.API_ID || '0');
    this.apiHash = saved.apiHash || process.env.API_HASH || '';

    this.session = new StringSession(saved.session || '');

    if (this.apiId && this.apiHash) {
      this.initialized = true;
    }
  }

  /** Setup API credentials (called from /api/auth/setup) */
  async setup(apiId: number, apiHash: string): Promise<void> {
    this.apiId = apiId;
    this.apiHash = apiHash;
    this.initialized = true;

    // Reset client so it's re-created with new credentials
    if (this.client) {
      try { await this.client.disconnect(); } catch { /* ignore */ }
      this.client = null;
    }
    this.session = new StringSession('');

    // Persist credentials immediately (without session string yet)
    this.saveSessionData({ apiId, apiHash, session: '' });
  }

  isInitialized(): boolean {
    return this.initialized && !!this.apiId && !!this.apiHash;
  }

  private loadSessionData(): SessionData {
    try {
      if (fs.existsSync(SESSION_FILE)) {
        return JSON.parse(fs.readFileSync(SESSION_FILE, 'utf-8')) as SessionData;
      }
    } catch (e) {
      console.error('Failed to load session:', e);
    }
    return {};
  }

  private saveSessionData(data: SessionData): void {
    try {
      const existing = this.loadSessionData();
      const merged: SessionData = { ...existing, ...data };
      fs.writeFileSync(SESSION_FILE, JSON.stringify(merged, null, 2));
    } catch (e) {
      console.error('Failed to save session:', e);
    }
  }

  private async getClient(): Promise<TelegramClient> {
    if (!this.isInitialized()) {
      throw new Error('API credentials not configured. Please set up API ID and API Hash first.');
    }
    if (!this.client) {
      this.client = new TelegramClient(this.session, this.apiId, this.apiHash, {
        connectionRetries: 5,
      });
    }
    if (!this.client.connected) {
      await this.client.connect();
    }
    return this.client;
  }

  async sendCode(phone: string): Promise<string> {
    const client = await this.getClient();
    const result = await client.invoke(
      new Api.auth.SendCode({
        phoneNumber: phone,
        apiId: this.apiId,
        apiHash: this.apiHash,
        settings: new Api.CodeSettings({}),
      }),
    );
    this.phoneCodeHash = result.phoneCodeHash;
    return result.phoneCodeHash;
  }

  async signIn(
    phone: string,
    code: string,
    phoneCodeHash: string,
  ): Promise<{ user: TelegramUser; session: string; requires2FA?: boolean }> {
    const client = await this.getClient();

    try {
      const result = await client.invoke(
        new Api.auth.SignIn({
          phoneNumber: phone,
          phoneCodeHash: phoneCodeHash,
          phoneCode: code,
        }),
      );

      const user = (result as Api.auth.Authorization).user as Api.User;
      const sessionString = client.session.save() as unknown as string;
      this.saveSessionData({ session: sessionString, apiId: this.apiId, apiHash: this.apiHash });

      return {
        user: this.mapUser(user),
        session: sessionString,
      };
    } catch (error: any) {
      if (error.errorMessage === 'SESSION_PASSWORD_NEEDED') {
        return {
          user: {} as TelegramUser,
          session: '',
          requires2FA: true,
        };
      }
      throw error;
    }
  }

  async signIn2FA(password: string): Promise<{ user: TelegramUser; session: string }> {
    const client = await this.getClient();

    const passwordInfo = await client.invoke(new Api.account.GetPassword());
    const result = await client.invoke(
      new Api.auth.CheckPassword({
        password: await client.computePasswordSRP(passwordInfo, password),
      }),
    );

    const user = (result as Api.auth.Authorization).user as Api.User;
    const sessionString = client.session.save() as unknown as string;
    this.saveSessionData({ session: sessionString, apiId: this.apiId, apiHash: this.apiHash });

    return {
      user: this.mapUser(user),
      session: sessionString,
    };
  }

  async checkAuth(): Promise<{ authenticated: boolean; user?: TelegramUser; setupRequired?: boolean }> {
    if (!this.isInitialized()) {
      return { authenticated: false, setupRequired: true };
    }
    try {
      const client = await this.getClient();
      const me = (await client.getMe()) as Api.User;
      if (me) {
        return { authenticated: true, user: this.mapUser(me) };
      }
    } catch (e) {
      // not authenticated
    }
    return { authenticated: false };
  }

  async logout(): Promise<void> {
    try {
      const client = await this.getClient();
      await client.invoke(new Api.auth.LogOut());
    } catch (e) {
      // ignore
    }

    // Preserve apiId and apiHash, only clear session
    const data = this.loadSessionData();
    this.session = new StringSession('');
    this.client = null;

    try {
      fs.writeFileSync(
        SESSION_FILE,
        JSON.stringify({ apiId: data.apiId, apiHash: data.apiHash, session: '' }, null, 2),
      );
    } catch (e) {
      // ignore
    }
  }

  async getChannels(): Promise<ChannelInfo[]> {
    const client = await this.getClient();
    const dialogs = await client.getDialogs({ limit: 1000 });
    const channels: ChannelInfo[] = [];

    for (const dialog of dialogs) {
      const entity = dialog.entity;
      if (entity instanceof Api.Channel) {
        channels.push({
          id: entity.id.toString(),
          title: entity.title,
          username: entity.username || undefined,
          participantsCount: entity.participantsCount || undefined,
          isChannel: !entity.megagroup,
          isGroup: false,
          isMegagroup: entity.megagroup || false,
        });
      } else if (entity instanceof Api.Chat) {
        channels.push({
          id: entity.id.toString(),
          title: entity.title,
          participantsCount: entity.participantsCount || undefined,
          isChannel: false,
          isGroup: true,
          isMegagroup: false,
        });
      }
    }

    return channels;
  }

  async getFiles(channelId: string, limit = 50): Promise<FileInfo[]> {
    const client = await this.getClient();
    const entity = await client.getEntity(channelId);
    const messages = await client.getMessages(entity, {
      limit,
      filter: new Api.InputMessagesFilterDocument(),
    });

    const files: FileInfo[] = [];
    for (const msg of messages) {
      if (msg.media) {
        let fileName = 'unknown';
        let fileSize = 0;
        let mimeType = 'application/octet-stream';

        if (msg.media instanceof Api.MessageMediaDocument && msg.media.document instanceof Api.Document) {
          const doc = msg.media.document;
          fileSize = Number(doc.size);
          mimeType = doc.mimeType;

          for (const attr of doc.attributes) {
            if (attr instanceof Api.DocumentAttributeFilename) {
              fileName = attr.fileName;
            }
          }
        }

        files.push({
          messageId: msg.id,
          fileName,
          fileSize,
          mimeType,
          date: msg.date,
          caption: msg.message || undefined,
        });
      }
    }

    return files;
  }

  async uploadFile(channelId: string, buffer: Buffer, fileName: string, mimeType: string): Promise<FileInfo> {
    const client = await this.getClient();
    const entity = await client.getEntity(channelId);

    // Write buffer to a temp file so GramJS can read it via filePath.
    // Passing large buffers (>20MB) directly to CustomFile is unreliable
    // because GramJS internally requires either a valid filePath or a small buffer.
    const tmpDir = os.tmpdir();
    const tmpPath = path.join(tmpDir, `gramjs_upload_${Date.now()}_${fileName}`);

    try {
      fs.writeFileSync(tmpPath, buffer);

      // Use filePath instead of buffer to avoid the CustomFile buffer issue
      const file = new CustomFile(fileName, buffer.length, tmpPath);

      // sendFile is the high-level API that handles upload + send in one step
      const result = await client.sendFile(entity, {
        file,
        forceDocument: true,
        caption: `📁 ${fileName}`,
      });

      const msg = result as Api.Message;

      return {
        messageId: msg.id,
        fileName,
        fileSize: buffer.length,
        mimeType: mimeType || 'application/octet-stream',
        date: msg.date || Math.floor(Date.now() / 1000),
        caption: `📁 ${fileName}`,
      };
    } finally {
      // Always clean up the temp file
      try {
        if (fs.existsSync(tmpPath)) {
          fs.unlinkSync(tmpPath);
        }
      } catch (cleanupErr) {
        console.warn('Failed to delete temp upload file:', cleanupErr);
      }
    }
  }

  async downloadFile(
    channelId: string,
    messageId: number,
  ): Promise<{ buffer: Buffer; fileName: string; mimeType: string }> {
    const client = await this.getClient();
    const entity = await client.getEntity(channelId);
    const messages = await client.getMessages(entity, {
      ids: [messageId],
    });

    if (!messages.length || !messages[0].media) {
      throw new Error('Message not found or has no media');
    }

    const msg = messages[0];
    let fileName = 'download';
    let mimeType = 'application/octet-stream';

    if (msg.media instanceof Api.MessageMediaDocument && msg.media.document instanceof Api.Document) {
      const doc = msg.media.document;
      mimeType = doc.mimeType;
      for (const attr of doc.attributes) {
        if (attr instanceof Api.DocumentAttributeFilename) {
          fileName = attr.fileName;
        }
      }
    }

    const buffer = (await client.downloadMedia(msg, {})) as Buffer;

    return { buffer, fileName, mimeType };
  }

  private mapUser(user: Api.User): TelegramUser {
    return {
      id: user.id.toString(),
      firstName: user.firstName || '',
      lastName: user.lastName || undefined,
      username: user.username || undefined,
      phone: user.phone || '',
    };
  }
}
