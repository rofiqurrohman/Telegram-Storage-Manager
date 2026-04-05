import { Hono } from "hono";
import type { TelegramService } from "../services/telegram.js";

export function createChannelRoutes(telegramService: TelegramService) {
  const channels = new Hono();

  // List all channels/groups
  channels.get("/", async (c) => {
    try {
      const channelList = await telegramService.getChannels();
      return c.json({ channels: channelList });
    } catch (error: any) {
      console.error("List channels error:", error);
      return c.json({ error: error.message }, 500);
    }
  });

  return channels;
}
