import { Hono } from "hono";
import type { TelegramService } from "../services/telegram.js";

export function createAuthRoutes(telegramService: TelegramService) {
  const auth = new Hono();

  // Check authentication status (also returns setupRequired if creds not set)
  auth.get("/status", async (c) => {
    try {
      const result = await telegramService.checkAuth();
      return c.json(result);
    } catch (error: any) {
      return c.json({ authenticated: false, setupRequired: !telegramService.isInitialized() }, 200);
    }
  });

  // Setup API credentials (step 0 - before phone login)
  auth.post("/setup", async (c) => {
    try {
      const { apiId, apiHash } = await c.req.json<{ apiId: number; apiHash: string }>();
      if (!apiId || !apiHash) {
        return c.json({ error: "apiId and apiHash are required" }, 400);
      }
      await telegramService.setup(Number(apiId), apiHash.trim());
      return c.json({ success: true });
    } catch (error: any) {
      console.error("Setup error:", error);
      return c.json({ error: error.message }, 400);
    }
  });

  // Send verification code
  auth.post("/send-code", async (c) => {
    try {
      if (!telegramService.isInitialized()) {
        return c.json({ error: "API credentials not configured" }, 400);
      }
      const { phone } = await c.req.json<{ phone: string }>();
      if (!phone) {
        return c.json({ error: "Phone number is required" }, 400);
      }
      const phoneCodeHash = await telegramService.sendCode(phone);
      return c.json({ phoneCodeHash });
    } catch (error: any) {
      console.error("Send code error:", error);
      return c.json({ error: error.errorMessage || error.message }, 400);
    }
  });

  // Verify code
  auth.post("/verify-code", async (c) => {
    try {
      const { phone, code, phoneCodeHash } = await c.req.json<{
        phone: string;
        code: string;
        phoneCodeHash: string;
      }>();

      if (!phone || !code || !phoneCodeHash) {
        return c.json({ error: "Phone, code, and phoneCodeHash are required" }, 400);
      }

      const result = await telegramService.signIn(phone, code, phoneCodeHash);
      
      if (result.requires2FA) {
        return c.json({ requires2FA: true }, 200);
      }

      return c.json({ session: result.session, user: result.user });
    } catch (error: any) {
      console.error("Verify code error:", error);
      return c.json({ error: error.errorMessage || error.message }, 400);
    }
  });

  // Verify 2FA password
  auth.post("/verify-password", async (c) => {
    try {
      const { password } = await c.req.json<{ password: string }>();
      if (!password) {
        return c.json({ error: "Password is required" }, 400);
      }

      const result = await telegramService.signIn2FA(password);
      return c.json({ session: result.session, user: result.user });
    } catch (error: any) {
      console.error("Verify password error:", error);
      return c.json({ error: error.errorMessage || error.message }, 400);
    }
  });

  // Logout
  auth.post("/logout", async (c) => {
    try {
      await telegramService.logout();
      return c.json({ success: true });
    } catch (error: any) {
      return c.json({ error: error.message }, 500);
    }
  });

  return auth;
}
