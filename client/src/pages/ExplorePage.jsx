import React, { useEffect, useMemo, useState } from 'react';
import {
  Navigation,
  MapPin,
  Shield,
  Search,
  AlertTriangle,
  Phone,
  X,
  Mountain,
  Compass,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { cacheCollection, retreatDb } from '../db/retreatDb';

const CATEGORIES = [
  'All',
  'Mountains & Viewpoints',
  'Temples',
  'Waterfalls',
  'Trekking Locations',
  'Lakes & Nature',
  'Cultural Heritage',
];

export default function ExplorePage() {
  const { isOnline, refreshSyncTime } = useAuth();
  const [places, setPlaces] = useState([]);
  const [category, setCategory] = useState('All');
  const [difficulty, setDifficulty] = useState('All');
  const [search, setSearch] = useState('');
  const [selectedPlace, setSelectedPlace] = useState(null);

  useEffect(() => {
    async function load() {
      try {
        if (isOnline) {
          const { data } = await api.get('/tourist-places');
          setPlaces(data);
          await cacheCollection('touristPlaces', data);
          await refreshSyncTime();
        } else {
          setPlaces(await retreatDb.touristPlaces.toArray());
        }
      } catch {
        setPlaces(await retreatDb.touristPlaces.toArray());
      }
    }
    load();
  }, [isOnline]);

  const regularPlaces = useMemo(() => {
    return places.filter((p) => {
      if (p.isExpedition) return false;
      if (category !== 'All' && p.category !== category) return false;
      if (difficulty !== 'All' && p.difficulty !== difficulty) return false;
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        p.name?.toLowerCase().includes(q) ||
        p.category?.toLowerCase().includes(q) ||
        p.village?.toLowerCase().includes(q)
      );
    });
  }, [places, category, difficulty, search]);

  const expeditions = useMemo(() => places.filter((p) => p.isExpedition), [places]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Explore Munsiyari</h2>
        <p className="text-sm text-slate-500">
          Munsiyari Tourism Explorer • Cached offline (live Google Maps navigation requires internet)
        </p>
      </div>

      {/* Winter Safety Notice */}
      <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 space-y-1.5">
        <div className="flex items-center gap-2 text-amber-900 font-bold text-sm">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>Winter Safety Notice (27–29 December 2026)</span>
        </div>
        <p className="text-xs text-amber-800">
          Check local weather, snow, and road conditions before departure. Snow or ice may affect Khaliya Top and Kalamuni Pass.
          Carry warm waterproof clothing, gloves, trekking shoes, and medicines. Avoid unsafe cliff edges and slippery waterfall rocks.
        </p>
      </div>

      {/* Search & Filters */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by place name, category, or village..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 bg-white text-xs"
            />
          </div>
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold"
          >
            <option value="All">All Difficulties</option>
            <option value="Easy">Easy</option>
            <option value="Moderate">Moderate</option>
            <option value="Challenging">Challenging</option>
          </select>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap ${
                category === cat ? 'bg-navy-900 text-white' : 'bg-white border border-slate-200 text-slate-600'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Attraction Cards */}
      <div className="grid md:grid-cols-2 gap-4">
        {regularPlaces.map((place) => (
          <div key={place._id || place.name} className="glass-card rounded-2xl overflow-hidden flex flex-col">
            {place.imageUrl ? (
              <img
                src={place.imageUrl}
                alt={place.name}
                className="h-44 w-full object-cover bg-slate-200"
                loading="lazy"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            ) : (
              <div className="h-32 bg-navy-900/10 flex items-center justify-center text-navy-900">
                <Mountain className="w-8 h-8" />
              </div>
            )}
            <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-700">
                    {place.category}
                  </span>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                    {place.difficulty}
                  </span>
                </div>
                <h3 className="font-bold text-slate-900 text-base">{place.name}</h3>
                <p className="text-xs text-slate-600">{place.description}</p>
                <p className="text-xs text-slate-500 flex items-center gap-1 pt-1">
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  {place.address}
                </p>
                {place.approximateDistanceFromMunsiyari && (
                  <p className="text-[11px] text-mountain-600 font-semibold">
                    Approx. Distance: {place.approximateDistanceFromMunsiyari}
                  </p>
                )}
                {place.safetyInstructions && (
                  <p className="text-xs text-amber-800 bg-amber-50 p-2.5 rounded-xl flex items-start gap-1.5 mt-2">
                    <Shield className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>{place.safetyInstructions}</span>
                  </p>
                )}
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => setSelectedPlace(place)}
                  className="flex-1 py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold"
                >
                  View Details
                </button>
                <a
                  href={
                    place.mapNavigationUrl ||
                    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.name + ', Munsiyari, Uttarakhand')}`
                  }
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 py-2 px-3 rounded-xl bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  Get Directions
                </a>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Multi-day Expeditions */}
      {expeditions.length > 0 && (
        <section className="glass-card rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Compass className="w-5 h-5 text-mountain-600" />
            <h3 className="font-bold text-slate-900">Multi-day Expeditions (Not Day Trips)</h3>
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            {expeditions.map((exp) => (
              <div key={exp._id || exp.name} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <h4 className="font-bold text-sm text-slate-900">{exp.name}</h4>
                <p className="text-xs text-slate-600">{exp.description}</p>
                <p className="text-[11px] text-amber-700 font-medium">{exp.safetyInstructions}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Local Guides & Tourism Contacts */}
      <section className="glass-card rounded-2xl p-5 space-y-3">
        <h3 className="font-bold text-slate-900">Local Guides &amp; Tourism Contacts</h3>
        <p className="text-xs text-slate-500">
          Publicly listed contacts — verify independently before calling. Contact details for registered trekking guides are awaiting verification.
        </p>
        <div className="grid sm:grid-cols-2 gap-3">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
            <div>
              <p className="font-semibold text-xs text-slate-900">Khaliya Top Zero Point (Tourist Info Listing)</p>
              <p className="text-[11px] text-slate-500">Publicly listed – verify before calling</p>
            </div>
            <a href="tel:+917455821785" className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1">
              <Phone className="w-3 h-3" /> +91 74558 21785
            </a>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
            <div>
              <p className="font-semibold text-xs text-slate-900">Munsiyari Hill Top View Point</p>
              <p className="text-[11px] text-slate-500">Publicly listed – verify before calling</p>
            </div>
            <a href="tel:+918178830098" className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1">
              <Phone className="w-3 h-3" /> +91 81788 30098
            </a>
          </div>
        </div>
      </section>

      {/* Details Modal */}
      {selectedPlace && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 space-y-3 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg text-slate-900">{selectedPlace.name}</h3>
              <button onClick={() => setSelectedPlace(null)} className="p-1 rounded-lg hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-600">{selectedPlace.description}</p>
            {selectedPlace.experience && (
              <p className="text-xs text-slate-700"><strong>Experience:</strong> {selectedPlace.experience}</p>
            )}
            {selectedPlace.elevation && (
              <p className="text-xs text-slate-700"><strong>Elevation:</strong> {selectedPlace.elevation}</p>
            )}
            {selectedPlace.preparation && (
              <p className="text-xs text-slate-700"><strong>Preparation:</strong> {selectedPlace.preparation}</p>
            )}
            {selectedPlace.estimatedVisitDuration && (
              <p className="text-xs text-slate-700"><strong>Visit Duration:</strong> {selectedPlace.estimatedVisitDuration}</p>
            )}
            <p className="text-xs text-slate-700"><strong>Address:</strong> {selectedPlace.address}</p>
            {selectedPlace.safetyInstructions && (
              <p className="text-xs text-amber-800 bg-amber-50 p-2.5 rounded-xl">{selectedPlace.safetyInstructions}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
