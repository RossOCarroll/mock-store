// Product photos in the public `product-images` Supabase storage bucket.
// products.image is either a path in that bucket or, for photos in public/, a path starting with "/".
import { getSupabase } from '../lib/supabase.ts'
import { publicUrl } from '../utils/publicUrl.ts'

const BUCKET = 'product-images'
const MAX_BYTES = 5 * 1024 * 1024
const EXTENSIONS: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }

export const IMAGE_TYPES = Object.keys(EXTENSIONS).join(',')

export function getImageUrl(image: string): string {
  return image.startsWith('/') ? publicUrl(image) : getSupabase().storage.from(BUCKET).getPublicUrl(image).data.publicUrl
}

/** Uploads a photo and returns its path, to store in products.image. */
export async function uploadImage(file: File): Promise<string> {
  const extension = EXTENSIONS[file.type]
  if (!extension) throw new Error('Choose a JPEG, PNG or WebP photo.')
  if (file.size > MAX_BYTES) throw new Error('The photo must be 5 MB or smaller.')
  // A new name each time, so browsers never show an old cached photo.
  const path = `${crypto.randomUUID()}.${extension}`
  const { error } = await getSupabase().storage.from(BUCKET).upload(path, file, { cacheControl: '31536000' })
  if (error) throw new Error(`Could not upload the photo: ${error.message}`)
  return path
}

/** Best effort: a leftover file does no harm, so a failure is only logged. */
export async function removeImage(image: string | undefined): Promise<void> {
  if (!image || image.startsWith('/')) return
  const { error } = await getSupabase().storage.from(BUCKET).remove([image])
  if (error) console.error('Could not remove the old photo:', error)
}
