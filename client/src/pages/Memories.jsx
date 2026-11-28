import React, { useState, useEffect } from 'react';
import { Search, Trash2, Pill, IndianRupee, MapPin, FileText } from 'lucide-react';
import { api } from '../services/api';

const CATEGORIES = [
  { id: '', label: 'Sabhi (All)' },
  { id: 'item_location', label: 'Samaan (Items)' },
  { id: 'medication', label: 'Dawai (Medication)' },
  { id: 'expense', label: 'Kharcha (Expenses)' },
  { id: 'general', label: 'Anya (General)' }
];

export default function Memories({ refreshKey }) {
  const [memories, setMemories] = useState([]);
  const [category, setCategory] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const loadMemories = async () => {
    setLoading(true);
    try {
      const data = searchQuery.trim()
        ? await api.searchMemories(searchQuery.trim())
        : await api.getMemories(category);
      setMemories(data);
    } catch (err) {
      console.error('Failed to load memories:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMemories();
  }, [category, refreshKey]);

  const handleSearch = (e) => {
    e.preventDefault();
    loadMemories();
  };

  const handleDelete = async (id) => {
    await api.deleteMemory(id);
    setConfirmDeleteId(null);
    loadMemories();
  };

  const getIcon = (cat) => {
    if (cat === 'medication') return <Pill className="w-5 h-5 text-emerald-700" />;
    if (cat === 'expense') return <IndianRupee className="w-5 h-5 text-amber-700" />;
    if (cat === 'item_location') return <MapPin className="w-5 h-5 text-teal-700" />;
    return <FileText className="w-5 h-5 text-stone-600" />;
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-sm space-y-4">
        <h1 className="text-2xl font-bold text-stone-900">Meri Yaadein (Personal Memories)</h1>

        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-5 h-5 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Chashma, dawai, bill... khojein (Search)"
              className="w-full pl-11 pr-4 py-3 text-base bg-stone-50 border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-3 bg-teal-700 hover:bg-teal-800 text-white rounded-xl font-semibold text-base cursor-pointer"
          >
            Khojein
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setSearchQuery('');
                setCategory(cat.id);
              }}
              className={`px-4 py-2 rounded-xl text-base font-medium border transition-colors cursor-pointer ${
                category === cat.id
                  ? 'bg-teal-700 text-white border-teal-700'
                  : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <p className="text-center text-stone-600 py-8 text-lg">Loading memories...</p>
      ) : memories.length === 0 ? (
        <div className="bg-white border border-stone-200 rounded-2xl p-8 text-center text-stone-600 text-lg">
          Koi yaad nahi mili. Home screen par bolkar apni pehli yaad save karein!
        </div>
      ) : (
        <div className="space-y-3">
          {memories.map((m) => (
            <div
              key={m.id}
              className="bg-white border border-stone-200 rounded-2xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  {getIcon(m.category)}
                  <span className="text-xs font-semibold uppercase tracking-wide px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-700">
                    {m.category}
                  </span>
                  {m.amount && (
                    <span className="text-sm font-bold text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-full">
                      ₹{m.amount}
                    </span>
                  )}
                </div>
                <p className="text-lg font-medium text-stone-900">{m.content}</p>
                {(m.item_name || m.location) && (
                  <p className="text-sm text-teal-800">
                    {m.item_name && <span className="font-semibold">{m.item_name}</span>}
                    {m.item_name && m.location && ' → '}
                    {m.location && <span>{m.location}</span>}
                  </p>
                )}
                <p className="text-xs text-stone-500">Saved: {m.updated_at}</p>
              </div>

              <div>
                {confirmDeleteId === m.id ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleDelete(m.id)}
                      className="px-3.5 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-semibold cursor-pointer"
                    >
                      Confirm Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="px-3.5 py-2 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-xl text-sm font-medium cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(m.id)}
                    aria-label="Delete memory"
                    className="p-2.5 text-stone-500 hover:text-red-600 hover:bg-red-50 rounded-xl cursor-pointer"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
