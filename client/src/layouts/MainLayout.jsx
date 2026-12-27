import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Compass,
  MapPin,
  Users,
  Calendar,
  ShieldAlert,
  CheckSquare,
  LayoutDashboard,
  LogOut,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/live-location', label: 'Live GPS', icon: MapPin },
  { to: '/itinerary', label: 'Itinerary', icon: Calendar },
  { to: '/directory', label: 'Team', icon: Users },
  { to: '/emergency', label: 'Emergency', icon: ShieldAlert },
  { to: '/explore', label: 'Explore', icon: Compass },
  { to: '/responsibilities', label: 'Tasks', icon: CheckSquare },
];

const MOBILE_NAV = NAV_ITEMS;

export default function MainLayout() {
  const { participant, isOnline, lastSynced, pendingCount, syncState, processSyncQueue, logout } = useAuth();
  const navigate = useNavigate();

  const syncLabel =
    !isOnline || syncState === 'offline'
      ? 'Offline – Using Saved Data'
      : syncState === 'syncing'
      ? 'Syncing – Uploading Pending Changes'
      : syncState === 'failed'
      ? 'Sync Failed – Retry Available'
      : pendingCount > 0
      ? `Online – Sync Pending (${pendingCount})`
      : 'Online – Connected & Synced';

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 himalayan-gradient text-white z-30">
        <div className="p-5 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-skyaccent-400/20 border border-skyaccent-400/40 flex items-center justify-center font-bold text-skyaccent-400">
              MR
            </div>
            <div>
              <h1 className="font-bold text-sm tracking-wide">MUNSIYARI 2026</h1>
              <p className="text-xs text-sky-200/80">Retreat Connect</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-skyaccent-500 text-white shadow-md shadow-skyaccent-500/25'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-3">
          <div className="flex flex-col gap-1.5 text-xs">
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full ${isOnline ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'}`}>
              {isOnline ? <Wifi className="w-3.5 h-3.5 shrink-0" /> : <WifiOff className="w-3.5 h-3.5 shrink-0" />}
              <span className="truncate">{syncLabel}</span>
            </span>
            {syncState === 'failed' && isOnline && (
              <button onClick={processSyncQueue} className="text-[11px] text-sky-300 underline text-left">
                Retry Sync Now
              </button>
            )}
          </div>
          {lastSynced && (
            <p className="text-[11px] text-slate-400">
              Synced: {new Date(lastSynced).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </p>
          )}
          <div className="flex items-center justify-between pt-2 border-t border-white/10">
            <div className="min-w-0">
              <p className="text-xs font-semibold truncate">{participant?.fullName}</p>
              <p className="text-[11px] text-sky-200/70 truncate">{participant?.assignedResponsibility}</p>
            </div>
            <button
              onClick={handleLogout}
              title="Logout"
              className="p-2 rounded-lg text-slate-300 hover:bg-white/10 hover:text-white"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="md:hidden sticky top-0 z-30 himalayan-gradient text-white px-4 py-3 flex items-center justify-between shadow-md">
        <div>
          <h1 className="font-bold text-sm tracking-wide">Munsiyari Retreat 2026</h1>
          <p className="text-[11px] text-sky-200/80">{participant?.fullName}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] ${isOnline ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'}`}>
            {isOnline ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
            {isOnline ? 'Online' : 'Offline'}
          </span>
          <button onClick={handleLogout} className="p-1.5 rounded-lg bg-white/10" title="Logout">
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 md:pl-64 pb-20 md:pb-8">
        <div className="max-w-6xl mx-auto p-4 md:p-6">
          <Outlet />
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur-md border-t border-slate-200 z-30 flex justify-between overflow-x-auto py-1.5 px-2 gap-1">
        {MOBILE_NAV.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg text-[10px] font-medium shrink-0 ${
                isActive ? 'text-mountain-600' : 'text-slate-500'
              }`
            }
          >
            <Icon className="w-4 h-4" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
