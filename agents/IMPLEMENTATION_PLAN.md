# Supabase Integration Plan

## Goal
Replace local storage persistence with Supabase, implementing a "monorepo-style" auth strategy where users from `public.profiles` can access the app if they have `membership_status = 'member'`. Data will be stored in a dedicated `todo_app` schema.

## User Review Required
> [!IMPORTANT]
> You must run the SQL script `supabase_schema.sql` in your Supabase Dashboard SQL Editor to create the `todo_app` schema and tables. I cannot do this for you.

## Proposed Changes

### Dependencies
- [NEW] Install `@supabase/supabase-js`

### Database
- [NEW] `todo_app` schema and `tasks` table (defined in `supabase_schema.sql`)

### Services
#### [NEW] `services/supabaseClient.ts`
- Initialize Supabase client using environment variables.

#### [NEW] `services/authService.ts`
- `loginWithEmail(email, password)`: Sign in via Supabase Auth.
- `checkMembership(userId)`: Query `public.profiles` to verify `membership_status` is 'member'.
- `signOut()`: Handle logout.

#### [NEW] `services/supabaseService.ts`
- Replace `storageService.ts`.
- `fetchTasks()`: `SELECT * FROM todo_app.tasks`
- `addTask(task)`: `INSERT INTO todo_app.tasks`
- `updateTask(task)`: `UPDATE todo_app.tasks`
- `deleteTask(id)`: `DELETE FROM todo_app.tasks`

### Components
#### [MODIFY] `App.tsx`
- Add `user` state.
- If `!user`, show `LoginPage`.
- If `user`, show main app and fetch tasks from `supabaseService`.
- Replace `saveTasks` calls with direct database calls (unlike localStorage which saves *everything*, DB saves *changes*).

#### [MODIFY] `components/LoginPage.tsx`
- Connect form inputs to `authService`.
- access via `public.profiles` check.

## Verification Plan

### Manual Verification
1. **Setup**: Run `supabase_schema.sql` in Supabase dashboard.
2. **Login Test**: 
   - Try logging in with a non-member account (should fail/alert).
   - Try logging in with a member account (should succeed).
3. **Persistance Test**:
   - Add a task "Test Supabase".
   - Refresh page.
   - Task should appear.
   - Check Supabase dashboard table `todo_app.tasks` to see the row.
4. **RLS Test**:
   - Ensure you only see your own tasks.
