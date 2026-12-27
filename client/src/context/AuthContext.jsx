import React, { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';
import { getLastSynced } from '../db/retreatDb';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [participant, setParticipant] = useState(() => {
    try {
      const raw = localStorage.getItem('mrc_participant');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [lastSynced, setLastSyncedState] = useState(null);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    getLastSynced().then(setLastSyncedState);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const loginWithMobile = async (mobileNumber) => {
    const { data } = await api.post('/auth/login', { mobileNumber });
    localStorage.setItem('mrc_participant', JSON.stringify(data.participant));
    setParticipant(data.participant);
    return data;
  };

  const logout = async () => {
    try {
      if (participant?.mobileNumber && navigator.onLine) {
        await api.post('/auth/logout', { mobileNumber: participant.mobileNumber });
      }
    } catch {
      // ignore network errors on logout
    } finally {
      localStorage.removeItem('mrc_participant');
      setParticipant(null);
    }
  };

  const refreshSyncTime = async () => {
    const ts = await getLastSynced();
    setLastSyncedState(ts);
  };

  return (
    <AuthContext.Provider
      value={{
        participant,
        isOnline,
        lastSynced,
        refreshSyncTime,
        loginWithMobile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
