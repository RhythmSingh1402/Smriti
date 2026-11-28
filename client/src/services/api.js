const API_BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options
  });
  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.error || `Request failed (${res.status})`);
  }
  return json.data;
}

export const api = {
  // AI & Speech
  getAiStatus: () => request('/ai/status'),
  processText: (text, language) =>
    request('/ai/process', {
      method: 'POST',
      body: JSON.stringify({ text, language })
    }),
  transcribeAudio: async (blob, language = '') => {
    const query = language ? `?language=${encodeURIComponent(language)}` : '';
    const res = await fetch(`${API_BASE}/speech/transcribe${query}`, {
      method: 'POST',
      headers: { 'Content-Type': blob.type || 'audio/webm' },
      body: blob
    });
    return res.json();
  },

  // Memories
  getMemories: (category) =>
    request(`/memories${category ? `?category=${encodeURIComponent(category)}` : ''}`),
  searchMemories: (q) => request(`/memories/search?q=${encodeURIComponent(q)}`),
  createMemory: (data) =>
    request('/memories', { method: 'POST', body: JSON.stringify(data) }),
  updateMemory: (id, data) =>
    request(`/memories/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteMemory: (id) => request(`/memories/${id}`, { method: 'DELETE' }),

  // Calendar
  getTodaySchedule: () => request('/calendar/today'),
  getUpcomingEvents: (days = 7) => request(`/calendar/upcoming?days=${days}`),
  getDailyBriefing: () => request('/calendar/briefing'),
  createEvent: (data) =>
    request('/calendar/events', { method: 'POST', body: JSON.stringify(data) }),
  completeEvent: (id) =>
    request(`/calendar/events/${id}/complete`, { method: 'PUT' }),
  cancelEvent: (id) =>
    request(`/calendar/events/${id}`, { method: 'DELETE' }),

  // Reminders
  getPendingReminders: () => request('/reminders/pending'),
  getUpcomingReminders: () => request('/reminders/upcoming'),
  createReminder: (data) =>
    request('/reminders', { method: 'POST', body: JSON.stringify(data) }),
  acknowledgeReminder: (id) =>
    request(`/reminders/${id}/acknowledge`, { method: 'PUT' }),
  snoozeReminder: (id, minutes = 15) =>
    request(`/reminders/${id}/snooze`, {
      method: 'PUT',
      body: JSON.stringify({ minutes })
    }),
  completeReminder: (id) =>
    request(`/reminders/${id}/complete`, { method: 'PUT' }),

  // Settings
  getSettings: () => request('/settings'),
  updateSettings: (data) =>
    request('/settings', { method: 'PUT', body: JSON.stringify(data) }),
  getHealth: () => request('/settings/health')
};
