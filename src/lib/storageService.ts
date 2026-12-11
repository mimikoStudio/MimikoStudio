import { isSupabaseConfigured, supabase } from './supabase';

export type PublicImageBucket = 'website-content' | 'product-images' | 'gallery-images';

/**
 * Try to upload to a specific bucket
 */
async function tryUploadToBucket(
  bucketName: string,
  filePath: string,
  file: File
): Promise<{ success: boolean; url?: string; error?: string }> {
  try {
    const { data, error } = await supabase.storage
      .from(bucketName)
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false,
        contentType: file.type,
      });

    if (error) {
      return { success: false, error: error.message };
    }

    const { data: urlData } = supabase.storage
      .from(bucketName)
      .getPublicUrl(filePath);

    return {
      success: true,
      url: urlData.publicUrl,
    };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * Upload image with automatic fallback
 * Tries: website-content → product-images → base64
 */
export async function uploadImage(
  file: File,
  folder: string,
  bucketName: PublicImageBucket = 'website-content',
  fileName?: string,
): Promise<{ success: boolean; url?: string; path?: string; error?: string; method?: string }> {
  if (!isSupabaseConfigured) {
    return { success: false, error: 'Supabase is not configured. Set its URL and public API key, then restart the app.' };
  }

  try {
    // Validate file type
    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!validTypes.includes(file.type)) {
      return { success: false, error: 'Invalid file type. Only JPG, PNG, WEBP, and GIF are allowed.' };
    }

    // Validate file size (max 5MB)
    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      return { success: false, error: 'File size must be less than 5MB.' };
    }

    // Generate file name
    const timestamp = Date.now();
    const randomString = Math.random().toString(36).substring(2, 8);
    const extension = file.name.split('.').pop();
    const finalFileName = fileName || `${timestamp}-${randomString}.${extension}`;
    const filePath = `${folder}/${finalFileName}`;

    const result = await tryUploadToBucket(bucketName, filePath, file);
    if (!result.success) return result;
    return { ...result, path: filePath, method: 'storage' };
  } catch (error: any) {
    console.error('❌ Error uploading image:', error);
    return { success: false, error: error.message || 'Upload failed' };
  }
}

/**
 * Delete image from Supabase Storage
 */
export async function deleteImage(
  path: string,
  bucketName: PublicImageBucket = 'website-content',
): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase.storage.from(bucketName).remove([path]);
    if (error) return { success: false, error: error.message };
    return { success: true };
  } catch (error: any) {
    console.error('Error deleting image:', error);
    return { success: false, error: error.message || 'Delete failed' };
  }
}

/**
 * Replace image in Supabase Storage
 */
export async function replaceImage(
  oldPath: string,
  newFile: File,
  folder: string,
  bucketName: PublicImageBucket = 'website-content',
): Promise<{ success: boolean; url?: string; path?: string; error?: string }> {
  try {
    if (oldPath) {
      const result = await deleteImage(oldPath, bucketName);
      if (!result.success) return result;
    }

    return await uploadImage(newFile, folder, bucketName);
  } catch (error: any) {
    console.error('Error replacing image:', error);
    return { success: false, error: error.message || 'Replace failed' };
  }
}

/**
 * Upload multiple images
 */
export async function uploadMultipleImages(
  files: File[],
  folder: string,
  bucketName: PublicImageBucket = 'website-content',
): Promise<Array<{ success: boolean; url?: string; path?: string; error?: string }>> {
  const results = [];
  
  for (const file of files) {
    const result = await uploadImage(file, folder, bucketName);
    results.push(result);
  }

  return results;
}

/**
 * Get storage path from URL
 */
export function getStoragePathFromUrl(url: string): string | null {
  try {
    const match = url.match(/\/storage\/v1\/object\/public\/[^/]+\/(.+)$/);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

/**
 * Validate image URL
 */
export function isValidImageUrl(url: string): boolean {
  if (!url) return false;
  
  // Check if it's a valid URL
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}
