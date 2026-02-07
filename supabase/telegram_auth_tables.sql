-- 1. Add Telegram ID to profiles (as telegram_todo_id for this specific bot)
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS telegram_todo_id TEXT UNIQUE;

-- 2. Create a table for temporary "Magic Codes"
CREATE TABLE IF NOT EXISTS public.telegram_connection_codes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    code TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE DEFAULT (NOW() + interval '5 minutes'),
    -- Ensure user only has one active code at a time (optional, but cleaner)
    CONSTRAINT unique_active_code UNIQUE (user_id)
);

-- 3. Enable RLS
ALTER TABLE public.telegram_connection_codes ENABLE ROW LEVEL SECURITY;

-- 4. Policies for the Codes table
-- User can create their own code
DROP POLICY IF EXISTS "Users can create their own connection code" ON public.telegram_connection_codes;
CREATE POLICY "Users can create their own connection code" 
ON public.telegram_connection_codes FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- User can view their own code
DROP POLICY IF EXISTS "Users can view their own connection code" ON public.telegram_connection_codes;
CREATE POLICY "Users can view their own connection code" 
ON public.telegram_connection_codes FOR SELECT 
USING (auth.uid() = user_id);

-- User can delete their own connection code
DROP POLICY IF EXISTS "Users can delete their own connection code" ON public.telegram_connection_codes;
CREATE POLICY "Users can delete their own connection code" 
ON public.telegram_connection_codes FOR DELETE 
USING (auth.uid() = user_id);

-- User can update their own connection code
DROP POLICY IF EXISTS "Users can update their own connection code" ON public.telegram_connection_codes;
CREATE POLICY "Users can update their own connection code" 
ON public.telegram_connection_codes FOR UPDATE
USING (auth.uid() = user_id);

-- (The Edge Function will use the Service Role to read/delete these codes, so no public policy needed for that)
