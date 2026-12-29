-- ============================================================================
-- Xceed × مصر الرقمية — منصة الفيديوهات التدريبية
-- Supabase SQL Schema + Secure RPC Functions + RLS
-- الصق هذا الملف بالكامل داخل Supabase → SQL Editor → Run
-- ============================================================================

create extension if not exists pgcrypto;

-- 1. الجداول الأساسية
create table if not exists public.ministries (
  id text primary key default ('tab_' || extract(epoch from now())::bigint::text || '_' || substr(md5(random()::text), 1, 5)),
  title text not null,
  description text default '',
  color text not null default 'blue',
  sort_order int not null default 1,
  created_at timestamptz not null default now()
);

create table if not exists public.sub_services (
  id text primary key default ('sub_' || extract(epoch from now())::bigint::text || '_' || substr(md5(random()::text), 1, 5)),
  ministry_id text not null references public.ministries(id) on delete cascade,
  title text not null,
  created_at timestamptz not null default now(),
  unique (ministry_id, title)
);

create table if not exists public.employees (
  id text primary key default ('emp_' || extract(epoch from now())::bigint::text || '_' || substr(md5(random()::text), 1, 5)),
  username text not null unique,
  emp_id text not null,
  full_name text not null,
  department text not null default 'عام',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create unique index if not exists idx_employees_username_lower on public.employees (lower(username));

create table if not exists public.admins (
  id text primary key default ('adm_' || extract(epoch from now())::bigint::text || '_' || substr(md5(random()::text), 1, 5)),
  name text not null,
  username text not null unique,
  password_hash text not null,
  password_changed boolean not null default false,
  is_super boolean not null default false,
  active boolean not null default true,
  can_videos boolean not null default true,
  can_tabs boolean not null default true,
  can_employees boolean not null default false,
  can_admins boolean not null default false,
  created_at timestamptz not null default now()
);

create unique index if not exists idx_admins_username_lower on public.admins (lower(username));

create table if not exists public.videos (
  id text primary key default ('vid_' || extract(epoch from now())::bigint::text || '_' || substr(md5(random()::text), 1, 5)),
  ministry_id text not null references public.ministries(id) on delete cascade,
  group_name text not null default '',
  title text not null,
  description text not null default '',
  external_url text not null default '',
  duration_sec int not null default 180,
  uploader_name text not null default 'المسؤول',
  required boolean not null default false,
  published boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.watch_progress (
  id text primary key default ('prg_' || substr(md5(random()::text), 1, 12)),
  employee_id text not null references public.employees(id) on delete cascade,
  video_id text not null references public.videos(id) on delete cascade,
  percent int not null default 0,
  completed boolean not null default false,
  last_pos int not null default 0,
  updated_at timestamptz not null default now(),
  unique (employee_id, video_id)
);

create table if not exists public.app_sessions (
  token text primary key,
  actor_type text not null check (actor_type in ('employee', 'admin')),
  actor_id text not null,
  expires_at timestamptz not null default (now() + interval '30 days'),
  created_at timestamptz not null default now()
);

-- 2. تفعيل RLS على كل الجداول (مفيش وصول مباشر بدون RPC مصدّق)
alter table public.ministries enable row level security;
alter table public.sub_services enable row level security;
alter table public.employees enable row level security;
alter table public.admins enable row level security;
alter table public.videos enable row level security;
alter table public.watch_progress enable row level security;
alter table public.app_sessions enable row level security;

-- 3. دالة داخلية للتحقق من الجلسة
create or replace function public._require_session(p_token text)
returns public.app_sessions
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_sess public.app_sessions;
begin
  select * into v_sess
  from public.app_sessions
  where token = p_token and expires_at > now();
  if not found then
    raise exception 'انتهت الجلسة — يرجى تسجيل الدخول مرة أخرى';
  end if;
  return v_sess;
end;
$$;

create or replace function public._require_admin(p_token text, p_perm text default null)
returns public.admins
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_sess public.app_sessions;
  v_adm public.admins;
begin
  v_sess := public._require_session(p_token);
  if v_sess.actor_type <> 'admin' then
    raise exception 'غير مصرح لك بهذا الإجراء';
  end if;
  select * into v_adm from public.admins where id = v_sess.actor_id and active = true;
  if not found then
    raise exception 'حساب المسؤول غير نشط';
  end if;
  if p_perm is not null and not v_adm.is_super then
    if (p_perm = 'videos' and not v_adm.can_videos)
       or (p_perm = 'tabs' and not v_adm.can_tabs)
       or (p_perm = 'employees' and not v_adm.can_employees)
       or (p_perm = 'admins' and not v_adm.can_admins) then
      raise exception 'ليس لديك صلاحية تنفيذ هذا الإجراء';
    end if;
  end if;
  return v_adm;
end;
$$;

-- 4. تسجيل الدخول والخروج
create or replace function public.employee_login(p_username text, p_emp_id text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_emp public.employees;
  v_tok text;
begin
  select * into v_emp
  from public.employees
  where lower(trim(username)) = lower(trim(p_username))
    and trim(emp_id) = trim(p_emp_id);

  if not found then
    raise exception 'عفواً، الـ Perm أو الـ ID غير صحيح — تأكد من البيانات أو تواصل مع المسؤول.';
  end if;
  if not v_emp.active then
    raise exception 'حسابك موقوف حالياً — يرجى التواصل مع المسؤول لتفعيله.';
  end if;

  v_tok := encode(gen_random_bytes(24), 'hex');
  insert into public.app_sessions (token, actor_type, actor_id)
  values (v_tok, 'employee', v_emp.id);

  return jsonb_build_object(
    'token', v_tok,
    'type', 'employee',
    'user', jsonb_build_object(
      'id', v_emp.id,
      'username', v_emp.username,
      'empId', v_emp.emp_id,
      'name', v_emp.full_name,
      'department', v_emp.department,
      'active', v_emp.active
    )
  );
end;
$$;

create or replace function public.admin_login(p_username text, p_password text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_adm public.admins;
  v_tok text;
begin
  select * into v_adm
  from public.admins
  where lower(trim(username)) = lower(trim(p_username));

  if not found or v_adm.password_hash <> crypt(p_password, v_adm.password_hash) then
    raise exception 'اسم مستخدم المسؤول أو كلمة المرور غير صحيحة.';
  end if;
  if not v_adm.active then
    raise exception 'تم تعطيل حساب المسؤول هذا.';
  end if;

  v_tok := encode(gen_random_bytes(24), 'hex');
  insert into public.app_sessions (token, actor_type, actor_id)
  values (v_tok, 'admin', v_adm.id);

  return jsonb_build_object(
    'token', v_tok,
    'type', 'admin',
    'user', jsonb_build_object(
      'id', v_adm.id,
      'name', v_adm.name,
      'username', v_adm.username,
      'isSuper', v_adm.is_super,
      'passwordChanged', v_adm.password_changed,
      'active', v_adm.active,
      'permissions', jsonb_build_object(
        'videos', v_adm.can_videos,
        'tabs', v_adm.can_tabs,
        'employees', v_adm.can_employees,
        'admins', v_adm.can_admins
      )
    )
  );
end;
$$;

create or replace function public.logout_session(p_token text)
returns void
language sql
security definer
set search_path = public, extensions
as $$
  delete from public.app_sessions where token = p_token;
$$;

-- 5. جلب البيانات الكاملة للجلسة الحالية
create or replace function public.get_app_data(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_sess public.app_sessions;
  v_is_admin boolean;
  v_tabs jsonb;
  v_videos jsonb;
  v_progress jsonb := '{}'::jsonb;
  v_employees jsonb := '[]'::jsonb;
  v_admins jsonb := '[]'::jsonb;
  v_adm public.admins;
  v_emp public.employees;
  v_user jsonb;
begin
  v_sess := public._require_session(p_token);
  v_is_admin := (v_sess.actor_type = 'admin');

  if v_is_admin then
    select * into v_adm from public.admins where id = v_sess.actor_id and active = true;
    if not found then raise exception 'حساب المسؤول غير نشط'; end if;
    v_user := jsonb_build_object(
      'id', v_adm.id, 'name', v_adm.name, 'username', v_adm.username,
      'isSuper', v_adm.is_super, 'passwordChanged', v_adm.password_changed, 'active', v_adm.active,
      'permissions', jsonb_build_object('videos', v_adm.can_videos, 'tabs', v_adm.can_tabs, 'employees', v_adm.can_employees, 'admins', v_adm.can_admins)
    );
  else
    select * into v_emp from public.employees where id = v_sess.actor_id and active = true;
    if not found then raise exception 'حساب الموظف غير نشط'; end if;
    v_user := jsonb_build_object('id', v_emp.id, 'username', v_emp.username, 'empId', v_emp.emp_id, 'name', v_emp.full_name, 'department', v_emp.department, 'active', v_emp.active);
  end if;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id', m.id,
      'title', m.title,
      'description', m.description,
      'color', m.color,
      'order', m.sort_order,
      'groups', coalesce((select jsonb_agg(s.title order by s.created_at) from public.sub_services s where s.ministry_id = m.id), '[]'::jsonb)
    ) order by m.sort_order, m.created_at
  ), '[]'::jsonb) into v_tabs
  from public.ministries m;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id', v.id,
      'tabId', v.ministry_id,
      'groupName', v.group_name,
      'title', v.title,
      'description', v.description,
      'externalUrl', v.external_url,
      'durationSec', v.duration_sec,
      'uploader', v.uploader_name,
      'createdAt', to_char(v.created_at, 'YYYY-MM-DD'),
      'required', v.required,
      'published', v.published
    ) order by v.created_at desc
  ), '[]'::jsonb) into v_videos
  from public.videos v
  where v_is_admin or v.published = true;

  if not v_is_admin then
    select coalesce(jsonb_object_agg(
      wp.video_id,
      jsonb_build_object('percent', wp.percent, 'completed', wp.completed, 'lastPos', wp.last_pos)
    ), '{}'::jsonb) into v_progress
    from public.watch_progress wp
    where wp.employee_id = v_sess.actor_id;
  end if;

  if v_is_admin and (v_adm.is_super or v_adm.can_employees) then
    select coalesce(jsonb_agg(
      jsonb_build_object(
        'id', e.id, 'username', e.username, 'empId', e.emp_id,
        'name', e.full_name, 'department', e.department, 'active', e.active,
        'completedCount', (select count(*) from public.watch_progress wp where wp.employee_id = e.id and wp.completed = true)
      ) order by e.created_at desc
    ), '[]'::jsonb) into v_employees
    from public.employees e;
  end if;

  if v_is_admin and (v_adm.is_super or v_adm.can_admins) then
    select coalesce(jsonb_agg(
      jsonb_build_object(
        'id', a.id, 'name', a.name, 'username', a.username,
        'isSuper', a.is_super, 'passwordChanged', a.password_changed, 'active', a.active,
        'permissions', jsonb_build_object('videos', a.can_videos, 'tabs', a.can_tabs, 'employees', a.can_employees, 'admins', a.can_admins)
      ) order by a.is_super desc, a.created_at asc
    ), '[]'::jsonb) into v_admins
    from public.admins a;
  end if;

  return jsonb_build_object(
    'type', v_sess.actor_type,
    'user', v_user,
    'tabs', v_tabs,
    'videos', v_videos,
    'progress', v_progress,
    'employees', v_employees,
    'admins', v_admins
  );
end;
$$;

-- 6. حفظ تقدم مشاهدة الموظف
create or replace function public.save_watch_progress(p_token text, p_video_id text, p_last_pos int, p_duration_sec int, p_completed boolean default false)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_sess public.app_sessions;
  v_pct int;
begin
  v_sess := public._require_session(p_token);
  if v_sess.actor_type <> 'employee' then return; end if;
  v_pct := case when p_completed then 100 else least(100, greatest(0, round((p_last_pos::numeric / greatest(1, p_duration_sec)) * 100)::int)) end;
  insert into public.watch_progress (employee_id, video_id, percent, completed, last_pos, updated_at)
  values (v_sess.actor_id, p_video_id, case when v_pct >= 90 or p_completed then 100 else v_pct end, (v_pct >= 90 or p_completed), greatest(0, p_last_pos), now())
  on conflict (employee_id, video_id) do update set
    percent = greatest(public.watch_progress.percent, excluded.percent),
    completed = public.watch_progress.completed or excluded.completed,
    last_pos = excluded.last_pos,
    updated_at = now();
end;
$$;

-- 7. إدارة الوزارات والخدمات الفرعية
create or replace function public.admin_save_ministry(p_token text, p_id text, p_title text, p_description text, p_color text)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_id text;
  v_max int;
begin
  perform public._require_admin(p_token, 'tabs');
  if p_id is not null and p_id <> '' then
    update public.ministries set title = trim(p_title), description = coalesce(trim(p_description), ''), color = coalesce(nullif(p_color, ''), 'blue') where id = p_id;
    return p_id;
  end if;
  select coalesce(max(sort_order), 0) + 1 into v_max from public.ministries;
  insert into public.ministries (title, description, color, sort_order) values (trim(p_title), coalesce(trim(p_description), ''), coalesce(nullif(p_color, ''), 'blue'), v_max) returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.admin_delete_ministry(p_token text, p_id text)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_cnt int;
  v_fallback text;
begin
  perform public._require_admin(p_token, 'tabs');
  select count(*) into v_cnt from public.ministries;
  if v_cnt <= 1 then raise exception 'لا يمكن حذف آخر وزارة'; end if;
  select id into v_fallback from public.ministries where id <> p_id order by sort_order limit 1;
  update public.videos set ministry_id = v_fallback where ministry_id = p_id;
  delete from public.ministries where id = p_id;
end;
$$;

create or replace function public.admin_reorder_ministries(p_token text, p_ids text[])
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  i int;
begin
  perform public._require_admin(p_token, 'tabs');
  for i in 1..coalesce(array_length(p_ids, 1), 0) loop
    update public.ministries set sort_order = i where id = p_ids[i];
  end loop;
end;
$$;

create or replace function public.admin_save_sub_service(p_token text, p_ministry_id text, p_old_title text, p_new_title text)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  perform public._require_admin(p_token, 'tabs');
  if p_old_title is not null and p_old_title <> '' then
    update public.sub_services set title = trim(p_new_title) where ministry_id = p_ministry_id and title = p_old_title;
    update public.videos set group_name = trim(p_new_title) where ministry_id = p_ministry_id and group_name = p_old_title;
  else
    insert into public.sub_services (ministry_id, title) values (p_ministry_id, trim(p_new_title)) on conflict (ministry_id, title) do nothing;
  end if;
end;
$$;

create or replace function public.admin_delete_sub_service(p_token text, p_ministry_id text, p_title text)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  perform public._require_admin(p_token, 'tabs');
  delete from public.sub_services where ministry_id = p_ministry_id and title = p_title;
  update public.videos set group_name = '' where ministry_id = p_ministry_id and group_name = p_title;
end;
$$;

-- 8. إدارة الفيديوهات
create or replace function public.admin_save_video(
  p_token text, p_ministry_id text, p_group_name text, p_title text, p_description text,
  p_external_url text, p_duration_sec int, p_required boolean, p_published boolean
)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_adm public.admins;
  v_id text;
begin
  v_adm := public._require_admin(p_token, 'videos');
  if trim(coalesce(p_group_name, '')) <> '' then
    insert into public.sub_services (ministry_id, title) values (p_ministry_id, trim(p_group_name)) on conflict (ministry_id, title) do nothing;
  end if;
  insert into public.videos (ministry_id, group_name, title, description, external_url, duration_sec, uploader_name, required, published)
  values (p_ministry_id, trim(coalesce(p_group_name, '')), trim(p_title), coalesce(trim(p_description), ''), trim(coalesce(p_external_url, '')), greatest(10, coalesce(p_duration_sec, 180)), v_adm.name, coalesce(p_required, false), coalesce(p_published, true))
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.admin_toggle_video(p_token text, p_id text)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  perform public._require_admin(p_token, 'videos');
  update public.videos set published = not published where id = p_id;
end;
$$;

create or replace function public.admin_delete_video(p_token text, p_id text)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  perform public._require_admin(p_token, 'videos');
  delete from public.videos where id = p_id;
end;
$$;

-- 9. استيراد وإدارة الموظفين (Excel)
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
