# Telegram Storage Manager

Web application sederhana untuk management storage Telegram. Upload dan download file menggunakan channel Telegram sebagai storage.

## Tech Stack

- **Backend**: Hono.js + GramJS (Telegram Client API)
- **Frontend**: Vue 3 + TypeScript + Pinia
- **Styling**: Tailwind + Shadcn Vue

## Setup

### 1. Get Telegram API Credentials

Dapatkan `api_id` dan `api_hash` dari [my.telegram.org](https://my.telegram.org):

1. Login dengan nomor telepon Telegram
2. Pilih **API development tools**
3. Buat application baru
4. Copy `api_id` dan `api_hash`

### 2. Configure Environment

Edit file `server/.env`:

```env
API_ID=your_api_id_here
API_HASH=your_api_hash_here
PORT=3001
```

### 3. Install Dependencies

```bash
npm run install:all
```

### 4. Run Development

```bash
# Run both server & client
npm run dev

# Or run separately
npm run dev:server  # http://localhost:3001
npm run dev:client  # http://localhost:5173
```

### 5. Open Browser

Buka `http://localhost:5173` dan login dengan nomor Telegram.

## Features

- 🔐 **Login Telegram** — Login via phone + OTP code (+ 2FA support)
- 📢 **Channel Selector** — Pilih channel/group sebagai storage
- ⬆️ **Upload Files** — Drag & drop atau browse file untuk upload
- ⬇️ **Download Files** — Download file dari channel Telegram
- 👁️ **Preview Files** - Preview files for Image and Video
- 🌙 **Dark Theme** — Premium dark UI dengan glassmorphism

## Architecture

```
gramjstelebot/
├── server/          # Hono.js API server
│   └── src/
│       ├── index.ts              # Entry point
│       ├── services/telegram.ts  # GramJS wrapper
│       └── routes/               # API routes
│           ├── auth.ts           # Login & verification
│           ├── files.ts          # Upload & download
│           └── channels.ts      # Channel listing
│
├── client/          # Vue 3 frontend
│   └── src/
│       ├── views/                # Pages
│       ├── components/           # UI components
│       ├── stores/               # Pinia stores
│       └── composables/          # Composables
│
└── package.json     # Root scripts
```
