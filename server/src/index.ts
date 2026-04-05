import "dotenv/config";
import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { TelegramService } from "./services/telegram.js";
import { createAuthRoutes } from "./routes/auth.js";
import { createFileRoutes } from "./routes/files.js";
import { createChannelRoutes } from "./routes/channels.js";

const app = new Hono();
const port = parseInt(process.env.PORT || "3001");

// Middleware
app.use("*", logger());
app.use(
  "/api/*",
  cors({
    origin: ["http://localhost:5173", "http://localhost:3000"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization"],
    maxAge: 86400,
  })
);

// Initialize Telegram service
const telegramService = new TelegramService();

// Mount routes
app.route("/api/auth", createAuthRoutes(telegramService));
app.route("/api/files", createFileRoutes(telegramService));
app.route("/api/channels", createChannelRoutes(telegramService));

// Health check
app.get("/api/health", (c) => c.json({ status: "ok", timestamp: Date.now() }));

console.log(`🚀 Telegram Storage Manager server running on http://localhost:${port}`);

serve({
  fetch: app.fetch,
  port,
});
