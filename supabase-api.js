// Pure-fetch Supabase RPC client (no external CDN needed)
(function () {
  'use strict';

  const cfg = window.APP_CONFIG || {};
  const baseUrl = String(cfg.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const anonKey = String(cfg.SUPABASE_ANON_KEY || '').trim();
  const isEnabled = Boolean(baseUrl && anonKey && /^https:\/\//i.test(baseUrl));

  async function rpc(fnName, params = {}) {
    if (!isEnabled) throw new Error('Supabase غير مُعد بعد في config.js');
    const res = await fetch(`${baseUrl}/rest/v1/rpc/${fnName}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`
      },
      body: JSON.stringify(params)
    });
    const text = await res.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch (_) { data = null; }
    if (!res.ok) {
      const msg = (data && (data.message || data.error_description || data.hint)) || `تعذر الاتصال بالسيرفر (${res.status})`;
      throw new Error(msg);
    }
    return data;
  }

  window.CloudAPI = {
    enabled: isEnabled,
    employeeLogin: (username, empId) => rpc('employee_login', { p_username: username, p_emp_id: empId }),
    adminLogin: (username, password) => rpc('admin_login', { p_username: username, p_password: password }),
    logout: (token) => rpc('logout_session', { p_token: token }),
    getAppData: (token) => rpc('get_app_data', { p_token: token }),
    saveProgress: (token, videoId, lastPos, durationSec, completed) =>
      rpc('save_watch_progress', { p_token: token, p_video_id: videoId, p_last_pos: lastPos, p_duration_sec: durationSec, p_completed: completed }),
    saveMinistry: (token, id, title, description, color) =>
      rpc('admin_save_ministry', { p_token: token, p_id: id || null, p_title: title, p_description: description || '', p_color: color || 'blue' }),
    deleteMinistry: (token, id) => rpc('admin_delete_ministry', { p_token: token, p_id: id }),
    reorderMinistries: (token, ids) => rpc('admin_reorder_ministries', { p_token: token, p_ids: ids }),
    saveSubService: (token, ministryId, oldTitle, newTitle) =>
      rpc('admin_save_sub_service', { p_token: token, p_ministry_id: ministryId, p_old_title: oldTitle || null, p_new_title: newTitle }),
    deleteSubService: (token, ministryId, title) =>
      rpc('admin_delete_sub_service', { p_token: token, p_ministry_id: ministryId, p_title: title }),
    saveVideo: (token, payload) =>
      rpc('admin_save_video', {
        p_token: token,
        p_ministry_id: payload.tabId,
        p_group_name: payload.groupName || '',
        p_title: payload.title,
        p_description: payload.description || '',
        p_external_url: payload.externalUrl || '',
        p_duration_sec: payload.durationSec || 180,
        p_required: Boolean(payload.required),
        p_published: payload.published !== false
      }),
    toggleVideo: (token, id) => rpc('admin_toggle_video', { p_token: token, p_id: id }),
    deleteVideo: (token, id) => rpc('admin_delete_video', { p_token: token, p_id: id }),
    importEmployees: (token, rows, mode) =>
      rpc('admin_import_employees', { p_token: token, p_rows: rows, p_mode: mode || 'merge' }),
    toggleEmployee: (token, id) => rpc('admin_toggle_employee', { p_token: token, p_id: id }),
    deleteEmployee: (token, id) => rpc('admin_delete_employee', { p_token: token, p_id: id }),
    changeOwnPassword: (token, currentPass, newPass) =>
      rpc('admin_change_own_password', { p_token: token, p_current: currentPass, p_new: newPass }),
    saveAdmin: (token, payload) =>
      rpc('admin_save_admin', {
        p_token: token,
        p_id: payload.id || null,
        p_name: payload.name,
        p_username: payload.username,
        p_password: payload.password || '',
        p_can_videos: Boolean(payload.permissions && payload.permissions.videos),
        p_can_tabs: Boolean(payload.permissions && payload.permissions.tabs),
        p_can_employees: Boolean(payload.permissions && payload.permissions.employees),
        p_can_admins: Boolean(payload.permissions && payload.permissions.admins)
      }),
    toggleAdmin: (token, id) => rpc('admin_toggle_admin', { p_token: token, p_id: id }),
    deleteAdmin: (token, id) => rpc('admin_delete_admin', { p_token: token, p_id: id })
  };
})();
