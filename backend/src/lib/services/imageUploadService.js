import { supabase } from '../supabase';

export const imageUploadService = {
  // Check if user is admin
  async isUserAdmin() {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return false;

      // Check if user has admin role in database
      const { data, error } = await supabase
        .from('users')
        .select('role')
        .eq('id', user.id)
        .single();

      if (error) return false;
      return data?.role === 'admin';
    } catch (err) {
      console.error('Admin check error:', err);
      return false;
    }
  },

  // Upload single image (admin only)
  async uploadImage(file, bucketName = 'room-images') {
    try {
      // Check admin permission
      const isAdmin = await this.isUserAdmin();
      if (!isAdmin) {
        throw new Error('Only administrators can upload room images');
      }

      if (!file) throw new Error('No file provided');
      
      // Validate file type
      const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
      if (!validTypes.includes(file.type)) {
        throw new Error('Invalid file type. Only JPEG, PNG, WebP, and GIF allowed');
      }

      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        throw new Error('File size must be less than 5MB');
      }

      // Generate unique filename
      const timestamp = Date.now();
      const randomStr = Math.random().toString(36).substring(7);
      const filename = `${timestamp}-${randomStr}-${file.name}`;

      // Upload to Supabase Storage
      const { data, error } = await supabase.storage
        .from(bucketName)
        .upload(filename, file);

      if (error) throw error;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from(bucketName)
        .getPublicUrl(filename);

      return {
        filename,
        url: publicUrl,
        path: data.path
      };
    } catch (err) {
      console.error('Image upload error:', err);
      throw err;
    }
  },

  // Upload multiple images (admin only)
  async uploadMultipleImages(files, bucketName = 'room-images') {
    try {
      // Check admin permission
      const isAdmin = await this.isUserAdmin();
      if (!isAdmin) {
        throw new Error('Only administrators can upload room images');
      }

      const uploadedImages = [];
      
      for (const file of files) {
        const result = await this.uploadImage(file, bucketName);
        uploadedImages.push(result);
      }

      return uploadedImages;
    } catch (err) {
      console.error('Multiple image upload error:', err);
      throw err;
    }
  },

  // Delete image (admin only)
  async deleteImage(filename, bucketName = 'room-images') {
    try {
      // Check admin permission
      const isAdmin = await this.isUserAdmin();
      if (!isAdmin) {
        throw new Error('Only administrators can delete room images');
      }

      const { error } = await supabase.storage
        .from(bucketName)
        .remove([filename]);

      if (error) throw error;
      return true;
    } catch (err) {
      console.error('Image delete error:', err);
      throw err;
    }
  },

  // Delete multiple images (admin only)
  async deleteMultipleImages(filenames, bucketName = 'room-images') {
    try {
      // Check admin permission
      const isAdmin = await this.isUserAdmin();
      if (!isAdmin) {
        throw new Error('Only administrators can delete room images');
      }

      if (filenames.length === 0) return true;

      const { error } = await supabase.storage
        .from(bucketName)
        .remove(filenames);

      if (error) throw error;
      return true;
    } catch (err) {
      console.error('Multiple image delete error:', err);
      throw err;
    }
  },

  // Extract filename from URL
  extractFilenameFromUrl(url) {
    try {
      const urlParts = url.split('/');
      return urlParts[urlParts.length - 1];
    } catch (err) {
      console.error('Error extracting filename:', err);
      return null;
    }
  }
};