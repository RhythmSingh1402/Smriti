import React, { useState, useEffect, useCallback } from 'react';
import { Home as HomeIcon, BookMarked, Calendar, Settings as SettingsIcon } from 'lucide-react';
import { api } from './services/api';
import { useSpeechSynthesis } from './hooks/useSpeechSynthesis';
import { useVoiceRecorder } from './hooks/useVoiceRecorder';
import Home from './pages/Home';
import Memories from './pages/Memories';
import Schedule from './pages/Schedule';
import Settings from './pages/Settings';
import OnboardingModal from './components/OnboardingModal';

export default function App() {
  const [tab, setTab] = useState('home');
  const [profile, setProfile] = useState(null);
  const [aiStatus, setAiStatus] = useState(null);
  const [transcript, setTranscript] = useState('');
  const [response, setResponse] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [todayEvents, setTodayEvents] = useState([]);
  const [pendingReminders, setPendingReminders] = useState([]);
  const [refreshKey, setRefreshKey] = useState(0);
  const [spokenReminderIds, setSpokenReminderIds] = useState(new Set());

  const { isSpeaking, speak, stop: stopSpeaking, replay } = useSpeechSynthesis({
    rate: profile?.speech_rate ?? 0.9,
    volume: profile?.speech_volume ?? 1.0,
    language: profile?.preferred_language ?? 'hi'
  });

  const loadInitialData = useCallback(async () => {
    try {
      const [settingsData, statusData, todayData, pendingData] = await Promise.all([
        api.getSettings(),
        api.getAiStatus(),
        api.getTodaySchedule(),
        api.getPendingReminders()
      ]);
      setProfile(settingsData);
      setAiStatus(statusData);
      setTodayEvents(todayData);
      setPendingReminders(pendingData);
    } catch (err) {
      console.error('Failed to load initial data:', err);
    }
  }, []);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  // Poll for due reminders every 10 seconds while app is open
  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const pending = await api.getPendingReminders();
        setPendingReminders(pending);
        for (const rem of pending) {
          if (!spokenReminderIds.has(rem.id)) {
            setSpokenReminderIds((prev) => new Set(prev).add(rem.id));
            speak(`Reminder: ${rem.message}`);
            break;
          }
        }
      } catch {
        // ignore polling error
      }
    }, 10000);
    return () => clearInterval(interval);
  }, [spokenReminderIds, speak]);

  const handleUserText = useCallback(
    async (text) => {
      setTranscript(text);
      setIsProcessing(true);
      try {
        const result = await api.processText(text, profile?.preferred_language || 'hi');
        setResponse(result.response);
        speak(result.response, result.response_language);

        // Handle voice speed/volume commands locally too
        if (result.intent === 'CHANGE_VOICE_SETTINGS' && profile) {
          const lower = text.toLowerCase();
          if (lower.includes('dheere') || lower.includes('slow')) {
            const newRate = Math.max(0.6, (profile.speech_rate || 0.9) - 0.15);
            const updated = await api.updateSettings({ speech_rate: Number(newRate.toFixed(2)) });
            setProfile(updated);
          } else if (lower.includes('tez') || lower.includes('fast')) {
            const newRate = Math.min(1.3, (profile.speech_rate || 0.9) + 0.15);
            const updated = await api.updateSettings({ speech_rate: Number(newRate.toFixed(2)) });
            setProfile(updated);
          }
        }

        const [todayData, pendingData] = await Promise.all([
          api.getTodaySchedule(),
          api.getPendingReminders()
        ]);
        setTodayEvents(todayData);
        setPendingReminders(pendingData);
        setRefreshKey((k) => k + 1);
      } catch (err) {
        const fallbackMsg = 'Maaf kijiye, kuch dikkat aa gayi. Kya aap dobara bol sakte hain?';
        setResponse(fallbackMsg);
        speak(fallbackMsg);
      } finally {
        setIsProcessing(false);
      }
    },
    [profile, speak]
  );

  const { isListening, interimText, startListening, stopListening } = useVoiceRecorder({
    sttMode: aiStatus?.stt_mode || 'browser',
    language: profile?.preferred_language || 'hi',
    listeningDuration: profile?.listening_duration ?? 10,
    isSpeaking,
    onTranscript: handleUserText,
    onError: (msg) => {
      setResponse(msg);
    }
  });

  const voiceState = isSpeaking
    ? 'speaking'
    : isProcessing
      ? 'processing'
      : isListening
        ? 'listening'
        : 'idle';

  const handleAcknowledgeReminder = async (id) => {
    await api.acknowledgeReminder(id);
    setPendingReminders(await api.getPendingReminders());
    setRefreshKey((k) => k + 1);
  };

  const handleSnoozeReminder = async (id, mins = 15) => {
    await api.snoozeReminder(id, mins);
    setPendingReminders(await api.getPendingReminders());
    speak(`Theek hai, main ${mins} minute baad dobara yaad dilaungi.`);
    setRefreshKey((k) => k + 1);
  };

  const handleCompleteReminder = async (id) => {
    await api.completeReminder(id);
    setPendingReminders(await api.getPendingReminders());
    speak('Bahut accha! Maine ise complete mark kar diya hai.');
    setRefreshKey((k) => k + 1);
  };

  const handleQuickDemoReminder = async () => {
    const target = new Date(Date.now() + 30 * 1000)
      .toLocaleString('sv-SE', { timeZone: 'Asia/Kolkata' })
      .replace(' ', 'T');
    await api.createReminder({
      message: 'Shaam ki dawai lene ka samay ho gaya hai',
      remind_at: target
    });
    const msg = '30 second ka demo reminder set ho gaya hai.';
    setResponse(msg);
    speak(msg);
    setRefreshKey((k) => k + 1);
  };

  const handleCompleteOnboarding = async () => {
    const updated = await api.updateSettings({ onboarding_complete: 1 });
    setProfile(updated);
  };

  const navItems = [
    { id: 'home', label: 'Home', icon: HomeIcon },
    { id: 'memories', label: 'Memories', icon: BookMarked },
    { id: 'schedule', label: 'Schedule', icon: Calendar },
    { id: 'settings', label: 'Settings', icon: SettingsIcon }
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#1C1917]">
      {profile && profile.onboarding_complete === 0 && (
        <OnboardingModal onComplete={handleCompleteOnboarding} onSpeak={speak} />
      )}

      {/* Top Navigation */}
      <header className="bg-white border-b border-stone-200 sticky top-0 z-30">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-teal-700 text-white flex items-center justify-center font-bold text-lg">
              स
            </div>
            <span className="text-xl font-bold text-teal-900 tracking-tight">Smriti</span>
          </div>

          <nav className="flex items-center gap-1 sm:gap-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`px-3 sm:px-4 py-2 rounded-xl text-sm sm:text-base font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                    active
                      ? 'bg-teal-700 text-white'
                      : 'text-stone-700 hover:bg-stone-100'
                  }`}
                >
                  <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span className="hidden sm:inline">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-6">
        {tab === 'home' && (
          <Home
            profile={profile}
            aiStatus={aiStatus}
            voiceState={voiceState}
            transcript={transcript}
            response={response}
            interimText={interimText}
            todayEvents={todayEvents}
            pendingReminders={pendingReminders}
            onStartListening={startListening}
            onStopListening={stopListening}
            onSubmitText={handleUserText}
            onReplay={replay}
            onStopSpeaking={stopSpeaking}
            onAcknowledgeReminder={handleAcknowledgeReminder}
            onSnoozeReminder={handleSnoozeReminder}
            onCompleteReminder={handleCompleteReminder}
            onQuickDemoReminder={handleQuickDemoReminder}
          />
        )}
        {tab === 'memories' && <Memories refreshKey={refreshKey} />}
        {tab === 'schedule' && (
          <Schedule
            refreshKey={refreshKey}
            onSpeak={speak}
            onQuickDemoReminder={handleQuickDemoReminder}
          />
        )}
        {tab === 'settings' && (
          <Settings
            profile={profile}
            aiStatus={aiStatus}
            onProfileUpdated={setProfile}
          />
        )}
      </main>
    </div>
  );
}
