import { supabase } from './supabaseClient';

export interface UserProfile {
    id: string;
    email: string;
    full_name?: string;
    avatar_url?: string;
    membership_status: string;
}

export const authService = {
    /**
     * Log in with email and password
     */
    async login(email: string, pass: string) {
        const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password: pass,
        });

        if (error) throw error;
        if (!data.user) throw new Error('No user returned after login');

        // Check membership status in public.profiles
        const profile = await this.getProfile(data.user.id);

        if (!profile) {
            // Cleanup: sign out if no profile found
            await this.signOut();
            throw new Error('User profile not found. Please contact support.');
        }

        if (profile.membership_status !== 'member') {
            // Cleanup: sign out if not a member
            await this.signOut();
            throw new Error('Access denied: Active membership required.');
        }

        return { user: data.user, profile };
    },

    /**
     * Get user profile from public.profiles
     */
    async getProfile(userId: string): Promise<UserProfile | null> {
        const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', userId)
            .single();

        if (error) {
            console.error('Error fetching profile:', error);
            return null;
        }

        return data;
    },

    /**
     * Sign out
     */
    async signOut() {
        await supabase.auth.signOut();
    },

    /**
     * Get current session and verify membership
     */
    async getCurrentSession() {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.user) return null;

        const profile = await this.getProfile(session.user.id);
        if (!profile || profile.membership_status !== 'member') return null;

        return { session, profile };
    },

    /**
     * Listen for auth changes
     */
    onAuthStateChange(callback: (event: string, session: any) => void) {
        return supabase.auth.onAuthStateChange(callback);
    },

    /**
     * Generate a 6-digit magic code for Telegram linking
     */
    async generateConnectionCode(): Promise<string> {
        console.log('Generating connection code...');
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error('User not authenticated');

        // Generate 6-digit random code
        const code = Math.floor(100000 + Math.random() * 900000).toString();
        const expiresAt = new Date(Date.now() + 5 * 60000).toISOString();

        console.log('Upserting code for user:', user.id);

        // Use upsert to handle existing codes cleanly
        const { error } = await supabase
            .from('telegram_connection_codes')
            .upsert({
                user_id: user.id,
                code: code,
                expires_at: expiresAt
            }, {
                onConflict: 'user_id'
            });

        if (error) {
            console.error('Supabase error during upsert:', error);
            throw error;
        }

        console.log('Code generated successfully:', code);
        return code;
    }
};
