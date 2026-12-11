import { supabase } from '../lib/supabase';

// ============================================
// UPLOAD IMAGE TO STORAGE
// ============================================
export async function uploadProductImage(file: File, productId?: string): Promise<string | null> {
  try {
    const fileExt = file.name.split('.').pop();
    const fileName = `${productId || 'products'}/${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;

    const { data, error } = await supabase.storage
      .from('product-images')
      .upload(fileName, file, {
        cacheControl: '3600',
        upsert: false,
        contentType: file.type,
      });

    if (error) {
      console.error('Upload error:', error);
      return null;
    }

    const { data: urlData } = supabase.storage
      .from('product-images')
      .getPublicUrl(data.path);

    return urlData.publicUrl;
  } catch (err: any) {
    console.error('Upload exception:', err);
    return null;
  }
}

// ============================================
// CHECK IF BUCKETS EXIST
// ============================================
export async function checkStorageBuckets(): Promise<{ exists: boolean; missing: string[] }> {
  try {
    const { data: buckets, error } = await supabase.storage.listBuckets();
    
    if (error) {
      return { exists: false, missing: ['product-images', 'gallery-images', 'inquiry-references', 'customer-uploads'] };
    }

    const bucketNames = buckets?.map((b: any) => b.name) || [];
    const required = ['product-images', 'gallery-images', 'inquiry-references', 'customer-uploads'];
    const missing = required.filter(name => !bucketNames.includes(name));

    return { exists: missing.length === 0, missing };
  } catch {
    return { exists: false, missing: ['product-images', 'gallery-images', 'inquiry-references', 'customer-uploads'] };
  }
}
