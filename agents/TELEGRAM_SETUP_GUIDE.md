# Telegram Bot Setup & Registration Guide

This guide explains how to set up the Telegram Bot and how users can register their accounts to use it.

---

## 1. Developer Setup (One-Time)

### Step A: BotFather Configuration
1.  Open Telegram and search for `@BotFather`.
2.  Send `/newbot` and follow the steps to get your **Bot Token**.
3.  (Optional) Set a description and profile picture for your bot.

### Step B: Supabase Database Update
We need to store the user's Telegram ID to know who they are in our system.
Run this SQL in the Supabase Editor:
```sql
-- Add telegram_todo_id to public.profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS telegram_todo_id TEXT UNIQUE;
```

### Step C: Deploy Edge Function
1.  Create the folder `supabase/functions/telegram-bot`.
2.  Add the logic (we'll provide the code) to handle incoming messages.
3.  Set the secrets in Supabase:
    ```bash
    supabase secrets set TELEGRAM_TODO_BOT_TOKEN=your_token_here
    supabase secrets set OPENROUTER_API_KEY=your_key_here
    ```

---

## 2. User Registration Flow (How user links Telegram)

To ensure only **Members** can use the bot, we use a "Magic Code" systems.

### Step 1: Get the Magic Code
The user logs into the Naikkelas website. In their **Profile** page, they will see a "Connect Telegram" button.
- Clicking this generates a temporary **6-digit Magic Code** (stored in a hidden table in Supabase).

### Step 2: Open the Bot
The user clicks a link: `https://t.me/NaikkelasBot?start=WEB_APP`
- The bot replies: *"Selamat datang di Naikkelas! Silakan masukkan Kode Koneksi Anda dari website."*

### Step 3: Enter the Code
The user sends the 6-digit code.
- **Logic**: The Edge Function checks if the code exists and belongs to a user with `membership_status = 'member'`.
- **Success**: The bot saves the user's `telegram_todo_id` into their `public.profiles` row and replies: *"Berhasil! Sekarang Anda bisa mencatat tugas langsung dari sini."*

---

## 3. Data Flow & Security

### Membership Check
Every time a message is received:
1.  The bot looks up the `telegram_todo_id` in `public.profiles`.
2.  It checks: Is there a matching user? Is their `membership_status` still `member`?
3.  **If No**: It replies with a polite message: *"Maaf, akses Telegram hanya tersedia untuk member aktif. Silakan cek status langganan Anda di website."*

### User Separation
Because `telegram_todo_id` is linked to a specific `user_id` in our database, the AI will only ever see or modify tasks belonging to that specific user. Your data is 100% private.
