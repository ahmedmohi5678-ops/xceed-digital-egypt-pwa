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
