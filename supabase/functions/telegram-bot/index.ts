import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";

// --- Types ---
interface TelegramUpdate {
    message?: {
        chat: { id: number };
        text?: string;
        from?: { first_name?: string };
    };
}

interface AIResponse {
    actions: Array<{
        type: "ADD_TASK" | "UPDATE_TASK" | "DELETE_TASK" | "LIST_TASKS" | "CHAT";
        data?: any;
    }>;
    feedback: string;
}

// --- Configuration ---
const TELEGRAM_BOT_TOKEN = Deno.env.get("TELEGRAM_TODO_BOT_TOKEN");
const OPENROUTER_API_KEY = Deno.env.get("OPENROUTER_API_KEY");
const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

// --- Helpers ---
const sendTelegramMessage = async (chatId: number, text: string) => {
    await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            chat_id: chatId,
            text,
            parse_mode: "HTML"
        }),
    });
};

const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!);

// --- Main Handler ---
serve(async (req) => {
    try {
        // 1. Validate Secret Token (Security)
        const receivedSecret = req.headers.get("x-telegram-bot-api-secret-token");
        const expectedSecret = Deno.env.get("TELEGRAM_BOT_SECRET");

        if (receivedSecret !== expectedSecret) {
            console.error("Unauthorized request. Secret mismatch.");
            return new Response("Unauthorized", { status: 403 });
        }

        const update: TelegramUpdate = await req.json();
        const message = update.message;

        console.log("Incoming Telegram Update:", JSON.stringify(update));

        if (!message || !message.text) {
            console.log("No message or text found in update.");
            return new Response("OK");
        }

        const chatId = message.chat.id;
        const text = message.text.trim();
        const telegramIdStr = chatId.toString();
        console.log(`Processing message from ${chatId}: "${text}"`);

        // 2. Handle "Magic Code" Linking (if text is 6 digits)
        if (/^\d{6}$/.test(text)) {
            console.log("Magic Code detected. Validating...");
            // Find valid code
            const { data: codeData, error: codeError } = await supabase
                .from("telegram_connection_codes")
                .select("user_id")
                .eq("code", text)
                .gt("expires_at", new Date().toISOString())
                .single();

            if (codeError || !codeData) {
                console.warn("Invalid or expired code:", codeError?.message || "Not found");
                await sendTelegramMessage(chatId, "❌ Kode tidak valid atau sudah kadaluarsa. Silakan generate ulang di website.");
                return new Response("OK");
            }

            console.log("Valid code found for user:", codeData.user_id);

            // Link User
            const { error: updateError } = await supabase
                .from("profiles")
                .update({ telegram_todo_id: telegramIdStr })
                .eq("id", codeData.user_id);

            if (updateError) {
                console.error("Failed to update profile with telegram_todo_id:", updateError);
                await sendTelegramMessage(chatId, "❌ Gagal menghubungkan akun. Hubungi support.");
                return new Response("OK");
            }

            // Cleanup used code
            await supabase.from("telegram_connection_codes").delete().eq("code", text);

            console.log("User linked successfully!");
            await sendTelegramMessage(
                chatId,
                `✅ Berhasil! Akun Telegram Anda telah terhubung dengan Naikkelas AI Todo.\n\nSilakan katakan sesuatu, misal:\n"Ingatkan meeting besok jam 10"`
            );
            return new Response("OK");
        }

        // 3. Authenticate User (Standard Message)
        const { data: profile, error: profileError } = await supabase
            .from("profiles")
            .select("id, full_name, membership_status")
            .eq("telegram_todo_id", telegramIdStr)
            .single();

        if (profileError || !profile) {
            await sendTelegramMessage(
                chatId,
                "🔒 Akun belum terhubung.\n\nSilakan login ke website Naikkelas, buka Profile, dan masukkan Kode Koneksi Anda di sini."
            );
            return new Response("OK");
        }

        if (profile.membership_status !== "member") {
            await sendTelegramMessage(chatId, "⚠️ Maaf, fitur Telegram Bot hanya untuk Member Aktif.");
            return new Response("OK");
        }

        const userId = profile.id;

        // 4. Fetch History (Last 5 messages)
        // For simplicity in this v1, we won't fetch full DB chat history yet, but we will in v2.
        // We'll proceed with stateless request + recent context if needed.

        // 5. Call AI (DeepSeek v3.2 via OpenRouter)
        const now = new Date();
        const dateStr = now.toISOString().split('T')[0]; // YYYY-MM-DD
        const dayStr = now.toLocaleDateString('id-ID', { weekday: 'long' });

        const systemPrompt = `
      # Role
      You are "Naikkelas Assistant," a smart, friendly, and cool AI assistant. You speak in a casual but polite Indonesian (Gaya bahasa santai, akrab, tapi tetap sopan).

      # Context
      - Current Date: ${dateStr} (${dayStr})
      - User: ${profile.full_name || 'Teman'}

      # Instructions
      1. **Tone**: Casual & Friendly (e.g., "Halo!", "Oke siap!", "Noted!"). Avoid stiff formal language.
      2. **Hierarchy & Formatting**: 
         - Use <b>HTML tags</b> for bold text (e.g., <b>Kamis, 5 Februari</b>). Do NOT use markdown (**).
         - Use emojis to make reading easy (📅, 🕒, ✅).
      3. **Smart Scheduling**:
         - If asked "Jadwal besok", use LIST_TASKS with tomorrow's date.
         - If asked "Minggu ini", use LIST_TASKS from today to Sunday.
         - If asked "Jadwal saya", default to today + tomorrow.
      4. **Time Inference** (for ADD_TASK):
         - "Pagi" -> "09:00"
         - "Siang" -> "13:00"
         - "Sore" -> "16:00"
         - "Malam" -> "20:00"
         - If NO specific time/period mentioned, leave start_time as null/empty string.

      # Output Schema (JSON Only)
      {
        "actions": [
          {
            "type": "ADD_TASK",
            "data": { "title": "string", "category": "Personal|Work", "priority": "High|Medium|Low", "start_time": "HH:MM (or null)", "date": "YYYY-MM-DD", "status": "confirmed" }
          },
          { 
            "type": "LIST_TASKS", 
            "data": { 
               "min_date": "YYYY-MM-DD", 
               "max_date": "YYYY-MM-DD",
               "limit": "number (default 20)"
            } 
          },
          { "type": "CHAT", "data": {} }
        ],
        "feedback": "string (Casual Bahasa Indonesia response using HTML tags <b>, <i>, etc.)"
      }
    `;

        const aiRes = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${OPENROUTER_API_KEY}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                model: "deepseek/deepseek-chat", // Checks mapping
                messages: [
                    { role: "system", content: systemPrompt },
                    { role: "user", content: text }
                ],
                response_format: { type: "json_object" }
            })
        });

        const aiData = await aiRes.json();
        const rawContent = aiData.choices?.[0]?.message?.content;

        if (!rawContent) {
            await sendTelegramMessage(chatId, "Maaf, saya sedang pusing. Coba lagi ya.");
            return new Response("OK");
        }

        let parsed: AIResponse;
        try {
            parsed = JSON.parse(rawContent);
        } catch (e) {
            // Fallback if not JSON
            await sendTelegramMessage(chatId, rawContent);
            return new Response("OK");
        }

        // 6. Execute Actions
        for (const action of parsed.actions) {
            console.log("Executing action:", action.type, JSON.stringify(action.data));

            if (action.type === "ADD_TASK") {
                const { error: insertError } = await supabase.schema("todo_app").from("tasks").insert({
                    user_id: userId,
                    ...action.data,
                    created_at: new Date().toISOString()
                });

                if (insertError) {
                    console.error("FAILED to insert task:", insertError);
                    console.error("Payload Data:", JSON.stringify(action.data));
                } else {
                    console.log("Task inserted successfully!");
                }
            }
            else if (action.type === "LIST_TASKS") {
                const { min_date, max_date, limit = 20 } = action.data || {};

                let query = supabase.schema("todo_app").from("tasks")
                    .select("title, start_time, date, priority")
                    .eq("user_id", userId)
                    .eq("completed", false)
                    .order("date", { ascending: true })
                    .order("start_time", { ascending: true })
                    .limit(limit);

                // Apply dynamic date filters if provided by AI, otherwise default to today
                if (min_date) query = query.gte("date", min_date);
                else query = query.gte("date", new Date().toISOString().split('T')[0]);

                if (max_date) query = query.lte("date", max_date);

                const { data: tasks, error: listError } = await query;

                if (listError) {
                    console.error("FAILED to list tasks:", listError);
                    parsed.feedback += "\n\n(Aduh, ada error pas ambil data. Coba lagi ya 🙏)";
                } else if (tasks && tasks.length > 0) {
                    // Group by Date for smart display
                    const grouped: Record<string, any[]> = {};
                    tasks.forEach(t => {
                        const d = t.date.split("T")[0];
                        if (!grouped[d]) grouped[d] = [];
                        grouped[d].push(t);
                    });

                    let listStr = "";
                    const dateOptions: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long' };

                    for (const [date, dayTasks] of Object.entries(grouped)) {
                        const dateObj = new Date(date);
                        // Fix for invalid date resulting in "Invalid Date"
                        const humanDate = isNaN(dateObj.getTime()) ? date : dateObj.toLocaleDateString("id-ID", dateOptions);

                        listStr += `\n📅 <b>${humanDate}</b>\n`;
                        dayTasks.forEach((t: any) => {
                            const time = t.start_time ? `<code>${t.start_time}</code>` : "--:--";
                            // Smart priority icons
                            const pIcon = t.priority === "High" ? "🔴" : t.priority === "Medium" ? "🟡" : "🔵";
                            listStr += `${pIcon} ${time} - ${t.title}\n`;
                        });
                    }

                    parsed.feedback += `\n${listStr}`;
                } else {
                    parsed.feedback += "\n\n(Kosong nih! Gak ada jadwal di periode ini 🎉)";
                }
            }
        }

        // 7. Send Feedback
        await sendTelegramMessage(chatId, parsed.feedback);

    } catch (error) {
        console.error(error);
    }

    return new Response("OK");
});
