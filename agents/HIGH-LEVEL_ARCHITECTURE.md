# High-Level Architecture: Naikkelas

## System Overview
Naikkelas is built as a highly responsive client-side application that communicates with Google's Gemini API for intelligent processing. The architecture is designed to be lean, fast, and local-first.

## Data Flow
```mermaid
graph TD
    User([User Input]) --> UI[React Frontend]
    UI --> AI_Service[Gemini Service]
    AI_Service --> Gemini_API[Google Gemini API]
    Gemini_API --> AI_Service
    AI_Service --> Result[Structured Task Data]
    Result --> State[Application State]
    State --> UI
```

## Key Components

### 1. Gemini Service (`services/geminiService.ts`)
The core intelligence layer. It uses the `@google/genai` package to send natural language prompts and receive structured JSON responses. It specifically uses the `gemini-3-flash-preview` model (configured in the code).

### 2. State Management
Currently, state is managed locally using React `useState`. Future iterations may include persistence layers (Local Storage, Firebase, or Supabase).

### 3. Type System (`types.ts`)
A strict set of enums and interfaces (`Task`, `Category`, `Priority`) ensures consistency between the AI's output and the UI's expectations.

## Security & Configuration
- **API Keys**: Managed via `.env.local` as `GEMINI_API_KEY`.
- **Environment**: Built using Vite, ensuring modern ES module support and fast HMR.

## Performance Considerations
- **Response Schemas**: By using Gemini's `responseSchema`, we minimize parsing errors and ensure ultra-low latency between input and UI updates.
- **Client-Side Processing**: Most logic is executed directly in the browser, reducing server-side overhead and improving responsiveness.