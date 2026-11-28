import React, { useState } from 'react';
import { Save, CheckCircle2, AlertCircle } from 'lucide-react';
import { api } from '../services/api';

export default function Settings({ profile, aiStatus, onProfileUpdated }) {
  const [name, setName] = useState(profile?.name || 'User');
  const [language, setLanguage] = useState(profile?.preferred_language || 'hi');
  const [speechRate, setSpeechRate] = useState(profile?.speech_rate ?? 0.9);
  const [speechVolume, setSpeechVolume] = useState(profile?.speech_volume ?? 1.0);
  const [listeningDuration, setListeningDuration] = useState(profile?.listening_duration ?? 10);
  const [savedMsg, setSavedMsg] = useState('');

  const handleSave = async (e) => {
    e.preventDefault();
    const updated = await api.updateSettings({
      name,
      preferred_language: language,
      speech_rate: Number(speechRate),
      speech_volume: Number(speechVolume),
      listening_duration: Number(listeningDuration)
    });
    onProfileUpdated(updated);
    setSavedMsg('Settings save ho gayi hain!');
    setTimeout(() => setSavedMsg(''), 3000);
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div className="bg-white border border-stone-200 rounded-2xl p-6 shadow-sm space-y-5">
        <h1 className="text-2xl font-bold text-stone-900">Settings (Awaaz aur Bhasha)</h1>

        <form onSubmit={handleSave} className="space-y-5">
          <div>
            <label className="block text-base font-semibold text-stone-800 mb-1.5">
              Aapka Naam (Your Name)
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-3 text-lg bg-stone-50 border border-stone-300 rounded-xl"
            />
          </div>

          <div>
            <label className="block text-base font-semibold text-stone-800 mb-1.5">
              Bhasha (Preferred Language)
            </label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full px-4 py-3 text-lg bg-stone-50 border border-stone-300 rounded-xl"
            >
              <option value="hi">Hindi (हिंदी)</option>
              <option value="hinglish">Hinglish (Hindi + English)</option>
              <option value="en">English (India)</option>
            </select>
          </div>

          <div>
            <label className="block text-base font-semibold text-stone-800 mb-1.5">
              Bolne ki Speed (Speech Rate): {speechRate}x
            </label>
            <input
              type="range"
              min="0.6"
              max="1.3"
              step="0.1"
              value={speechRate}
              onChange={(e) => setSpeechRate(parseFloat(e.target.value))}
              className="w-full accent-teal-700 h-2"
            />
            <div className="flex justify-between text-xs text-stone-500 mt-1">
              <span>Dheere (Slow)</span>
              <span>Normal</span>
              <span>Tez (Fast)</span>
            </div>
          </div>

          <div>
            <label className="block text-base font-semibold text-stone-800 mb-1.5">
              Awaaz (Volume): {Math.round(speechVolume * 100)}%
            </label>
            <input
              type="range"
              min="0.2"
              max="1.0"
              step="0.1"
              value={speechVolume}
              onChange={(e) => setSpeechVolume(parseFloat(e.target.value))}
              className="w-full accent-teal-700 h-2"
            />
          </div>

          <div>
            <label className="block text-base font-semibold text-stone-800 mb-1.5">
              Sunne ka Samay (Listening Duration): {listeningDuration} seconds
            </label>
            <input
              type="range"
              min="5"
              max="20"
              step="1"
              value={listeningDuration}
              onChange={(e) => setListeningDuration(parseInt(e.target.value, 10))}
              className="w-full accent-teal-700 h-2"
            />
            <p className="text-sm text-stone-500 mt-1">
              Aaram se sochkar bolne ke liye zyada samay rakhein.
            </p>
          </div>

          <button
            type="submit"
            className="w-full py-3.5 bg-teal-700 hover:bg-teal-800 text-white rounded-xl font-semibold text-lg flex items-center justify-center gap-2 cursor-pointer"
          >
            <Save className="w-5 h-5" /> Save Settings
          </button>

          {savedMsg && (
            <p className="text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-center font-medium">
              {savedMsg}
            </p>
          )}
        </form>
      </div>

      {/* API Availability Status */}
      <div className="bg-white border border-stone-200 rounded-2xl p-6 shadow-sm space-y-3">
        <h2 className="text-xl font-bold text-stone-900">System & AI Status</h2>
        <div className="space-y-2 text-base">
          <div className="flex items-center justify-between p-3 bg-stone-50 rounded-xl">
            <span>AI Intent Engine</span>
            <span className="flex items-center gap-1.5 font-medium">
              {aiStatus?.gemini?.available ? (
                <>
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" /> Gemini Flash
                </>
              ) : (
                <>
                  <AlertCircle className="w-5 h-5 text-amber-600" /> Rule-Based Fallback
                </>
              )}
            </span>
          </div>
          <div className="flex items-center justify-between p-3 bg-stone-50 rounded-xl">
            <span>Speech-to-Text</span>
            <span className="flex items-center gap-1.5 font-medium">
              {aiStatus?.groq?.available ? (
                <>
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" /> Groq Whisper
                </>
              ) : (
                <>
                  <AlertCircle className="w-5 h-5 text-amber-600" /> Browser Web Speech / Text
                </>
              )}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
