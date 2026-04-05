import { Hono } from 'hono';
import type { TelegramService } from '../services/telegram.js';

export function createFileRoutes(telegramService: TelegramService) {
  const files = new Hono();

  // List files in a channel
  files.get('/:channelId', async (c) => {
    try {
      const channelId = c.req.param('channelId');
      const limit = parseInt(c.req.query('limit') || '50');
      const fileList = await telegramService.getFiles(channelId, limit);
      return c.json({ files: fileList });
    } catch (error: any) {
      console.error('List files error:', error);
      return c.json({ error: error.message }, 500);
    }
  });

  // Upload file to channel
  files.post('/:channelId/upload', async (c) => {
    try {
      const channelId = c.req.param('channelId');
      const formData = await c.req.formData();
      const file = formData.get('file') as File | null;

      if (!file) {
        return c.json({ error: 'No file provided' }, 400);
      }

      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      const result = await telegramService.uploadFile(channelId, buffer, file.name, file.type);

      return c.json({ file: result });
    } catch (error: any) {
      console.error('Upload error:', error);
      return c.json({ error: error.message }, 500);
    }
  });

  // Download file from channel
  files.get('/:channelId/:messageId/download', async (c) => {
    try {
      const channelId = c.req.param('channelId');
      const messageId = parseInt(c.req.param('messageId'));

      const { buffer, fileName, mimeType } = await telegramService.downloadFile(channelId, messageId);

      c.header('Content-Type', mimeType);
      c.header('Content-Disposition', `attachment; filename="${encodeURIComponent(fileName)}"`);
      c.header('Content-Length', buffer.length.toString());

      return c.body(new Uint8Array(buffer));
    } catch (error: any) {
      console.error('Download error:', error);
      return c.json({ error: error.message }, 500);
    }
  });

  // Preview file for images and videos
  files.get('/:channelId/:messageId/preview', async (c) => {
    try {
      const channelId = c.req.param('channelId');
      const messageId = parseInt(c.req.param('messageId'));

      const { buffer, fileName, mimeType } = await telegramService.downloadFile(channelId, messageId);

      if (!mimeType.startsWith('image/') && !mimeType.startsWith('video/')) {
        return c.json({ error: 'Preview not available for this file type' }, 400);
      }

      c.header('Content-Type', mimeType);
      c.header('Content-Disposition', `inline; filename="${encodeURIComponent(fileName)}"`);

      return c.body(new Uint8Array(buffer));
    } catch (error: any) {
      console.error('Preview error:', error);
      return c.json({ error: error.message }, 500);
    }
  });

  return files;
}
