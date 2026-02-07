# Supabase Database Documentation (LLM-Friendly)

This document provides a comprehensive overview of the Supabase database schema for the Naikkelas AI Todo application. It is designed to help AI agents understand the table structures, relationships, and constraints for generating accurate queries and logic.

## 1. Schema Overview

The application primarily uses two schemas:
- **`todo_app`**: Contains application-specific data (tasks).
- **`public`**: Contains user profile and system-wide data.

---

## 2. Tables

### `todo_app.tasks`
This is the primary table for storing user tasks and schedules.

| Column | Type | Description | Constraints |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | Primary Key | Default: `gen_random_uuid()` |
| `user_id` | `UUID` | Reference to `auth.users(id)` | `NOT NULL`, `ON DELETE CASCADE` |
| `title` | `TEXT` | Task title/summary | `NOT NULL` |
| `category` | `TEXT` | Task category | `Work`, `Personal`, `Wellness`, `Project` |
| `priority` | `TEXT` | Task priority | `High`, `Medium`, `Low` |
| `completed` | `BOOLEAN` | Completion status | Default: `FALSE` |
| `date` | `TIMESTAMPTZ` | Scheduled date | Default: `NOW()` |
| `start_time` | `TEXT` | Formatted start time | e.g., "09:00" |
| `end_time` | `TEXT` | Formatted end time | e.g., "10:00" |
| `description` | `TEXT` | Detailed notes | |
| `status` | `TEXT` | Persistence state | `confirmed`, `draft` (Default: `confirmed`) |
| `created_at` | `TIMESTAMPTZ` | Creation timestamp | Default: `NOW()` |
| `updated_at` | `TIMESTAMPTZ` | Last update timestamp | Default: `NOW()` |

### `public.profiles`
Stores extended user profile information. Access is restricted to active members.

| Column | Type | Description | Constraints |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | Primary Key (matches `auth.users.id`) | |
| `email` | `TEXT` | User email address | |
| `full_name` | `TEXT` | Optional display name | |
| `avatar_url` | `TEXT` | Optional profile image URL | |
| `membership_status`| `TEXT` | User subscription status | `member`, `guest` (App requires `member`) |

---

## 3. Security & Access Control (RLS)

Row Level Security (RLS) is enabled on all sensitive tables.

- **`todo_app.tasks` Policies**:
    - **SELECT**: Users can only view tasks where `user_id = auth.uid()`.
    - **INSERT**: Users can only insert tasks where `user_id = auth.uid()`.
    - **UPDATE**: Users can only update tasks where `user_id = auth.uid()`.
    - **DELETE**: Users can only delete tasks where `user_id = auth.uid()`.

---

## 4. Query Guidelines for LLMs

1. **Schema Qualification**: Always use the schema prefix for `tasks` (e.g., `FROM todo_app.tasks`).
2. **Draft vs Confirmed**: 
   - Use `status = 'draft'` for tasks that are currently being processed or reviewed by AI.
   - Use `status = 'confirmed'` for tasks that should appear in the user's primary calendar/list.
3. **Filtering by User**: When writing raw SQL (if necessary), always filter by `user_id = auth.uid()` to ensure security, although Supabase RLS handles this automatically for API calls.
4. **Time Management**: `date` is a timestamp, but `start_time` and `end_time` are stored as `TEXT`. Handle conversions carefully if doing time-based logic.
