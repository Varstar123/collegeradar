-- Small raster avatars remain private under the existing profile RLS.
alter table public.profiles add column profile_photo text
check(profile_photo is null or (length(profile_photo)<=180000 and profile_photo like 'data:image/webp;base64,%'));
