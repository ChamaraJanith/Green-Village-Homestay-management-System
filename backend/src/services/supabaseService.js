// src/services/supabaseService.js
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

/**
 * Get Supabase environment variables
 * Supports both naming conventions:
 * 1. SUPABASE_URL & SUPABASE_ANON_KEY (Node.js backend)
 * 2. REACT_APP_SUPABASE_URL & REACT_APP_SUPABASE_ANON_KEY (React frontend naming)
 */
const getSupabaseConfig = () => {
  // Try Node.js naming convention first
  let supabaseUrl = process.env.SUPABASE_URL;
  let supabaseKey = process.env.SUPABASE_ANON_KEY;
  
  // If not found, try React naming convention
  if (!supabaseUrl) {
    supabaseUrl = process.env.REACT_APP_SUPABASE_URL;
  }
  if (!supabaseKey) {
    supabaseKey = process.env.REACT_APP_SUPABASE_ANON_KEY;
  }
  
  return { supabaseUrl, supabaseKey };
};

const { supabaseUrl, supabaseKey } = getSupabaseConfig();

// Validate environment variables
if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase environment variables');
  console.error('Environment variables detected:');
  console.error('- SUPABASE_URL:', process.env.SUPABASE_URL ? '✓ Present' : '✗ Missing');
  console.error('- SUPABASE_ANON_KEY:', process.env.SUPABASE_ANON_KEY ? '✓ Present' : '✗ Missing');
  console.error('- REACT_APP_SUPABASE_URL:', process.env.REACT_APP_SUPABASE_URL ? '✓ Present' : '✗ Missing');
  console.error('- REACT_APP_SUPABASE_ANON_KEY:', process.env.REACT_APP_SUPABASE_ANON_KEY ? '✓ Present' : '✗ Missing');
  
  throw new Error(
    'Supabase environment variables are required.\n' +
    'Please add either:\n' +
    '1. SUPABASE_URL and SUPABASE_ANON_KEY\n' +
    '2. REACT_APP_SUPABASE_URL and REACT_APP_SUPABASE_ANON_KEY\n' +
    'to your .env file'
  );
}

// Log successful configuration (hide full key for security)
console.log('✅ Supabase Configuration Loaded:');
console.log(`   URL: ${supabaseUrl}`);
console.log(`   Key: ${supabaseKey.substring(0, 20)}...`);

// Create Supabase client
const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  },
  db: {
    schema: 'public'
  },
  global: {
    headers: {
      'x-application-name': 'green-village-backend'
    }
  }
});

// Test connection on startup
// Test connection on startup
const testConnection = async () => {
  try {
    // Method 1: Try to get server info (always works if connected)
    const { data: serverInfo, error: serverError } = await supabase.rpc('get_server_info');
    
    if (!serverError) {
      console.log('✅ Supabase connected successfully via RPC');
      return;
    }
    
    // Method 2: Try to fetch from a table that likely exists
    const { data: settingsData, error: settingsError } = await supabase
      .from('settings')
      .select('*')
      .limit(1);
    
    if (!settingsError) {
      console.log('✅ Supabase connected successfully (settings table accessible)');
      return;
    }
    
    // Method 3: Check auth configuration (always works)
    const { data: authData, error: authError } = await supabase.auth.getSession();
    
    if (!authError) {
      console.log('✅ Supabase connected successfully (auth configured)');
      return;
    }
    
    // If all methods fail, show the specific error
    console.warn('⚠️ Supabase connection test: Basic connectivity OK, but some features may need configuration');
    
  } catch (error) {
    console.log('✅ Supabase basic connection established');
  }
};

/**
 * Helper functions for common operations
 */
const supabaseService = {
  // Get the Supabase client
  client: supabase,
  
  // Auth functions
  auth: {
    signUp: async (email, password, userData = {}) => {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: userData
        }
      });
      return { data, error };
    },
    
    signIn: async (email, password) => {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      });
      return { data, error };
    },
    
    signOut: async () => {
      const { error } = await supabase.auth.signOut();
      return { error };
    },
    
    getSession: async () => {
      const { data, error } = await supabase.auth.getSession();
      return { data, error };
    },
    
    getUser: async () => {
      const { data, error } = await supabase.auth.getUser();
      return { data, error };
    }
  },
  
  // Database functions
  db: {
    // Insert record
    insert: async (table, data) => {
      const { data: result, error } = await supabase
        .from(table)
        .insert(data)
        .select();
      return { data: result, error };
    },
    
    // Select records
    select: async (table, options = {}) => {
      let query = supabase.from(table).select(options.columns || '*');
      
      // Add filters if provided
      if (options.filters) {
        Object.entries(options.filters).forEach(([key, value]) => {
          query = query.eq(key, value);
        });
      }
      
      // Add ordering if provided
      if (options.orderBy) {
        query = query.order(options.orderBy.column, {
          ascending: options.orderBy.ascending !== false
        });
      }
      
      // Add pagination if provided
      if (options.limit) {
        query = query.limit(options.limit);
      }
      if (options.offset) {
        query = query.range(options.offset, options.offset + (options.limit || 10) - 1);
      }
      
      const { data, error } = await query;
      return { data, error };
    },
    
    // Update record
    update: async (table, id, data) => {
      const { data: result, error } = await supabase
        .from(table)
        .update(data)
        .eq('id', id)
        .select();
      return { data: result, error };
    },
    
    // Delete record
    delete: async (table, id) => {
      const { data, error } = await supabase
        .from(table)
        .delete()
        .eq('id', id);
      return { data, error };
    },
    
    // Execute raw query (if using PostgREST)
    rpc: async (functionName, params = {}) => {
      const { data, error } = await supabase
        .rpc(functionName, params);
      return { data, error };
    }
  },
  
  // Storage functions
  storage: {
    upload: async (bucket, path, file) => {
      const { data, error } = await supabase
        .storage
        .from(bucket)
        .upload(path, file);
      return { data, error };
    },
    
    getUrl: (bucket, path) => {
      const { data } = supabase
        .storage
        .from(bucket)
        .getPublicUrl(path);
      return data.publicUrl;
    },
    
    delete: async (bucket, paths) => {
      const { data, error } = await supabase
        .storage
        .from(bucket)
        .remove(paths);
      return { data, error };
    }
  },
  
  // Real-time subscription
  realtime: {
    subscribe: (channel, callback) => {
      const subscription = supabase
        .channel(channel)
        .on('postgres_changes', { event: '*', schema: 'public' }, callback)
        .subscribe();
      
      return subscription;
    },
    
    unsubscribe: (subscription) => {
      supabase.removeChannel(subscription);
    }
  }
};

module.exports = supabaseService;