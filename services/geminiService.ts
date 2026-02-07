import { Category, Priority } from "../types";

const OPENROUTER_API_KEY = import.meta.env.VITE_OPENROUTER_API_KEY;

export interface ParsedTask {
  title: string;
  category: Category;
  priority: Priority;
  date?: string; // YYYY-MM-DD
  startTime?: string;
  endTime?: string;
  description?: string;
}

export interface AIParseResult {
  tasks: ParsedTask[];
  subtaskSuggestions?: ParsedTask[]; // For deadline breakdowns
  isDeadline?: boolean;
  isTask: boolean;
  isFallback?: boolean;
}

export const parseTaskInput = async (input: string): Promise<AIParseResult> => {
  if (!OPENROUTER_API_KEY) {
    console.error("VITE_OPENROUTER_API_KEY is not set");
    return createFallback(input);
  }

  const now = new Date();
  const today = now.toLocaleDateString('en-CA'); // YYYY-MM-DD in local time
  const currentDay = now.toLocaleDateString('en-US', { weekday: 'long' });
  const currentTime = now.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' });

  try {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${OPENROUTER_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "deepseek/deepseek-chat",
        messages: [
          {
            role: "system",
            content: `You are a helpful AI that extracts task details.
              
              CONTEXT:
              - Current Date: ${today} (${currentDay})
              - Current Time: ${currentTime}
              - Use this reference to resolve "tomorrow", "next Thursday", "at 5pm" (is it today or tomorrow?), etc.
              
              Capabilities:
              1. Extract MULTIPLE tasks.
              2. Detect DEADLINES (e.g. "Project due Friday").
              3. INTELLIGENT SUGGESTIONS:
                 - If a task is a deadline, suggest PRE-REQUISITE steps BEFORE that date.
                 - If a task implies follow-up (e.g. "Drop laundry"), suggest FOLLOW-UP steps AFTER that date.
              
              Return ONLY valid JSON:
              {
                "tasks": [
                  {
                    "title": "string",
                    "category": "Work" | "Personal" | "Wellness" | "Project",
                    "priority": "High" | "Medium" | "Low",
                    "date": "YYYY-MM-DD", // CALCULATED based on input and Current Date
                    "startTime": "HH:MM",
                    "endTime": "HH:MM",
                    "description": "string"
                  }
                ],
                "subtaskSuggestions": [ 
                   // Suggest 3-5 steps. 
                   // Ensure "date" is logically ordered (e.g. prep steps are before the main task date).
                ],
                "isDeadline": boolean, 
                "isTask": boolean
              }
              
              Do not include markdown.`
          },
          {
            role: "user",
            content: `Extract from: "${input}". 
               Infer category and priority.`
          }
        ],
        response_format: { type: "json_object" }
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error("OpenRouter API Error:", errText);
      throw new Error(`API Error: ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices[0]?.message?.content || "{}";
    const jsonString = content.replace(/```json\n?|\n?```/g, "").trim();

    const parsed = JSON.parse(jsonString);

    // Ensure we always return correct structure even if AI hallucinates
    return {
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
      subtaskSuggestions: Array.isArray(parsed.subtaskSuggestions) ? parsed.subtaskSuggestions : [],
      isDeadline: !!parsed.isDeadline,
      isTask: parsed.isTask !== false // Default to true unless explicitly false
    };

  } catch (error) {
    console.error("Error parsing task with AI:", error);
    return createFallback(input);
  }
};

const createFallback = (input: string): AIParseResult => ({
  tasks: [{
    title: input,
    category: Category.PERSONAL,
    priority: Priority.MEDIUM,
  }],
  subtaskSuggestions: [],
  isDeadline: false,
  isTask: true
});