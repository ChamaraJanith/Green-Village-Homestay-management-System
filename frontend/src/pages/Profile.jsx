// src/pages/Profile.jsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../../backend/src/lib/supabase.js';

function Profile() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState('');
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    newsletter: true,
  });
  const [errors, setErrors] = useState({});
  const [successMessage, setSuccessMessage] = useState('');
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordErrors, setPasswordErrors] = useState({});
  const [passwordSuccess, setPasswordSuccess] = useState('');

  // Check authentication and load user data
  useEffect(() => {
    const checkAuthAndLoadUser = async () => {
      const storedUser = localStorage.getItem('user');
      const storedAuth = localStorage.getItem('isAuthenticated');
      
      if (storedAuth !== 'true' || !storedUser) {
        navigate('/login');
        return;
      }

      try {
        const parsedUser = JSON.parse(storedUser);
        setUser(parsedUser);
        
        // Set form data from stored user
        setFormData({
          firstName: parsedUser.firstName || parsedUser.first_name || '',
          lastName: parsedUser.lastName || parsedUser.last_name || '',
          email: parsedUser.email || '',
          phone: parsedUser.phone || '',
          newsletter: parsedUser.newsletterSubscribed || parsedUser.newsletter_subscribed || true,
        });

        // Set preview URL from user's avatar or default
        if (parsedUser.avatar) {
          setPreviewUrl(parsedUser.avatar);
        } else if (parsedUser.avatar_url) {
          setPreviewUrl(parsedUser.avatar_url);
        } else if (parsedUser.firstName) {
          // Generate default avatar
          const seed = parsedUser.firstName || parsedUser.email;
          setPreviewUrl(`https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}`);
        }

        // Fetch latest user data from Supabase
        await fetchUserProfile(parsedUser.id);
      } catch (error) {
        console.error('Error loading user data:', error);
        navigate('/login');
      } finally {
        setLoading(false);
      }
    };

    checkAuthAndLoadUser();
  }, [navigate]);

  const fetchUserProfile = async (userId) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (error) {
        console.error('Error fetching profile:', error);
        return;
      }

      if (data) {
        // Update user data with latest from database
        const updatedUser = {
          ...user,
          ...data,
          firstName: data.first_name || user?.firstName,
          lastName: data.last_name || user?.lastName,
          newsletterSubscribed: data.newsletter_subscribed,
        };
        
        setUser(updatedUser);
        localStorage.setItem('user', JSON.stringify(updatedUser));
        
        // Update form data
        setFormData(prev => ({
          ...prev,
          firstName: data.first_name || prev.firstName,
          lastName: data.last_name || prev.lastName,
          phone: data.phone || prev.phone,
          newsletter: data.newsletter_subscribed !== undefined ? data.newsletter_subscribed : prev.newsletter,
        }));

        // Update avatar if exists
        if (data.avatar_url && data.avatar_url !== previewUrl) {
          setPreviewUrl(data.avatar_url);
        }
      }
    } catch (error) {
      console.error('Error in fetchUserProfile:', error);
    }
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    
    // Clear error for this field
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
    
    // Clear success message when user starts typing
    if (successMessage) {
      setSuccessMessage('');
    }
  };

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswordData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Clear error for this field
    if (passwordErrors[name]) {
      setPasswordErrors(prev => ({ ...prev, [name]: '' }));
    }
    
    // Clear success message
    if (passwordSuccess) {
      setPasswordSuccess('');
    }
  };

  const validateProfileForm = () => {
    const newErrors = {};
    
    if (!formData.firstName.trim()) {
      newErrors.firstName = 'First name is required';
    }
    
    if (!formData.lastName.trim()) {
      newErrors.lastName = 'Last name is required';
    }
    
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }
    
    if (!formData.phone.trim()) {
      newErrors.phone = 'Phone number is required';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validatePasswordForm = () => {
    const newErrors = {};
    
    if (!passwordData.currentPassword) {
      newErrors.currentPassword = 'Current password is required';
    }
    
    if (!passwordData.newPassword) {
      newErrors.newPassword = 'New password is required';
    } else if (passwordData.newPassword.length < 8) {
      newErrors.newPassword = 'Password must be at least 8 characters';
    }
    
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }
    
    setPasswordErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleProfileImageUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    // Check file type
    if (!file.type.startsWith('image/')) {
      setErrors(prev => ({ ...prev, avatar: 'Please upload an image file' }));
      return;
    }

    // Check file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setErrors(prev => ({ ...prev, avatar: 'Image size should be less than 5MB' }));
      return;
    }

    setUploading(true);
    setErrors(prev => ({ ...prev, avatar: '' }));

    try {
      // Create preview URL
      const preview = URL.createObjectURL(file);
      setPreviewUrl(preview);

      // Upload to Supabase Storage
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}-${Date.now()}.${fileExt}`;
      const filePath = `avatars/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('user-avatars')
        .upload(filePath, file);

      if (uploadError) {
        throw uploadError;
      }

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('user-avatars')
        .getPublicUrl(filePath);

      // Update profile in database
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ 
          avatar_url: publicUrl,
          updated_at: new Date().toISOString()
        })
        .eq('id', user.id);

      if (updateError) {
        throw updateError;
      }

      // Update local user data
      const updatedUser = {
        ...user,
        avatar: publicUrl,
        avatar_url: publicUrl
      };
      
      setUser(updatedUser);
      localStorage.setItem('user', JSON.stringify(updatedUser));

      setSuccessMessage('Profile picture updated successfully!');
      
      // Cleanup preview URL after successful upload
      setTimeout(() => {
        URL.revokeObjectURL(preview);
      }, 1000);

    } catch (error) {
      console.error('Error uploading image:', error);
      setErrors(prev => ({ 
        ...prev, 
        avatar: error.message || 'Failed to upload image. Please try again.' 
      }));
      // Revert to previous preview URL
      if (user?.avatar) {
        setPreviewUrl(user.avatar);
      }
    } finally {
      setUploading(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    
    if (!validateProfileForm()) {
      return;
    }

    setSaving(true);
    setSuccessMessage('');

    try {
      // Update profile in database
      const { error } = await supabase
        .from('profiles')
        .update({
          first_name: formData.firstName.trim(),
          last_name: formData.lastName.trim(),
          full_name: `${formData.firstName.trim()} ${formData.lastName.trim()}`,
          email: formData.email.trim(),
          phone: formData.phone.trim(),
          newsletter_subscribed: formData.newsletter,
          updated_at: new Date().toISOString()
        })
        .eq('id', user.id);

      if (error) {
        throw error;
      }

      // Update auth metadata if email changed
      if (formData.email.trim() !== user.email) {
        const { error: authError } = await supabase.auth.updateUser({
          email: formData.email.trim(),
          data: {
            first_name: formData.firstName.trim(),
            last_name: formData.lastName.trim(),
            phone: formData.phone.trim(),
            newsletter_subscribed: formData.newsletter
          }
        });

        if (authError) {
          console.error('Auth update error:', authError);
          // Continue anyway since profile was updated
        }
      }

      // Update local user data
      const updatedUser = {
        ...user,
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        name: `${formData.firstName.trim()} ${formData.lastName.trim()}`,
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        newsletterSubscribed: formData.newsletter
      };
      
      setUser(updatedUser);
      localStorage.setItem('user', JSON.stringify(updatedUser));

      setSuccessMessage('Profile updated successfully!');
      
      // Clear success message after 5 seconds
      setTimeout(() => {
        setSuccessMessage('');
      }, 5000);

    } catch (error) {
      console.error('Error updating profile:', error);
      
      let errorMessage = 'Failed to update profile. Please try again.';
      if (error.message.includes('duplicate key')) {
        errorMessage = 'This email is already registered. Please use a different email.';
      } else if (error.message.includes('phone')) {
        errorMessage = 'Please enter a valid phone number.';
      }
      
      setErrors(prev => ({ ...prev, general: errorMessage }));
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    
    if (!validatePasswordForm()) {
      return;
    }

    setSaving(true);
    setPasswordSuccess('');

    try {
      // Update password in Supabase Auth
      const { error } = await supabase.auth.updateUser({
        password: passwordData.newPassword
      });

      if (error) {
        throw error;
      }

      setPasswordSuccess('Password updated successfully!');
      setPasswordData({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });
      
      // Clear success message after 5 seconds
      setTimeout(() => {
        setPasswordSuccess('');
      }, 5000);

    } catch (error) {
      console.error('Error changing password:', error);
      
      let errorMessage = 'Failed to update password. Please try again.';
      if (error.message.includes('Invalid')) {
        errorMessage = 'Current password is incorrect.';
      } else if (error.message.includes('weak')) {
        errorMessage = 'Password is too weak. Please choose a stronger password.';
      }
      
      setPasswordErrors(prev => ({ ...prev, general: errorMessage }));
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveProfileImage = async () => {
    if (!user?.avatar_url || user.avatar_url.includes('dicebear')) {
      return;
    }

    try {
      // Extract filename from URL
      const url = new URL(user.avatar_url);
      const pathParts = url.pathname.split('/');
      const fileName = pathParts[pathParts.length - 1];
      const filePath = `avatars/${fileName}`;

      // Delete from storage
      const { error: deleteError } = await supabase.storage
        .from('user-avatars')
        .remove([filePath]);

      if (deleteError) {
        console.error('Error deleting image:', deleteError);
      }

      // Update profile to remove avatar
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ 
          avatar_url: null,
          updated_at: new Date().toISOString()
        })
        .eq('id', user.id);

      if (updateError) {
        throw updateError;
      }

      // Generate default avatar
      const seed = user.firstName || user.email;
      const defaultAvatar = `https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}`;
      
      // Update local user data
      const updatedUser = {
        ...user,
        avatar: defaultAvatar,
        avatar_url: defaultAvatar
      };
      
      setUser(updatedUser);
      setPreviewUrl(defaultAvatar);
      localStorage.setItem('user', JSON.stringify(updatedUser));

      setSuccessMessage('Profile picture removed successfully!');
      
      setTimeout(() => {
        setSuccessMessage('');
      }, 5000);

    } catch (error) {
      console.error('Error removing profile image:', error);
      setErrors(prev => ({ 
        ...prev, 
        avatar: 'Failed to remove profile picture. Please try again.' 
      }));
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-300 text-lg">Loading profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pt-20">
      <div className="max-w-7xl mx-auto px-6 py-12">
        {/* Header */}
        <div className="mb-12">
          <h1 className="text-4xl md:text-5xl font-bold text-emerald-300 mb-4">
            My Profile
          </h1>
          <p className="text-lg text-slate-300">
            Manage your account settings and preferences
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Left Column - Profile Image & Quick Stats */}
          <div className="lg:col-span-1 space-y-8">
            {/* Profile Image Upload */}
            <div className="rounded-3xl bg-slate-900/80 border-2 border-emerald-500/30 p-8">
              <div className="flex flex-col items-center">
                <div className="relative mb-6">
                  <div className="w-48 h-48 rounded-full overflow-hidden border-4 border-emerald-500/50 bg-slate-800">
                    {previewUrl ? (
                      <img 
                        src={previewUrl} 
                        alt="Profile" 
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-emerald-500/20 to-slate-900">
                        <span className="text-6xl font-bold text-emerald-300">
                          {user?.firstName?.charAt(0) || user?.email?.charAt(0) || 'U'}
                        </span>
                      </div>
                    )}
                  </div>
                  
                  {/* Upload Button */}
                  <label className="absolute bottom-4 right-4 w-14 h-14 bg-emerald-500 rounded-full flex items-center justify-center cursor-pointer hover:bg-emerald-400 transition-all duration-300 shadow-2xl shadow-emerald-500/30 hover:shadow-3xl hover:shadow-emerald-500/40">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleProfileImageUpload}
                      className="hidden"
                      disabled={uploading}
                    />
                    {uploading ? (
                      <div className="w-6 h-6 border-2 border-slate-900 border-t-transparent rounded-full animate-spin"></div>
                    ) : (
                      <svg className="w-6 h-6 text-slate-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 4v16m8-8H4" />
                      </svg>
                    )}
                  </label>
                </div>

                {/* Remove Image Button (only if not default) */}
                {previewUrl && !previewUrl.includes('dicebear') && (
                  <button
                    onClick={handleRemoveProfileImage}
                    disabled={uploading}
                    className="px-6 py-2.5 text-sm font-medium text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-full border border-red-500/30 transition-all duration-200 mb-4"
                  >
                    Remove Photo
                  </button>
                )}

                {/* Upload Error */}
                {errors.avatar && (
                  <p className="text-red-400 text-sm text-center mb-4">{errors.avatar}</p>
                )}

                {/* Upload Tips */}
                <div className="text-center text-sm text-slate-400">
                  <p className="mb-1">Click the + button to upload a new photo</p>
                  <p>Max size: 5MB • JPG, PNG, GIF</p>
                </div>
              </div>
            </div>

            {/* Account Stats */}
            <div className="rounded-3xl bg-slate-900/80 border-2 border-emerald-500/30 p-8">
              <h3 className="text-xl font-bold text-emerald-300 mb-6">Account Information</h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Member Since</span>
                  <span className="text-slate-100 font-medium">
                    {user?.created_at ? new Date(user.created_at).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    }) : 'N/A'}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Last Updated</span>
                  <span className="text-slate-100 font-medium">
                    {user?.updated_at ? new Date(user.updated_at).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric'
                    }) : 'N/A'}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Account Status</span>
                  <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-sm font-medium">
                    Active
                  </span>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="rounded-3xl bg-slate-900/80 border-2 border-emerald-500/30 p-8">
              <h3 className="text-xl font-bold text-emerald-300 mb-6">Quick Actions</h3>
              <div className="space-y-3">
                <button
                  onClick={() => navigate('/bookings')}
                  className="w-full text-left px-4 py-3 rounded-xl bg-slate-800/50 hover:bg-slate-800 transition-all duration-200 flex items-center gap-3 group"
                >
                  <div className="w-10 h-10 rounded-full bg-emerald-500/20 flex items-center justify-center group-hover:bg-emerald-500/30 transition-all duration-200">
                    <svg className="w-5 h-5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                    </svg>
                  </div>
                  <div>
                    <p className="font-medium text-slate-100">My Bookings</p>
                    <p className="text-sm text-slate-400">View and manage your reservations</p>
                  </div>
                </button>
                
                <button
                  onClick={() => navigate('/')}
                  className="w-full text-left px-4 py-3 rounded-xl bg-slate-800/50 hover:bg-slate-800 transition-all duration-200 flex items-center gap-3 group"
                >
                  <div className="w-10 h-10 rounded-full bg-emerald-500/20 flex items-center justify-center group-hover:bg-emerald-500/30 transition-all duration-200">
                    <svg className="w-5 h-5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7" />
                    </svg>
                  </div>
                  <div>
                    <p className="font-medium text-slate-100">Book a Stay</p>
                    <p className="text-sm text-slate-400">Find and book your next getaway</p>
                  </div>
                </button>
              </div>
            </div>
          </div>

          {/* Right Column - Forms */}
          <div className="lg:col-span-2 space-y-8">
            {/* Success Message */}
            {successMessage && (
              <div className="rounded-2xl bg-emerald-500/20 border-2 border-emerald-500/40 p-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-500/30 flex items-center justify-center">
                    <svg className="w-5 h-5 text-emerald-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <p className="text-lg font-medium text-emerald-300">{successMessage}</p>
                </div>
              </div>
            )}

            {/* General Error */}
            {errors.general && (
              <div className="rounded-2xl bg-red-500/10 border-2 border-red-500/30 p-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center">
                    <svg className="w-5 h-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <p className="text-lg font-medium text-red-400">{errors.general}</p>
                </div>
              </div>
            )}

            {/* Profile Details Form */}
            <div className="rounded-3xl bg-slate-900/80 border-2 border-emerald-500/30 p-8">
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-2xl font-bold text-emerald-300">Personal Information</h2>
                <div className="flex items-center gap-2 text-slate-400">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span className="text-sm">All fields are required</span>
                </div>
              </div>

              <form onSubmit={handleSaveProfile} className="space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                  {/* First Name */}
                  <div className="flex flex-col">
                    <label className="mb-3 font-semibold text-emerald-200 text-base">
                      First Name
                    </label>
                    <input
                      type="text"
                      name="firstName"
                      value={formData.firstName}
                      onChange={handleInputChange}
                      className={`rounded-xl border-2 ${errors.firstName ? 'border-red-500/50' : 'border-emerald-500/40'} bg-slate-900/80 px-4 py-3.5 text-lg text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all duration-200 hover:border-emerald-500/60`}
                      placeholder="Enter your first name"
                    />
                    {errors.firstName && (
                      <p className="mt-2 text-red-400 text-sm flex items-center gap-2">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        {errors.firstName}
                      </p>
                    )}
                  </div>

                  {/* Last Name */}
                  <div className="flex flex-col">
                    <label className="mb-3 font-semibold text-emerald-200 text-base">
                      Last Name
                    </label>
                    <input
                      type="text"
                      name="lastName"
                      value={formData.lastName}
                      onChange={handleInputChange}
                      className={`rounded-xl border-2 ${errors.lastName ? 'border-red-500/50' : 'border-emerald-500/40'} bg-slate-900/80 px-4 py-3.5 text-lg text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all duration-200 hover:border-emerald-500/60`}
                      placeholder="Enter your last name"
                    />
                    {errors.lastName && (
                      <p className="mt-2 text-red-400 text-sm flex items-center gap-2">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        {errors.lastName}
                      </p>
                    )}
                  </div>
                </div>

                {/* Email */}
                <div className="flex flex-col">
                  <label className="mb-3 font-semibold text-emerald-200 text-base">
                    Email Address
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    className={`rounded-xl border-2 ${errors.email ? 'border-red-500/50' : 'border-emerald-500/40'} bg-slate-900/80 px-4 py-3.5 text-lg text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all duration-200 hover:border-emerald-500/60`}
                    placeholder="your.email@example.com"
                  />
                  {errors.email && (
                    <p className="mt-2 text-red-400 text-sm flex items-center gap-2">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      {errors.email}
                    </p>
                  )}
                </div>

                {/* Phone */}
                <div className="flex flex-col">
                  <label className="mb-3 font-semibold text-emerald-200 text-base">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                    className={`rounded-xl border-2 ${errors.phone ? 'border-red-500/50' : 'border-emerald-500/40'} bg-slate-900/80 px-4 py-3.5 text-lg text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all duration-200 hover:border-emerald-500/60`}
                    placeholder="+94 77 123 4567"
                  />
                  {errors.phone && (
                    <p className="mt-2 text-red-400 text-sm flex items-center gap-2">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      {errors.phone}
                    </p>
                  )}
                </div>

                {/* Newsletter */}
                <div className="flex items-center gap-4 p-4 rounded-xl bg-slate-800/50 border border-emerald-500/20">
                  <input
                    type="checkbox"
                    id="newsletter"
                    name="newsletter"
                    checked={formData.newsletter}
                    onChange={handleInputChange}
                    className="w-5 h-5 rounded border-2 border-emerald-500/50 bg-slate-900 text-emerald-500 focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 focus:ring-offset-slate-900 cursor-pointer"
                  />
                  <label htmlFor="newsletter" className="cursor-pointer">
                    <p className="font-medium text-slate-100">Subscribe to Newsletter</p>
                    <p className="text-sm text-slate-400 mt-1">
                      Receive updates on special offers, new experiences, and travel tips
                    </p>
                  </label>
                </div>

                {/* Save Button */}
                <div className="pt-4">
                  <button
                    type="submit"
                    disabled={saving}
                    className="w-full rounded-2xl bg-gradient-to-r from-emerald-500 to-emerald-600 px-6 py-4 text-lg font-bold text-slate-900 hover:from-emerald-400 hover:to-emerald-500 transition-all duration-300 transform hover:scale-105 shadow-2xl shadow-emerald-500/30 hover:shadow-3xl hover:shadow-emerald-500/40 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                  >
                    {saving ? (
                      <div className="flex items-center justify-center gap-3">
                        <div className="w-5 h-5 border-2 border-slate-900 border-t-transparent rounded-full animate-spin"></div>
                        <span>Saving Changes...</span>
                      </div>
                    ) : (
                      'Save Profile Changes'
                    )}
                  </button>
                </div>
              </form>
            </div>

            {/* Change Password Form */}
            <div className="rounded-3xl bg-slate-900/80 border-2 border-emerald-500/30 p-8">
              <h2 className="text-2xl font-bold text-emerald-300 mb-8">Change Password</h2>

              {/* Password Success Message */}
              {passwordSuccess && (
                <div className="rounded-xl bg-emerald-500/20 border border-emerald-500/40 p-4 mb-6">
                  <div className="flex items-center gap-3">
                    <svg className="w-5 h-5 text-emerald-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <p className="font-medium text-emerald-300">{passwordSuccess}</p>
                  </div>
                </div>
              )}

              {/* Password General Error */}
              {passwordErrors.general && (
                <div className="rounded-xl bg-red-500/10 border border-red-500/30 p-4 mb-6">
                  <div className="flex items-center gap-3">
                    <svg className="w-5 h-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <p className="font-medium text-red-400">{passwordErrors.general}</p>
                  </div>
                </div>
              )}

              <form onSubmit={handleChangePassword} className="space-y-6">
                {/* Current Password */}
                <div className="flex flex-col">
                  <label className="mb-3 font-semibold text-emerald-200 text-base">
                    Current Password
                  </label>
                  <input
                    type="password"
                    name="currentPassword"
                    value={passwordData.currentPassword}
                    onChange={handlePasswordChange}
                    className={`rounded-xl border-2 ${passwordErrors.currentPassword ? 'border-red-500/50' : 'border-emerald-500/40'} bg-slate-900/80 px-4 py-3.5 text-lg text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all duration-200 hover:border-emerald-500/60`}
                    placeholder="Enter current password"
                  />
                  {passwordErrors.currentPassword && (
                    <p className="mt-2 text-red-400 text-sm flex items-center gap-2">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      {passwordErrors.currentPassword}
                    </p>
                  )}
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  {/* New Password */}
                  <div className="flex flex-col">
                    <label className="mb-3 font-semibold text-emerald-200 text-base">
                      New Password
                    </label>
                    <input
                      type="password"
                      name="newPassword"
                      value={passwordData.newPassword}
                      onChange={handlePasswordChange}
                      className={`rounded-xl border-2 ${passwordErrors.newPassword ? 'border-red-500/50' : 'border-emerald-500/40'} bg-slate-900/80 px-4 py-3.5 text-lg text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all duration-200 hover:border-emerald-500/60`}
                      placeholder="At least 8 characters"
                    />
                    {passwordErrors.newPassword && (
                      <p className="mt-2 text-red-400 text-sm flex items-center gap-2">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        {passwordErrors.newPassword}
                      </p>
                    )}
                  </div>

                  {/* Confirm Password */}
                  <div className="flex flex-col">
                    <label className="mb-3 font-semibold text-emerald-200 text-base">
                      Confirm New Password
                    </label>
                    <input
                      type="password"
                      name="confirmPassword"
                      value={passwordData.confirmPassword}
                      onChange={handlePasswordChange}
                      className={`rounded-xl border-2 ${passwordErrors.confirmPassword ? 'border-red-500/50' : 'border-emerald-500/40'} bg-slate-900/80 px-4 py-3.5 text-lg text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all duration-200 hover:border-emerald-500/60`}
                      placeholder="Re-enter new password"
                    />
                    {passwordErrors.confirmPassword && (
                      <p className="mt-2 text-red-400 text-sm flex items-center gap-2">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        {passwordErrors.confirmPassword}
                      </p>
                    )}
                  </div>
                </div>

                {/* Password Requirements */}
                <div className="rounded-xl bg-slate-800/50 p-4 border border-emerald-500/20">
                  <p className="font-medium text-slate-300 mb-2">Password Requirements:</p>
                  <ul className="space-y-1 text-sm text-slate-400">
                    <li className="flex items-center gap-2">
                      <div className={`w-1.5 h-1.5 rounded-full ${passwordData.newPassword.length >= 8 ? 'bg-emerald-500' : 'bg-slate-600'}`}></div>
                      At least 8 characters long
                    </li>
                    <li className="flex items-center gap-2">
                      <div className={`w-1.5 h-1.5 rounded-full ${/[A-Z]/.test(passwordData.newPassword) ? 'bg-emerald-500' : 'bg-slate-600'}`}></div>
                      At least one uppercase letter
                    </li>
                    <li className="flex items-center gap-2">
                      <div className={`w-1.5 h-1.5 rounded-full ${/[a-z]/.test(passwordData.newPassword) ? 'bg-emerald-500' : 'bg-slate-600'}`}></div>
                      At least one lowercase letter
                    </li>
                    <li className="flex items-center gap-2">
                      <div className={`w-1.5 h-1.5 rounded-full ${/\d/.test(passwordData.newPassword) ? 'bg-emerald-500' : 'bg-slate-600'}`}></div>
                      At least one number
                    </li>
                  </ul>
                </div>

                {/* Update Password Button */}
                <div className="pt-4">
                  <button
                    type="submit"
                    disabled={saving}
                    className="w-full rounded-2xl bg-gradient-to-r from-slate-800 to-slate-900 px-6 py-4 text-lg font-bold text-slate-100 border-2 border-emerald-500/40 hover:border-emerald-500 hover:bg-slate-800/50 transition-all duration-300 transform hover:scale-105 shadow-xl shadow-emerald-500/10 hover:shadow-2xl hover:shadow-emerald-500/20 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                  >
                    {saving ? (
                      <div className="flex items-center justify-center gap-3">
                        <div className="w-5 h-5 border-2 border-slate-100 border-t-transparent rounded-full animate-spin"></div>
                        <span>Updating Password...</span>
                      </div>
                    ) : (
                      'Update Password'
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Profile;