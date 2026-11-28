import React from 'react';
import { Mic, Volume2 } from 'lucide-react';

export default function OnboardingModal({ onComplete, onSpeak }) {
  const handleStart = () => {
    onSpeak(
      'Namaste! Main Smriti hoon, aapki personal memory companion. Aap mujhse bolkar apni yaadein, dawai aur appointments save kar sakte hain.'
    );
    onComplete();
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/50 flex items-center justify-center p-4">
      <div className="bg-white border border-stone-200 rounded-3xl max-w-md w-full p-7 shadow-xl text-center space-y-5">
        <div className="w-16 h-16 rounded-full bg-teal-50 text-teal-700 flex items-center justify-center mx-auto">
          <Mic className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold text-stone-900">Smriti mein Swagat Hai 🙏</h2>
        <p className="text-base text-stone-700 leading-relaxed">
          Main aapki rozmarra ki baatein yaad rakhne, dawai ka dhyan rakhne aur appointments batane mein madad karoongi.
        </p>
        <p className="text-sm text-stone-500">
          Shuru karne ke liye neeche button dabayein aur microphone permission allow karein.
        </p>
        <button
          type="button"
          onClick={handleStart}
          className="w-full py-3.5 bg-teal-700 hover:bg-teal-800 text-white rounded-xl font-semibold text-lg flex items-center justify-center gap-2 cursor-pointer"
        >
          <Volume2 className="w-5 h-5" /> Shuru Karein (Get Started)
        </button>
      </div>
    </div>
  );
}
