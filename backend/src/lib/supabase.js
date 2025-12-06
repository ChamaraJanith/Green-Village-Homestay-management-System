// src/lib/supabase.js
import { createClient } from '@supabase/supabase-js';

// Get environment variables - support both Vite and Create React App
let supabaseUrl, supabaseAnonKey;

// Check for Vite environment variables first
if (import.meta.env) {
  supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
}

// If not found in Vite env, use hardcoded values (your actual values)
if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Using hardcoded Supabase values. For production, use environment variables.');
  supabaseUrl = 'https://ovbzdipxwuzsiakacoyl.supabase.co';
  supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im92YnpkaXB4d3V6c2lha2Fjb3lsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjQ4NjkwNzMsImV4cCI6MjA4MDQ0NTA3M30.czKw3YgIpr9cjV9OkjiteTnsx6T0EQvtskZrjU-jIe8';
}

console.log('Initializing Supabase with URL:', supabaseUrl);

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  }
});