import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://fxsucjfxdjxzgufgrpad.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ4c3VjamZ4ZGp4emd1ZmdycGFkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjkwODcyMDUsImV4cCI6MjA4NDY2MzIwNX0.qTX0CRyTY5B_DRzumiHJk9vMF2hwMje_NYjaFUqO0wM';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
    },
});

export async function updateUserProfile(data: {
    full_name?: string;
    phone_number?: string;
    city?: string;
    role?: 'buyer' | 'seller';
    job_title?: string;
    company?: string;
    preferences?: any;
}) {
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError) throw userError;
    if (!userData.user) throw new Error('No user found');

    const { error } = await supabase
        .from('profiles')
        .upsert({
            id: userData.user.id,
            ...data,
        });

    if (error) throw error;
}

