import React, { useEffect, useMemo, useState } from 'react';
import { Search, Phone, MessageCircle, ShieldCheck, User, AlertCircle, HeartPulse } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { cacheCollection, retreatDb } from '../db/retreatDb';

export default function DirectoryPage() {
  const { isOnline, refreshSyncTime } = useAuth();
  const [participants, setParticipants] = useState([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        if (isOnline) {
          const { data } = await api.get('/participants');
          setParticipants(data);
          await cacheCollection('participants', data);
          await refreshSyncTime();
        } else {
          setParticipants(await retreatDb.participants.toArray());
        }
      } catch {
        setParticipants(await retreatDb.participants.toArray());
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [isOnline]);

  const filtered = useMemo(() => {
    return participants.filter((p) => {
      if (filter === 'coordinators' && !p.isCoordinator) return false;
      if (filter === 'participants' && p.isCoordinator) return false;
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        p.fullName?.toLowerCase().includes(q) ||
        p.mobileNumber?.includes(q) ||
        p.assignedResponsibility?.toLowerCase().includes(q)
      );
    });
  }, [participants, search, filter]);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Team Directory</h2>
        <p className="text-sm text-slate-500">19 retreat members & trip coordinators</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by name, mobile, or responsibility..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-mountain-500"
          />
        </div>
        <div className="flex gap-2">
          {['all', 'coordinators', 'participants'].map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold capitalize transition ${
                filter === tab
                  ? 'bg-navy-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid sm:grid-cols-2 gap-3">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-28 rounded-2xl bg-slate-200 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-card rounded-2xl p-8 text-center text-sm text-slate-500">
          No matching team members found.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-3">
          {filtered.map((p) => {
            const hasMobile = p.mobileStatus === 'Verified' && p.mobileNumber;
            return (
              <div key={p._id} className="glass-card rounded-2xl p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-navy-900/10 text-navy-900 flex items-center justify-center shrink-0 font-bold text-xs">
                      {p.isCoordinator ? <ShieldCheck className="w-5 h-5 text-mountain-600" /> : <User className="w-5 h-5" />}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-semibold text-sm text-slate-900">{p.fullName}</h3>
                        {p.isCoordinator && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-sky-100 text-sky-700 font-semibold">
                            Coordinator
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-mountain-600 font-medium mt-0.5">{p.assignedResponsibility}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {hasMobile ? p.mobileNumber : 'Mobile Number Pending'}
                      </p>
                    </div>
                  </div>

                  {hasMobile && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <a
                        href={`tel:${p.mobileNumber}`}
                        className="p-2 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                        title="Call"
                      >
                        <Phone className="w-4 h-4" />
                      </a>
                      <a
                        href={`https://wa.me/91${p.mobileNumber}`}
                        target="_blank"
                        rel="noreferrer"
                        className="p-2 rounded-xl bg-green-50 text-green-700 hover:bg-green-100"
                        title="WhatsApp"
                      >
                        <MessageCircle className="w-4 h-4" />
                      </a>
                    </div>
                  )}
                </div>

                {p.nameMismatchNote && (
                  <div className="p-2 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-800 flex items-start gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>{p.nameMismatchNote}</span>
                  </div>
                )}

                {p.emergencyContacts?.length > 0 && (
                  <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-semibold text-slate-500">Emergency:</span>
                    {p.emergencyContacts.map((num) => (
                      <a
                        key={num}
                        href={`tel:${num}`}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-red-50 text-red-700 text-[11px] font-medium hover:bg-red-100"
                      >
                        <Phone className="w-3 h-3" />
                        {num}
                      </a>
                    ))}
                  </div>
                )}

                {p.specialHealthRequirements && (
                  <div className="p-2 rounded-lg bg-rose-50 border border-rose-200 text-[11px] text-rose-800 flex items-start gap-1.5">
                    <HeartPulse className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span><strong>Health Note:</strong> {p.specialHealthRequirements}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
