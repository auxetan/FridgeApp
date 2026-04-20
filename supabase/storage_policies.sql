-- ============================================================
-- FridgeApp — Storage RLS policies
-- Run AFTER creating the buckets (fridge-photos, recipe-images).
-- Idempotent.
--
-- Pattern: files are laid out as `<uid>/<filename>` so we scope
-- access by parsing the first folder from the object name.
-- ============================================================

-- fridge-photos (private): owner-only
DROP POLICY IF EXISTS "fridge_photos: owner read"   ON storage.objects;
DROP POLICY IF EXISTS "fridge_photos: owner write"  ON storage.objects;
DROP POLICY IF EXISTS "fridge_photos: owner update" ON storage.objects;
DROP POLICY IF EXISTS "fridge_photos: owner delete" ON storage.objects;

CREATE POLICY "fridge_photos: owner read"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'fridge-photos' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "fridge_photos: owner write"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'fridge-photos' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "fridge_photos: owner update"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'fridge-photos' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "fridge_photos: owner delete"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'fridge-photos' AND (storage.foldername(name))[1] = auth.uid()::text);

-- recipe-images (public read): authenticated write/update/delete in own folder
DROP POLICY IF EXISTS "recipe_images: owner write"  ON storage.objects;
DROP POLICY IF EXISTS "recipe_images: owner update" ON storage.objects;
DROP POLICY IF EXISTS "recipe_images: owner delete" ON storage.objects;

CREATE POLICY "recipe_images: owner write"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'recipe-images' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "recipe_images: owner update"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'recipe-images' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "recipe_images: owner delete"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'recipe-images' AND (storage.foldername(name))[1] = auth.uid()::text);
