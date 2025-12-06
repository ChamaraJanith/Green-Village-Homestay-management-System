import { useState, useRef, useEffect } from 'react';
import { imageUploadService } from '../../../backend/src/lib/services/imageUploadService.js';


function RoomImageUploader({ onImagesChange, maxImages = 5, existingImages = [] }) {
  const fileInputRef = useRef(null);
  const [images, setImages] = useState(existingImages.map((url, idx) => ({
    url,
    isNew: false,
    id: `existing-${idx}`
  })));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [adminChecked, setAdminChecked] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  // Check if user is admin
  useEffect(() => {
    const checkAdmin = async () => {
      const result = await imageUploadService.isUserAdmin();
      setIsAdmin(result);
      setAdminChecked(true);
      if (!result) {
        setError('⛔ Only administrators can upload room images');
      }
    };
    checkAdmin();
  }, []);

  const handleFileSelect = async (e) => {
    if (!adminChecked || !isAdmin) return;

    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    // Check max images limit
    if (images.length + files.length > maxImages) {
      setError(`Maximum ${maxImages} images allowed`);
      return;
    }

    try {
      setLoading(true);
      setError('');
      setUploadProgress(0);

      const uploadedImages = [];
      const totalFiles = files.length;

      for (let i = 0; i < files.length; i++) {
        const result = await imageUploadService.uploadImage(files[i]);
        uploadedImages.push({
          url: result.url,
          filename: result.filename,
          isNew: true,
          id: `new-${Date.now()}-${i}`
        });
        
        setUploadProgress(Math.round(((i + 1) / totalFiles) * 100));
      }

      const newImages = [...images, ...uploadedImages];
      setImages(newImages);
      onImagesChange(newImages.map(img => img.url));
      
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (err) {
      console.error('Upload error:', err);
      setError(err.message || 'Failed to upload images');
    } finally {
      setLoading(false);
      setUploadProgress(0);
    }
  };

  const removeImage = async (id) => {
    if (!adminChecked || !isAdmin) return;

    const image = images.find(img => img.id === id);
    if (!image) return;

    try {
      if (image.isNew && image.filename) {
        await imageUploadService.deleteImage(image.filename);
      }

      const updated = images.filter(img => img.id !== id);
      setImages(updated);
      onImagesChange(updated.map(img => img.url));
    } catch (err) {
      console.error('Error removing image:', err);
      setError('Failed to remove image');
    }
  };

  const moveImage = (index, direction) => {
    const newIndex = index + direction;
    if (newIndex < 0 || newIndex >= images.length) return;

    const updated = [...images];
    [updated[index], updated[newIndex]] = [updated[newIndex], updated[index]];
    setImages(updated);
    onImagesChange(updated.map(img => img.url));
  };

  // Show permission denied message for non-admins
  if (adminChecked && !isAdmin) {
    return (
      <div className="bg-red-500/20 border border-red-500/50 rounded-lg p-6 text-center">
        <div className="text-3xl mb-2">🔒</div>
        <h3 className="text-lg font-bold text-red-300 mb-2">Access Denied</h3>
        <p className="text-red-300">
          Only administrators can upload room images.
        </p>
        <p className="text-sm text-red-400 mt-2">
          Please contact your administrator for assistance.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Upload Area */}
      <div 
        className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
          isAdmin 
            ? 'border-emerald-500/50 hover:border-emerald-500 cursor-pointer bg-slate-800/30' 
            : 'border-slate-600/50 bg-slate-800/50 cursor-not-allowed'
        }`}
        onClick={() => isAdmin && fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*"
          onChange={handleFileSelect}
          disabled={loading || images.length >= maxImages || !isAdmin}
          className="hidden"
        />

        <div className="text-4xl mb-2">📸</div>
        <p className="text-white font-semibold mb-1">Click to upload images</p>
        <p className="text-slate-400 text-sm mb-2">or drag and drop</p>
        <p className="text-slate-500 text-xs">
          Max {maxImages} images • JPEG, PNG, WebP, GIF • Max 5MB each
        </p>
        <p className={`text-sm mt-2 font-semibold ${isAdmin ? 'text-emerald-300' : 'text-slate-400'}`}>
          {images.length}/{maxImages} uploaded
        </p>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-500/20 border border-red-500/50 rounded-lg p-3 text-red-300 text-sm">
          {error}
        </div>
      )}

      {/* Progress Bar */}
      {loading && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-300">Uploading...</span>
            <span className="text-sm font-semibold text-emerald-300">{uploadProgress}%</span>
          </div>
          <div className="w-full bg-slate-700 rounded-full h-2">
            <div
              className="bg-emerald-500 h-2 rounded-full transition-all duration-300"
              style={{ width: `${uploadProgress}%` }}
            ></div>
          </div>
        </div>
      )}

      {/* Images Grid */}
      {images.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-white font-semibold">Uploaded Images ({images.length}/{maxImages})</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {images.map((image, idx) => (
              <div key={image.id} className="relative group">
                <img
                  src={image.url}
                  alt={`Room ${idx + 1}`}
                  className="w-full h-40 object-cover rounded-lg border border-slate-700"
                  onError={(e) => {
                    e.target.src = 'https://via.placeholder.com/300x200?text=Image+Error';
                  }}
                />

                <div className="absolute top-2 right-2 bg-slate-900/80 px-2 py-1 rounded text-xs font-semibold text-white">
                  {idx === 0 ? '⭐ Featured' : `#${idx + 1}`}
                </div>

                <div className="absolute inset-0 bg-black/50 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                  {idx > 0 && (
                    <button
                      onClick={() => moveImage(idx, -1)}
                      className="p-2 bg-blue-600 hover:bg-blue-700 rounded text-white font-bold"
                      title="Move up"
                    >
                      ↑
                    </button>
                  )}
                  {idx < images.length - 1 && (
                    <button
                      onClick={() => moveImage(idx, 1)}
                      className="p-2 bg-blue-600 hover:bg-blue-700 rounded text-white font-bold"
                      title="Move down"
                    >
                      ↓
                    </button>
                  )}
                  <button
                    onClick={() => removeImage(image.id)}
                    className="p-2 bg-red-600 hover:bg-red-700 rounded text-white font-bold"
                    title="Delete"
                  >
                    ✕
                  </button>
                </div>

                {image.isNew && (
                  <div className="absolute top-2 left-2 bg-emerald-500 px-2 py-1 rounded text-xs font-semibold text-white">
                    New
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default RoomImageUploader;