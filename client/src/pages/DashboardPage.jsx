import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  MapPin,
  Calendar,
  ShieldAlert,
  Users,
  Compass,
  CheckSquare,
  Megaphone,
  Mountain,
  Bus,
  Phone,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { cacheCollection, retreatDb } from '../db/retreatDb';

const QUICK_LINKS = [
  { to: '/live-location', label: 'Live GPS', desc: 'Consent-based sharing', icon: MapPin, color: 'bg-sky-50 text-sky-600' },
  { to: '/itinerary', label: 'Itinerary', desc: 'Day-wise schedule', icon: Calendar, color: 'bg-indigo-50 text-indigo-600' },
  { to: '/emergency', label: 'Emergency', desc: '112 / 108 & local help', icon: ShieldAlert, color: 'bg-red-50 text-red-600' },
  { to: '/directory', label: 'Team', desc: '20 participants', icon: Users, color: 'bg-emerald-50 text-emerald-600' },
  { to: '/explore', label: 'Explore', desc: 'Munsiyari guide', icon: Compass, color: 'bg-amber-50 text-amber-600' },
  { to: '/responsibilities', label: 'Tasks', desc: 'Coordinator roles', icon: CheckSquare, color: 'bg-purple-50 text-purple-600' },
];

export default function DashboardPage() {
  const { participant, isOnline, refreshSyncTime } = useAuth();
  const [announcements, setAnnouncements] = useState([]);
  const [vehicle, setVehicle] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        if (isOnline) {
          const [annRes, vehRes] = await Promise.all([
            api.get('/announcements'),
            api.get('/vehicle'),
          ]);
          setAnnouncements(annRes.data);
          setVehicle(vehRes.data);
          await cacheCollection('announcements', annRes.data);
          if (vehRes.data) {
            await retreatDb.vehicle.put({ key: 'primary', ...vehRes.data });
          }
          await refreshSyncTime();
        } else {
          setAnnouncements(await retreatDb.announcements.toArray());
          setVehicle(await retreatDb.vehicle.get('primary'));
        }
      } catch {
        setAnnouncements(await retreatDb.announcements.toArray());
        setVehicle(await retreatDb.vehicle.get('primary'));
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [isOnline]);

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl himalayan-gradient text-white p-6 md:p-8 shadow-xl">
        <div className="relative z-10 max-w-2xl space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-sky-200 text-xs font-medium">
            <Mountain className="w-3.5 h-3.5" />
            <span>Munsiyari, Uttarakhand • 2,200m</span>
          </div>
          <h2 className="text-2xl md:text-3xl font-bold">
            Welcome, {participant?.fullName}
          </h2>
          <p className="text-sm text-sky-100/85">
            Role: <span className="font-semibold text-white">{participant?.assignedResponsibility}</span>
          </p>
        </div>
      </div>

      {/* Quick Actions Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {QUICK_LINKS.map(({ to, label, desc, icon: Icon, color }) => (
          <Link
            key={to}
            to={to}
            className="glass-card rounded-2xl p-4 hover:shadow-md transition flex flex-col gap-2.5"
          >
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
              <Icon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 text-sm">{label}</h3>
              <p className="text-xs text-slate-500">{desc}</p>
            </div>
          </Link>
        ))}
      </div>

      {/* Our Journey & Vehicle Details */}
      {vehicle && (
        <div className="glass-card rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Bus className="w-5 h-5 text-mountain-600" />
              <h3 className="font-bold text-slate-900">Our Journey & Vehicle Details</h3>
            </div>
            <span className="px-3 py-1 rounded-xl bg-navy-900 text-white text-xs font-bold tracking-wider">
              {vehicle.registrationNumber}
            </span>
          </div>
          <div className="grid sm:grid-cols-2 gap-3 text-xs text-slate-600">
            <div className="space-y-1">
              <p><strong>Vehicle:</strong> {vehicle.vehicleType}</p>
              <p><strong>Driver:</strong> {vehicle.driverName}</p>
              <p><strong>Transport:</strong> {vehicle.transportCoordinator}</p>
              <p><strong>Travel Ops:</strong> {vehicle.travelOpsCoordinator} • <strong>Route:</strong> {vehicle.routeCoordinator}</p>
            </div>
            <div className="flex items-center sm:justify-end">
              <a
                href={`tel:${vehicle.driverMobile}`}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs"
              >
                <Phone className="w-4 h-4" />
                Call Driver ({vehicle.driverMobile})
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Announcements */}
      <div className="glass-card rounded-2xl p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Megaphone className="w-5 h-5 text-mountain-600" />
          <h3 className="font-bold text-slate-900">Trip Announcements</h3>
        </div>
        {loading ? (
          <div className="animate-pulse space-y-2">
            <div className="h-4 bg-slate-200 rounded w-3/4" />
            <div className="h-4 bg-slate-200 rounded w-1/2" />
          </div>
        ) : announcements.length === 0 ? (
          <p className="text-sm text-slate-500">No announcements yet.</p>
        ) : (
          <div className="space-y-2.5">
            {announcements.map((a) => (
              <div
                key={a._id}
                className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-semibold text-sm text-slate-900">{a.title}</h4>
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-sky-100 text-sky-700 font-medium capitalize">
                    {a.priority}
                  </span>
                </div>
                <p className="text-xs text-slate-600">{a.message}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
