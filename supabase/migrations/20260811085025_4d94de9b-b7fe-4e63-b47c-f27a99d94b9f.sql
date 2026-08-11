
CREATE POLICY "materials read authenticated" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'materials');
CREATE POLICY "materials upload own folder" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'materials' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "materials update own folder" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'materials' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "materials delete own folder" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'materials' AND (storage.foldername(name))[1] = auth.uid()::text);
