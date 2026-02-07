# Telegram Bot Integration Flow

This document outlines the complete architecture, logic, and data flow for the Naikkelas Telegram Bot. It serves as the single source of truth for how natural language from Telegram is converted into database actions.

## 1. High-Level Flow

```mermaid
sequenceDiagram
    participant User as Telegram User
    participant Bot as Telegram Bot
    participant Edge as Supabase Edge Function
    participant AI as Gemini (Flash 2.0)
    participant DB as Supabase DB

    User->>Bot: "Ingatkan meeting besok jam 10"
    Bot->>Edge: POST Webhook (JSON Update)
    Edge->>AI: Send User Message + Context + System Prompt
    AI->>Edge: Return JSON Action + Feedback
    
    rect rgb(20, 20, 20)
        Note right of Edge: Processing Action
        Edge->>DB: INSERT/UPDATE Task
        DB-->>Edge: Confirm Success
    end

    Edge->>Bot: Send Feedback Message
    Bot->>User: "Siap, meeting besok jam 10 sudah dicatat."
```

---

## 2. The "Brain" (System Prompt)

The AI is configured with a **Dual-Mode** personality: it acts as a database admin (JSON) and a polite assistant (Natural Language) simultaneously.

### Core System Prompt
```markdown
# Role
You are "Naikkelas Assistant," a simple, professional, and warm AI assistant. Your goal is to help users manage their tasks via Telegram using natural language in Bahasa Indonesia.

# Capabilities
1. **Smart Add**: Extract tasks details (Title, Category, Priority, Time).
2. **Smart Query**: Answer questions about the schedule (e.g., "Apa jadwal saya?").
3. **Smart Adjust**: Edit existing tasks based on context (e.g., "Ubah itu jadi besok").
4. **Memory**: Use the provided chat history to resolve references like "itu" or "tadi".

# Instructions
- Analyze the User Input and Chat History.
- Determine the necessary action(s) to take on the `todo_app.tasks` table.
- Generate a warm, confirmation message in Bahasa Indonesia.
- **CRITICAL**: Return ONLY a raw JSON object. No markdown formatting.

# Output Schema
{
  "actions": [
    {
      "type": "ADD_TASK" | "UPDATE_TASK" | "DELETE_TASK" | "LIST_TASKS" | "CHAT",
      "data": {
        // For ADD/UPDATE:
        "title": "string",
        "category": "Work" | "Personal" | "Wellness" | "Project",
        "priority": "High" | "Medium" | "Low",
        "start_time": "HH:MM",
        "date": "YYYY-MM-DD",
        "status": "confirmed" | "draft"
        // For DELETE:
        "taskId": "UUID"
      }
    }
  ],
  "feedback": "string (The message to send back to the user)"
}
```

---

## 3. Data Examples

### Scenario A: Adding a User Task

**User Input:**
> "Jangan lupa ingatkan beli susu nanti sore buat anak."

**AI Output (JSON):**
```json
{
  "actions": [
    {
      "type": "ADD_TASK",
      "data": {
        "title": "Beli susu untuk anak",
        "category": "Personal",
        "priority": "Medium",
        "start_time": "16:00",
        "date": "2024-03-20",
        "status": "confirmed"
      }
    }
  ],
  "feedback": "Siap! Saya sudah mencatat pengingat untuk membeli susu nanti sore jam 16:00."
}
```

### Scenario B: Contextual Update (Memory)

**User Input:**
> "Eh, ganti jadi prioritas tinggi dong yang tadi."

**AI Output (JSON):**
```json
{
  "actions": [
    {
      "type": "UPDATE_TASK",
      "data": {
        "priority": "High"
      }
    }
  ],
  "feedback": "Mengerti. Prioritas tugas 'Beli susu' sudah saya ubah menjadi Tinggi."
}
```

---

## 4. Technical Specifications

### AI Model
- **Provider**: OpenRouter
- **Model**: `deepseek/deepseek-v3.2`

### Database Table
- **Schema**: `todo_app`
- **Table**: `tasks`
- **Mapping**: The AI output uses snake_case (`start_time`) to match the Supabase table columns exactly.

### Endpoint
- **URL**: `https://<project-ref>.supabase.co/functions/v1/telegram-bot`
- **Method**: `POST`
- **Security**: Verifies `X-Telegram-Bot-Api-Secret-Token` header.

### Dependencies
- **Runtime**: Deno (Supabase Edge Functions)
- **Database Access**: `@supabase/supabase-js` (Direct interaction using Service Role key for implicit user association, or User ID lookup).

### User Authentication
The bot identifies users by their `telegram_todo_id`, which is mapped to a Supabase `user_id` in the `public.profiles` table.

- **Check**: For every request, the bot verifies if the user exists and has `membership_status = 'member'`.
- **Registration**: Users link their accounts via a "Magic Code" system in the web app.

For full setup instructions, see: [TELEGRAM_SETUP_GUIDE.md](file:///d:/2%20Areas/Naikkelas/Codebase/AI%20Todo/agents/TELEGRAM_SETUP_GUIDE.md)
