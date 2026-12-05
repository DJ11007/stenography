-- Security fix (found 5 Dec 2026): anon and authenticated had INSERT and UPDATE on every column of public.profiles,
-- and the "Users can update their own name" policy only stops changes to role / is_active / approved. So a signed-in
-- student could PATCH their own row through the REST API and set access_locked = false, validity_expires_at,
-- test_limit, can_access_*, free_*_test_limit, telegram_* ...
-- Nothing in the website writes these columns directly as a student: every change goes through security definer
-- functions (admin_set_*, mark_telegram_joined, set_profile_photo, handle_new_user), which keep working because they
-- run as the table owner. The only direct writes are the admin's approve / activate switches
-- (app/admin/students/actions.ts), still allowed by the "Admins can manage profiles" policy.
revoke insert, update on public.profiles from anon, authenticated;
grant update (full_name, phone, approved, is_active) on public.profiles to authenticated;
-- A student still cannot change approved / is_active: the own-row policy's WITH CHECK requires them unchanged.
