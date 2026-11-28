import React, { useState } from 'react';
import { Mic, Square, Volume2, RotateCcw, Send, Calendar, Bell, Check, Clock } from 'lucide-react';

export default function Home({
  profile,
  aiStatus,
  voiceState,
  transcript,
  response,
  interimText,
  todayEvents,
  pendingReminders,
  onStartListening,
  onStopListening,
  onSubmitText,
  onReplay,
  onStopSpeaking,
  onAcknowledgeReminder,
  onSnoozeReminder,
  onCompleteReminder,
  onQuickDemoReminder
}) {
  const [textInput, setTextInput] = useState('');

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (!textInput.trim() || voiceState === 'processing') return;
    onSubmitText(textInput.trim());
    setTextInput('');
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    const name = profile?.name && profile.name !== 'User' ? `, ${profile.name} ji` : '';
    if (hour < 12) return `Namaste${name} 🙏`;
    if (hour < 17) return `Namaste${name} 🙏`;
    return `Shubh Sandhya${name} 🙏`;
  };

  const statusConfig = {
    idle: {
      label: 'Bolne ke liye button dabayein (Tap to Speak)',
      badge: 'Ready',
      badgeClass: 'bg-teal-50 text-teal-800 border-teal-200'
    },
    listening: {
      label: 'Main sun rahi hoon... aaram se boliye',
      badge: 'Listening...',
      badgeClass: 'bg-amber-50 text-amber-800 border-amber-300'
    },
    processing: {
      label: 'Soch rahi hoon...',
      badge: 'Processing...',
      badgeClass: 'bg-sky-50 text-sky-800 border-sky-200'
    },
    speaking: {
      label: 'Smriti bol rahi hai...',
      badge: 'Speaking...',
      badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200'
    }
  };

  const currentStatus = statusConfig[voiceState] || statusConfig.idle;

  return (
    <div className="space-y-6">
      {/* Greeting & Mode Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 bg-white border border-stone-200 rounded-2xl p-5 shadow-sm">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-stone-900">{getGreeting()}</h1>
          <p className="text-base text-stone-600 mt-1">
            Main Smriti hoon. Aap mujhse apni yaadein, dawai, ya schedule pooch sakte hain.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className={`px-3 py-1 rounded-full text-sm font-medium border ${currentStatus.badgeClass}`}>
            {currentStatus.badge}
          </span>
          {aiStatus?.mode === 'fallback' && (
            <span className="px-3 py-1 rounded-full text-sm font-medium bg-stone-100 text-stone-700 border border-stone-300">
              Offline Fallback Mode
            </span>
          )}
        </div>
      </div>

      {/* Due / Pending Reminders Alert */}
      {pendingReminders.length > 0 && (
        <div className="bg-amber-50 border-2 border-amber-400 rounded-2xl p-5 space-y-3 shadow-sm">
          <div className="flex items-center gap-2 text-amber-900 font-bold text-lg">
            <Bell className="w-6 h-6 text-amber-700" />
            <span>Reminder ({pendingReminders.length})</span>
          </div>
          {pendingReminders.map((rem) => (
            <div
              key={rem.id}
              className="bg-white border border-amber-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <p className="text-lg font-semibold text-stone-900">{rem.message}</p>
                <p className="text-sm text-stone-600">Time: {rem.remind_at.replace('T', ' ')}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => onCompleteReminder(rem.id)}
                  className="px-4 py-2.5 bg-teal-700 hover:bg-teal-800 text-white rounded-xl font-medium text-base flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-5 h-5" /> Done
                </button>
                <button
                  onClick={() => onSnoozeReminder(rem.id, 15)}
                  className="px-4 py-2.5 bg-amber-100 hover:bg-amber-200 text-amber-900 rounded-xl font-medium text-base flex items-center gap-1.5 cursor-pointer"
                >
                  <Clock className="w-5 h-5" /> Snooze 15m
                </button>
                <button
                  onClick={() => onAcknowledgeReminder(rem.id)}
                  className="px-4 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-xl font-medium text-base cursor-pointer"
                >
                  OK
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Central Voice Interaction Card */}
      <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-sm flex flex-col items-center text-center">
        <div className="relative flex items-center justify-center my-4">
          {voiceState === 'listening' && (
            <span className="absolute w-36 h-36 rounded-full bg-teal-600 animate-gentle-pulse" />
          )}
          <button
            type="button"
            onClick={voiceState === 'listening' ? onStopListening : onStartListening}
            disabled={voiceState === 'processing' || voiceState === 'speaking'}
            aria-label={voiceState === 'listening' ? 'Stop listening' : 'Start speaking'}
            className={`relative z-10 w-28 h-28 sm:w-32 sm:h-32 rounded-full flex items-center justify-center shadow-lg transition-transform active:scale-95 cursor-pointer disabled:opacity-60 ${
              voiceState === 'listening'
                ? 'bg-red-600 hover:bg-red-700 text-white'
                : 'bg-teal-700 hover:bg-teal-800 text-white'
            }`}
          >
            {voiceState === 'listening' ? (
              <Square className="w-11 h-11 fill-current" />
            ) : (
              <Mic className="w-12 h-12" />
            )}
          </button>
        </div>

        <p className="text-lg sm:text-xl font-semibold text-stone-800 mt-2">
          {currentStatus.label}
        </p>

        {interimText && (
          <p className="mt-3 text-base text-teal-800 bg-teal-50 px-4 py-2 rounded-xl border border-teal-200 max-w-xl">
            "{interimText}"
          </p>
        )}

        {/* Transcript & Response */}
        {(transcript || response) && (
          <div className="w-full max-w-2xl mt-6 space-y-4 text-left">
            {transcript && (
              <div className="bg-stone-50 border border-stone-200 rounded-2xl p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-stone-500 mb-1">
                  Aapne Kaha (You said)
                </p>
                <p className="text-lg text-stone-900">{transcript}</p>
              </div>
            )}

            {response && (
              <div className="bg-teal-50/70 border border-teal-200 rounded-2xl p-5">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-teal-800">
                    Smriti
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={onReplay}
                      className="px-3 py-1.5 bg-white hover:bg-teal-100 text-teal-900 border border-teal-300 rounded-lg text-sm font-medium flex items-center gap-1.5 cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" /> Replay
                    </button>
                    {voiceState === 'speaking' && (
                      <button
                        type="button"
                        onClick={onStopSpeaking}
                        className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium flex items-center gap-1.5 cursor-pointer"
                      >
                        <Volume2 className="w-4 h-4" /> Stop
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-xl leading-relaxed text-stone-900 font-medium">{response}</p>
              </div>
            )}
          </div>
        )}

        {/* Accessible Text Input Fallback */}
        <form onSubmit={handleFormSubmit} className="w-full max-w-2xl mt-6 flex gap-2">
          <input
            type="text"
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            placeholder="Ya yahan likhkar poochein... (Type in Hindi, English, or Hinglish)"
            className="flex-1 px-4 py-3.5 text-base sm:text-lg bg-stone-50 border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-600"
          />
          <button
            type="submit"
            disabled={!textInput.trim() || voiceState === 'processing'}
            className="px-5 py-3.5 bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white rounded-xl font-semibold text-base flex items-center gap-2 cursor-pointer"
          >
            <Send className="w-5 h-5" />
            <span className="hidden sm:inline">Bhejein</span>
          </button>
        </form>

        {/* Quick Example Chips */}
        <div className="w-full max-w-2xl mt-4 flex flex-wrap gap-2 justify-center">
          {[
            'Maine apna chashma bedroom ki almari mein rakha hai',
            'Mera chashma kahan hai?',
            'Kal shaam 5 baje doctor ke paas jaana hai',
            'Aaj mujhe kya-kya karna hai?',
            'Maine subah ki BP ki dawai le li hai'
          ].map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => onSubmitText(example)}
              className="text-sm px-3 py-1.5 bg-stone-100 hover:bg-teal-50 text-stone-700 hover:text-teal-900 border border-stone-200 rounded-full transition-colors cursor-pointer"
            >
              "{example}"
            </button>
          ))}
        </div>
      </div>

      {/* Today's Schedule Snapshot & Demo Reminder */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xl font-bold text-stone-900 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-teal-700" />
              Aaj Ka Schedule (Today)
            </h2>
            <button
              type="button"
              onClick={() => onSubmitText('Aaj mujhe kya-kya karna hai?')}
              className="text-sm text-teal-700 hover:underline font-medium cursor-pointer"
            >
              Sunao (Narrate)
            </button>
          </div>
          {todayEvents.length === 0 ? (
            <p className="text-stone-600 text-base py-2">Aaj ke liye koi appointment ya kaam nahi hai.</p>
          ) : (
            <ul className="space-y-2.5">
              {todayEvents.map((ev) => (
                <li
                  key={ev.id}
                  className={`p-3 rounded-xl border flex items-center justify-between ${
                    ev.is_completed ? 'bg-stone-50 border-stone-200 opacity-65' : 'bg-teal-50/50 border-teal-200'
                  }`}
                >
                  <div>
                    <p className={`font-semibold text-base ${ev.is_completed ? 'line-through' : ''}`}>
                      {ev.title}
                    </p>
                    <p className="text-sm text-stone-600">
                      {ev.event_time ? `${ev.event_time}` : 'Anytime'} • {ev.category}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="text-xl font-bold text-stone-900 flex items-center gap-2 mb-2">
              <Bell className="w-5 h-5 text-teal-700" />
              Quick Reminder Demo
            </h2>
            <p className="text-stone-600 text-base">
              Hackathon demo ke liye 30 second mein ek interactive reminder test karein.
            </p>
          </div>
          <button
            type="button"
            onClick={onQuickDemoReminder}
            className="mt-4 w-full py-3 px-4 bg-teal-50 hover:bg-teal-100 text-teal-900 border border-teal-300 rounded-xl font-semibold text-base cursor-pointer"
          >
            + Schedule Demo Reminder (30 sec)
          </button>
        </div>
      </div>
    </div>
  );
}
