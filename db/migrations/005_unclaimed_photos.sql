-- Unclaimed (staff-entered) profiles: photos are free/public. Backfill existing data.
-- 1. Legacy photo_key with no profile_photos row -> create approved main photo.
insert into profile_photos(profile_id, storage_key, is_main, status)
select p.id, p.photo_key, true, 'approved' from profiles p
where p.photo_key is not null
  and not exists (select 1 from profile_photos ph where ph.profile_id = p.id and ph.storage_key = p.photo_key);

-- 2. Approve any pending photos on unclaimed profiles (staff uploaded them).
update profile_photos ph set status = 'approved'
from profiles p where p.id = ph.profile_id and p.user_id is null and ph.status = 'pending';

-- 3. Ensure each profile with photos has exactly one main, and photo_key matches it.
update profile_photos ph set is_main = true
where ph.status = 'approved'
  and not exists (select 1 from profile_photos x where x.profile_id = ph.profile_id and x.is_main and x.status = 'approved')
  and ph.id = (select min(id) from profile_photos y where y.profile_id = ph.profile_id and y.status = 'approved');

update profiles p set photo_key = (
  select storage_key from profile_photos ph where ph.profile_id = p.id and ph.status = 'approved'
  order by is_main desc, id limit 1)
where p.user_id is null;
