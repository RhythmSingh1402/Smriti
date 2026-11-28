import React, { useState, useEffect } from 'react';
import { Calendar, Bell, Check, Trash2, Volume2, Plus } from 'lucide-react';
import { api } from '../services/api';

export default function Schedule({ refreshKey, onSpeak, onQuickDemoReminder }) {
  const [events, setEvents] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(
    new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
  );
  const [time, setTime] = useState('17:00');
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [ev, rem] = await Promise.all([
        api.getUpcomingEvents(14),
        api.getUpcomingReminders()
      ]);
      setEvents(ev);
      setReminders(rem);
    } catch (err) {
      console.error('Failed to load schedule:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [refreshKey]);

  const handleAddEvent = async (e) => {
    e.preventDefault();
    if (!title.trim() || !date) return;
    await api.createEvent({
      title: title.trim(),
      event_date: date,
      event_time: time || null,
      category: 'appointment'
    });
    setTitle('');
    loadData();
  };

  const handleCompleteEvent = async (id) => {
    await api.completeEvent(id);
    loadData();
  };

  const handleCancelEvent = async (id) => {
    await api.cancelEvent(id);
    loadData();
  };

  const handleNarrateBriefing = async () => {
    const briefing = await api.getDailyBriefing();
    if (briefing.events.length === 0) {
      onSpeak('Aaj aapka koi appointment ya scheduled kaam nahi hai.');
      return;
    }
    const list = briefing.events
      .map((e) => `${e.event_time || 'din mein'} ${e.title}`)
      .join(', aur ');
    onSpeak(`Aaj aapke ${briefing.events.length} kaam hain: ${list}.`);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Schedule & Reminders</h1>
          <p className="text-stone-600 text-base">Aaj aur aane wale dino ke appointments aur reminders</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleNarrateBriefing}
            className="px-4 py-2.5 bg-teal-700 hover:bg-teal-800 text-white rounded-xl font-semibold text-base flex items-center gap-2 cursor-pointer"
          >
            <Volume2 className="w-5 h-5" /> Daily Briefing
          </button>
          <button
            type="button"
            onClick={onQuickDemoReminder}
            className="px-4 py-2.5 bg-amber-100 hover:bg-amber-200 text-amber-900 rounded-xl font-semibold text-base cursor-pointer"
          >
            + 30s Demo Reminder
          </button>
        </div>
      </div>

      {/* Quick Add Event */}
      <form
        onSubmit={handleAddEvent}
        className="bg-white border border-stone-200 rounded-2xl p-5 shadow-sm grid grid-cols-1 sm:grid-cols-4 gap-3"
      >
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Naya event (e.g. Doctor appointment)"
          className="sm:col-span-2 px-4 py-3 bg-stone-50 border border-stone-300 rounded-xl text-base focus:outline-none focus:ring-2 focus:ring-teal-600"
        />
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="px-3 py-3 bg-stone-50 border border-stone-300 rounded-xl text-base"
        />
        <div className="flex gap-2">
          <input
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            className="flex-1 px-3 py-3 bg-stone-50 border border-stone-300 rounded-xl text-base"
          />
          <button
            type="submit"
            className="px-4 py-3 bg-teal-700 hover:bg-teal-800 text-white rounded-xl font-semibold flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-5 h-5" /> Add
          </button>
        </div>
      </form>

      {/* Upcoming Events */}
      <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-sm space-y-3">
        <h2 className="text-xl font-bold text-stone-900 flex items-center gap-2">
          <Calendar className="w-5 h-5 text-teal-700" />
          Upcoming Events (Next 14 Days)
        </h2>
        {loading ? (
          <p className="text-stone-600">Loading...</p>
        ) : events.length === 0 ? (
          <p className="text-stone-600 text-base">Koi upcoming event nahi hai.</p>
        ) : (
          <div className="space-y-2.5">
            {events.map((ev) => (
              <div
                key={ev.id}
                className={`p-4 rounded-xl border flex items-center justify-between gap-3 ${
                  ev.is_completed ? 'bg-stone-50 border-stone-200 opacity-65' : 'bg-stone-50/70 border-stone-200'
                }`}
              >
                <div>
                  <p className={`text-lg font-semibold ${ev.is_completed ? 'line-through text-stone-500' : 'text-stone-900'}`}>
                    {ev.title}
                  </p>
                  <p className="text-sm text-stone-600">
                    {ev.event_date} {ev.event_time ? `at ${ev.event_time}` : ''} • {ev.category}
                  </p>
                </div>
                <div className="flex gap-2">
                  {!ev.is_completed && (
                    <button
                      type="button"
                      onClick={() => handleCompleteEvent(ev.id)}
                      aria-label="Mark completed"
                      className="p-2.5 bg-teal-50 hover:bg-teal-100 text-teal-800 rounded-xl cursor-pointer"
                    >
                      <Check className="w-5 h-5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleCancelEvent(ev.id)}
                    aria-label="Cancel event"
                    className="p-2.5 text-stone-500 hover:text-red-600 hover:bg-red-50 rounded-xl cursor-pointer"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Pending Reminders */}
      <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-sm space-y-3">
        <h2 className="text-xl font-bold text-stone-900 flex items-center gap-2">
          <Bell className="w-5 h-5 text-amber-700" />
          Scheduled Reminders
        </h2>
        {reminders.length === 0 ? (
          <p className="text-stone-600 text-base">Koi active reminder nahi hai.</p>
        ) : (
          <div className="space-y-2.5">
            {reminders.map((rem) => (
              <div
                key={rem.id}
                className="p-4 rounded-xl border border-stone-200 bg-stone-50 flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-lg font-medium text-stone-900">{rem.message}</p>
                  <p className="text-sm text-stone-600">
                    Remind at: {rem.remind_at.replace('T', ' ')}
                    {rem.is_snoozed ? ` (Snoozed until ${rem.snooze_until?.replace('T', ' ')})` : ''}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
