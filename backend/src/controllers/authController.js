const { supabaseAdmin } = require('../lib/supabase.js');

// Signup user
const signup = async (req, res) => {
  try {
    const { firstName, lastName, email, phone, password, newsletter } = req.body;

    console.log('Signup attempt:', { firstName, lastName, email, phone });

    // Basic validation
    if (!firstName || !lastName || !email || !phone || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields'
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters'
      });
    }

    // Create user in Supabase Auth
    const { data: authData, error: signUpError } = await supabaseAdmin.auth.signUp({
      email,
      password,
      options: {
        data: {
          first_name: firstName,
          last_name: lastName,
          phone: phone,
          newsletter_subscribed: newsletter || true
        },
        emailRedirectTo: `${process.env.FRONTEND_URL}/auth/callback`
      }
    });

    if (signUpError) {
      console.error('Supabase signup error:', signUpError);
      
      let errorMessage = 'Signup failed';
      if (signUpError.message.includes('User already registered')) {
        errorMessage = 'An account with this email already exists';
      } else if (signUpError.message.includes('Invalid email')) {
        errorMessage = 'Please enter a valid email address';
      } else if (signUpError.message.includes('Password')) {
        errorMessage = 'Password must be at least 6 characters';
      }

      return res.status(400).json({
        success: false,
        message: errorMessage
      });
    }

    // Create user profile in database
    if (authData.user) {
      const { error: profileError } = await supabaseAdmin
        .from('profiles')
        .upsert({
          id: authData.user.id,
          first_name: firstName,
          last_name: lastName,
          full_name: `${firstName} ${lastName}`,
          email: email,
          phone: phone,
          newsletter_subscribed: newsletter || true,
          avatar_url: `https://api.dicebear.com/7.x/avataaars/svg?seed=${firstName}`,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        });

      if (profileError) {
        console.error('Profile creation error:', profileError);
        // Don't fail signup if profile creation fails
      }
    }

    // Check if email confirmation is required
    const needsEmailVerification = authData.user && !authData.user.email_confirmed_at;

    const response = {
      success: true,
      message: needsEmailVerification 
        ? 'Registration successful! Please check your email for verification.'
        : 'Registration successful!',
      user: {
        id: authData.user?.id,
        firstName,
        lastName,
        email,
        phone,
        avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${firstName}`,
        newsletterSubscribed: newsletter || true,
        emailVerified: !needsEmailVerification
      },
      needsEmailVerification
    };

    console.log('Signup successful:', response.message);
    res.status(201).json(response);

  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during signup. Please try again.'
    });
  }
};

// Check email availability
const checkEmail = async (req, res) => {
  try {
    const { email } = req.query;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email is required'
      });
    }

    // Check if user exists in profiles table
    const { data: existingUser, error } = await supabaseAdmin
      .from('profiles')
      .select('id')
      .eq('email', email)
      .single();

    // If no error and we got data, user exists
    const isAvailable = !existingUser;

    res.json({
      success: true,
      isAvailable,
      message: isAvailable ? 'Email is available' : 'Email already registered'
    });

  } catch (error) {
    // If we get an error (like no rows), email is available
    res.json({
      success: true,
      isAvailable: true,
      message: 'Email is available'
    });
  }
};

// Health check
const healthCheck = (req, res) => {
  res.json({
    success: true,
    message: 'Green Village Backend is running',
    timestamp: new Date().toISOString(),
    supabaseConnected: !!process.env.SUPABASE_URL
  });
};

module.exports = {
  signup,
  checkEmail,
  healthCheck
};