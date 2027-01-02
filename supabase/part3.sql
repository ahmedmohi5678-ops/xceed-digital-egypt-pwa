create or replace function public.admin_import_employees(p_token text, p_rows jsonb, p_mode text)
returns int
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  r jsonb;
  v_cnt int := 0;
begin
  perform public._require_admin(p_token, 'employees');
  if p_mode = 'replace' then
    delete from public.employees;
  end if;
  for r in select * from jsonb_array_elements(p_rows) loop
    if trim(coalesce(r->>'username', '')) <> '' and trim(coalesce(r->>'empId', '')) <> '' then
      insert into public.employees (username, emp_id, full_name, department, active)
      values (trim(r->>'username'), trim(r->>'empId'), coalesce(nullif(trim(r->>'name'), ''), trim(r->>'username')), coalesce(nullif(trim(r->>'department'), ''), 'عام'), true)
      on conflict (lower(username)) do update set
        emp_id = excluded.emp_id,
        full_name = excluded.full_name,
        department = excluded.department,
        active = true;
      v_cnt := v_cnt + 1;
    end if;
  end loop;
  return v_cnt;
end;
$$;

create or replace function public.admin_toggle_employee(p_token text, p_id text)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  perform public._require_admin(p_token, 'employees');
  update public.employees set active = not active where id = p_id;
end;
$$;

create or replace function public.admin_delete_employee(p_token text, p_id text)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  perform public._require_admin(p_token, 'employees');
  delete from public.employees where id = p_id;
end;
$$;

-- 10. إدارة المسؤولين وكلمات المرور
create or replace function public.admin_change_own_password(p_token text, p_current text, p_new text)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_adm public.admins;
begin
  v_adm := public._require_admin(p_token, null);
  if v_adm.password_hash <> crypt(p_current, v_adm.password_hash) then
    raise exception 'كلمة المرور الحالية غير صحيحة';
  end if;
  if length(trim(p_new)) < 4 then
    raise exception 'كلمة المرور الجديدة يجب أن تكون 4 أحرف على الأقل';
  end if;
  update public.admins set password_hash = crypt(trim(p_new), gen_salt('bf')), password_changed = true where id = v_adm.id;
end;
$$;

create or replace function public.admin_save_admin(
  p_token text, p_id text, p_name text, p_username text, p_password text,
  p_can_videos boolean, p_can_tabs boolean, p_can_employees boolean, p_can_admins boolean
)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_target public.admins;
begin
  perform public._require_admin(p_token, 'admins');
  if p_id is not null and p_id <> '' then
    select * into v_target from public.admins where id = p_id;
    if not found then raise exception 'المسؤول غير موجود'; end if;
    update public.admins set
      name = trim(p_name),
      username = trim(p_username),
      password_hash = case when coalesce(trim(p_password), '') <> '' then crypt(trim(p_password), gen_salt('bf')) else password_hash end,
      password_changed = case when coalesce(trim(p_password), '') <> '' then true else password_changed end,
      can_videos = case when is_super then true else coalesce(p_can_videos, false) end,
      can_tabs = case when is_super then true else coalesce(p_can_tabs, false) end,
      can_employees = case when is_super then true else coalesce(p_can_employees, false) end,
      can_admins = case when is_super then true else coalesce(p_can_admins, false) end
    where id = p_id;
  else
    if length(trim(coalesce(p_password, ''))) < 4 then raise exception 'كلمة المرور يجب أن تكون 4 أحرف على الأقل'; end if;
    insert into public.admins (name, username, password_hash, password_changed, is_super, active, can_videos, can_tabs, can_employees, can_admins)
    values (trim(p_name), trim(p_username), crypt(trim(p_password), gen_salt('bf')), true, false, true, coalesce(p_can_videos, true), coalesce(p_can_tabs, true), coalesce(p_can_employees, false), coalesce(p_can_admins, false));
  end if;
end;
$$;

create or replace function public.admin_toggle_admin(p_token text, p_id text)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  perform public._require_admin(p_token, 'admins');
  update public.admins set active = not active where id = p_id and is_super = false;
end;
$$;

create or replace function public.admin_delete_admin(p_token text, p_id text)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  perform public._require_admin(p_token, 'admins');
  delete from public.admins where id = p_id and is_super = false;
end;
$$;

-- 11. بيانات مبدئية (غيّر باسورد admin بعد أول دخول!)
insert into public.admins (id, name, username, password_hash, password_changed, is_super, active, can_videos, can_tabs, can_employees, can_admins)
values ('adm_super', 'المسؤول الرئيسي', 'admin', crypt('123456', gen_salt('bf')), false, true, true, true, true, true, true)
on conflict (id) do nothing;

insert into public.ministries (id, title, description, color, sort_order) values
  ('tab_tamween', 'خدمات التموين', 'شروحات بطاقة التموين وكل الخدمات الفرعية', 'blue', 1),
  ('tab_tawtheeq', 'خدمات التوثيق', 'توكيلات الشهر العقاري والإلغاء', 'teal', 2),
  ('tab_traffic', 'خدمات المرور', 'تجديد الرخص والاستعلام عن المخالفات', 'gold', 3),
  ('tab_general', 'تدريب وسياسات عامة', 'التأهيل وسرية البيانات والجودة', 'navy', 4)
on conflict (id) do nothing;

insert into public.sub_services (ministry_id, title) values
  ('tab_tamween', 'بدل فاقد بطاقة تموين'),
  ('tab_tamween', 'إضافة المواليد'),
  ('tab_tamween', 'فصل اجتماعي'),
  ('tab_tawtheeq', 'توكيل رسمي عام'),
  ('tab_tawtheeq', 'إلغاء توكيل'),
  ('tab_traffic', 'تجديد رخصة مركبة'),
  ('tab_traffic', 'الاستعلام عن المخالفات'),
  ('tab_general', 'سرية البيانات والجودة')
on conflict (ministry_id, title) do nothing;

-- منح صلاحية تنفيذ الـ RPC للمفتاح العام (anon)
grant execute on function public.employee_login(text, text) to anon, authenticated;
grant execute on function public.admin_login(text, text) to anon, authenticated;
grant execute on function public.logout_session(text) to anon, authenticated;
grant execute on function public.get_app_data(text) to anon, authenticated;
grant execute on function public.save_watch_progress(text, text, int, int, boolean) to anon, authenticated;
grant execute on function public.admin_save_ministry(text, text, text, text, text) to anon, authenticated;
grant execute on function public.admin_delete_ministry(text, text) to anon, authenticated;
grant execute on function public.admin_reorder_ministries(text, text[]) to anon, authenticated;
grant execute on function public.admin_save_sub_service(text, text, text, text) to anon, authenticated;
grant execute on function public.admin_delete_sub_service(text, text, text) to anon, authenticated;
grant execute on function public.admin_save_video(text, text, text, text, text, text, int, boolean, boolean) to anon, authenticated;
grant execute on function public.admin_toggle_video(text, text) to anon, authenticated;
grant execute on function public.admin_delete_video(text, text) to anon, authenticated;
grant execute on function public.admin_import_employees(text, jsonb, text) to anon, authenticated;
grant execute on function public.admin_toggle_employee(text, text) to anon, authenticated;
grant execute on function public.admin_delete_employee(text, text) to anon, authenticated;
grant execute on function public.admin_change_own_password(text, text, text) to anon, authenticated;
grant execute on function public.admin_save_admin(text, text, text, text, text, boolean, boolean, boolean, boolean) to anon, authenticated;
grant execute on function public.admin_toggle_admin(text, text) to anon, authenticated;
grant execute on function public.admin_delete_admin(text, text) to anon, authenticated;
