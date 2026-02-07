import { supabase } from './supabaseClient';
import { Task, Category, Priority } from '../types';

/**
 * Supabase Data Service
 * Interacts with 'todo_app.tasks' table
 */
export const supabaseService = {

    /**
     * Fetch all tasks for the logged-in user
     */
    async fetchTasks(): Promise<Task[]> {
        const { data, error } = await supabase
            .schema('todo_app')
            .from('tasks')
            .select('*')
            .order('date', { ascending: true });

        if (error) {
            console.error('Error fetching tasks:', error);
            throw error;
        }

        // Transform DB rows to Task objects
        return (data || []).map((row: any) => ({
            id: row.id,
            title: row.title,
            category: row.category as Category,
            priority: row.priority as Priority,
            completed: row.completed,
            date: new Date(row.date),
            startTime: row.start_time,
            endTime: row.end_time,
            description: row.description,
            status: row.status as 'confirmed' | 'draft'
        }));
    },

    /**
     * Add a new task
     */
    async addTask(task: Omit<Task, 'id'>): Promise<Task> {
        const { data: user } = await supabase.auth.getUser();
        if (!user.user) throw new Error('User not authenticated');

        const dbPayload = {
            user_id: user.user.id,
            title: task.title,
            category: task.category,
            priority: task.priority,
            completed: task.completed,
            date: task.date.toISOString(),
            start_time: task.startTime,
            end_time: task.endTime,
            description: task.description,
            status: task.status || 'confirmed'
        };

        console.log('Inserting task into Supabase:', dbPayload);

        const response = await supabase
            .schema('todo_app')
            .from('tasks')
            .insert(dbPayload)
            .select()
            .single();

        console.log('SUPABASE RAW RESPONSE:', {
            status: response.status,
            statusText: response.statusText,
            data: response.data,
            error: response.error
        });

        const { data, error } = response;

        if (error) {
            console.error('SUPABASE INSERT ERROR:', error);
            console.error('Error Details:', JSON.stringify(error, null, 2));
            throw error;
        }

        console.log('Task successfully inserted:', data);

        return {
            ...task,
            id: data.id
        };
    },

    /**
     * Update an existing task
     */
    async updateTask(task: Task): Promise<void> {
        // Deep Diagnostic: Verify Auth before anything
        const { data: authData } = await supabase.auth.getSession();
        console.log('Diagnostic: Current User for Update:', authData.session?.user?.email);
        console.log('Diagnostic: Current User ID:', authData.session?.user?.id);

        const dbPayload = {
            title: task.title,
            category: task.category,
            priority: task.priority,
            completed: task.completed,
            date: task.date.toISOString(),
            start_time: task.startTime,
            end_time: task.endTime,
            description: task.description,
            status: task.status,
            updated_at: new Date().toISOString()
        };

        console.log('Diagnostic: Update Payload:', dbPayload);
        console.log('Diagnostic: Targeting ID:', task.id);

        const { data, error, status, statusText } = await supabase
            .schema('todo_app')
            .from('tasks')
            .update(dbPayload)
            .eq('id', task.id)
            .select();

        if (error) {
            console.error('SUPABASE UPDATE ERROR:', error);
            console.error('Error Code:', error.code);
            console.error('Error Message:', error.message);
            throw error;
        }

        console.log('Diagnostic: Update Response Status:', status, statusText);

        if (data && data.length > 0) {
            console.log('Diagnostic: Task successfully updated. Server returned:', data[0]);
        } else {
            console.warn('Diagnostic: Update returned 0 rows. This usually means ID mismatch or RLS block.', task.id);
        }
    },

    /**
     * Delete a task
     */
    async deleteTask(taskId: string): Promise<void> {
        const { error } = await supabase
            .schema('todo_app')
            .from('tasks')
            .delete()
            .eq('id', taskId);

        if (error) {
            console.error('Error deleting task:', error);
            throw error;
        }
    }
};
