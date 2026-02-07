-- Run this in your Supabase SQL Editor to add the missing column
ALTER TABLE todo_app.tasks 
ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'draft'));

-- Update existing rows to have a default value
UPDATE todo_app.tasks SET status = 'confirmed' WHERE status IS NULL;

-- Refresh the schema cache (usually automatic, but good to know)
NOTIFY pgrst, 'reload config';
