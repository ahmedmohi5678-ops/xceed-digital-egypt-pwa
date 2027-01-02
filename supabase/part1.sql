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
