-- NAIKKELAS SUPABASE SCHEMA
-- Run this in your Supabase SQL Editor to set up the database for Naikkelas

-- 1. Create a separate schema for the application to avoid polluting 'public'
CREATE SCHEMA IF NOT EXISTS todo_app;

-- 2. Create the tasks table within the new schema
CREATE TABLE IF NOT EXISTS todo_app.tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('Work', 'Personal', 'Wellness', 'Project')),
  priority TEXT NOT NULL CHECK (priority IN ('High', 'Medium', 'Low')),
  completed BOOLEAN DEFAULT FALSE,
  date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  start_time TEXT,
  end_time TEXT,
  description TEXT,
  status TEXT DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'draft')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Enable Row Level Security (RLS)
ALTER TABLE todo_app.tasks ENABLE ROW LEVEL SECURITY;

-- 4. Create RLS Policies
-- Allow users to see ONLY their own tasks
CREATE POLICY "Users can view their own tasks" 
ON todo_app.tasks FOR SELECT 
USING (auth.uid() = user_id);

-- Allow users to insert their own tasks
CREATE POLICY "Users can create their own tasks" 
ON todo_app.tasks FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- Allow users to update their own tasks
CREATE POLICY "Users can update their own tasks" 
ON todo_app.tasks FOR UPDATE 
USING (auth.uid() = user_id);

-- Allow users to delete their own tasks
CREATE POLICY "Users can delete their own tasks" 
ON todo_app.tasks FOR DELETE 
USING (auth.uid() = user_id);

-- 5. Grant usage permissions to authenticated users
-- 5. Grant usage permissions to authenticated users and service_role
GRANT USAGE ON SCHEMA todo_app TO authenticated, service_role;
GRANT ALL ON todo_app.tasks TO authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA todo_app TO authenticated, service_role;

-- NOTE: Authentication relies on the existing 'public.profiles' table.
-- The app will verify 'membership_status' = 'member' on the client-side
-- after login, or you can add a trigger here to block access at the DB level.
