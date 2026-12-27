import React, { useEffect, useState } from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  Save,
  StickyNote,
  Users,
  Bus,
  Utensils,
  Hotel,
  Shield,
  Route as RouteIcon,
  Navigation,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { cacheCollection, retreatDb } from '../db/retreatDb';

function getCategoryIcon(category) {
  switch (category) {
    case 'meeting':
      return Users;
    case 'travel':
      return Bus;
    case 'meal':
      return Utensils;
    case 'accommodation':
      return Hotel;
    case 'navigation':
      return MapPin;
    case 'emergency':
      return Shield;
    case 'return':
      return RouteIcon;
    default:
      return Clock;
  }
}

export default function ItineraryPage() {
  const { isOnline, refreshSyncTime } = useAuth();
  const [days, setDays] = useState([]);
  const [view, setView] = useState('timeline');
  const [notes, setNotes] = useState({});
  const [savedDay, setSavedDay] = useState(null);

  useEffect(() => {
    async function load() {
      try {
        if (isOnline) {
          const { data } = await api.get('/itinerary');
          setDays(data);
          await cacheCollection('itinerary', data);
          await refreshSyncTime();
        } else {
          setDays(await retreatDb.itinerary.orderBy('dayNumber').toArray());
        }
      } catch {
        setDays(await retreatDb.itinerary.orderBy('dayNumber').toArray());
      }

      const localNotes = await retreatDb.localNotes.toArray();
      const map = {};
      localNotes.forEach((n) => {
        map[n.dayNumber] = n.text;
      });
      setNotes(map);
    }
    load();
  }, [isOnline]);

  const saveNote = async (dayNumber) => {
    await retreatDb.localNotes.put({
      dayNumber,
      text: notes[dayNumber] || '',
      updatedAt: new Date().toISOString(),
    });
    setSavedDay(dayNumber);
    setTimeout(() => setSavedDay(null), 2000);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Trip Itinerary</h2>
          <p className="text-sm text-slate-500">
            Munsiyari Leadership Retreat 2026 • 19 Participants • Cached offline
          </p>
        </div>
        <div className="flex gap-1.5 bg-white p-1 rounded-xl border border-slate-200">
          {['timeline', 'calendar'].map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize ${
                view === v ? 'bg-navy-900 text-white' : 'text-slate-600'
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      <div className={view === 'calendar' ? 'grid md:grid-cols-2 gap-4' : 'space-y-4'}>
        {days.map((day) => (
          <div key={day._id || day.dayNumber} className="glass-card rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="px-3 py-1 rounded-xl bg-navy-900 text-white text-xs font-bold">
                  Day {day.dayNumber} • {day.date}
                </span>
                <h3 className="font-bold text-slate-900">{day.title}</h3>
              </div>
              <Calendar className="w-4 h-4 text-mountain-600 shrink-0" />
            </div>

            {day.importantAnnouncement && (
              <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-900">
                {day.importantAnnouncement}
              </div>
            )}

            <div className="space-y-3 border-l-2 border-mountain-500/30 pl-4">
              {(day.activities || []).map((act, idx) => {
                const Icon = getCategoryIcon(act.category);
                const isTbc = act.status === 'To Be Confirmed';
                return (
                  <div key={act._id || idx} className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="inline-flex items-center gap-1 font-semibold text-mountain-600">
                        <Icon className="w-3.5 h-3.5" />
                        {act.time}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          isTbc ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {act.status || 'Scheduled'}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-slate-900">{act.title}</p>
                    {act.description && <p className="text-xs text-slate-600">{act.description}</p>}
                    {act.location && (
                      <p className="text-xs text-slate-500 flex items-center gap-1">
                        <MapPin className="w-3 h-3 shrink-0" /> {act.location}
                      </p>
                    )}
                    {act.coordinator && (
                      <p className="text-[11px] text-slate-500">
                        <strong>Coordinator:</strong> {act.coordinator}
                      </p>
                    )}
                    {act.directionsUrl && (
                      <a
                        href={act.directionsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-navy-900 text-white text-[11px] font-semibold mt-1"
                      >
                        <Navigation className="w-3 h-3" /> Get Directions
                      </a>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Editable Local Note */}
            <div className="pt-3 border-t border-slate-100 space-y-2">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <StickyNote className="w-3.5 h-3.5 text-amber-500" />
                Personal Offline Note
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Add a personal note for this day..."
                  value={notes[day.dayNumber] || ''}
                  onChange={(e) => setNotes({ ...notes, [day.dayNumber]: e.target.value })}
                  className="flex-1 px-3 py-1.5 rounded-xl border border-slate-200 text-xs"
                />
                <button
                  onClick={() => saveNote(day.dayNumber)}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold flex items-center gap-1"
                >
                  <Save className="w-3.5 h-3.5" />
                  {savedDay === day.dayNumber ? 'Saved' : 'Save'}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
