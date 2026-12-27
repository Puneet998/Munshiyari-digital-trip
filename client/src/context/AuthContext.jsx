import React, { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';
import { getLastSynced, retreatDb, setLastSynced } from '../db/retreatDb';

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
  const [pendingCount, setPendingCount] = useState(0);
  const [syncState, setSyncState] = useState(navigator.onLine ? 'synced' : 'offline');

  const refreshPendingCount = async () => {
    const count = await retreatDb.pendingSync.count();
    setPendingCount(count);
    return count;
  };

  const processSyncQueue = async () => {
    if (!navigator.onLine) {
      setSyncState('offline');
      return;
    }
    const items = await retreatDb.pendingSync.orderBy('id').toArray();
    if (items.length === 0) {
      setSyncState('synced');
      setPendingCount(0);
      return;
    }

    setSyncState('syncing');
    let hadFailure = false;

    for (const item of items) {
      try {
        if (item.type === 'TASK_STATUS_UPDATE') {
          await api.patch(`/responsibilities/tasks/${item.payload.taskId}/status`, {
            status: item.payload.status,
          });
        }
        await retreatDb.pendingSync.delete(item.id);
      } catch {
        hadFailure = true;
      }
    }

    const remaining = await refreshPendingCount();
    if (remaining === 0 && !hadFailure) {
      await setLastSynced();
      setLastSyncedState(await getLastSynced());
      setSyncState('synced');
    } else {
      setSyncState('failed');
    }
  };

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      processSyncQueue();
    };
    const handleOffline = () => {
      setIsOnline(false);
      setSyncState('offline');
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    getLastSynced().then(setLastSyncedState);
    refreshPendingCount().then((c) => {
      if (navigator.onLine && c > 0) processSyncQueue();
    });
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

  const enqueueMutation = async (type, payload) => {
    await retreatDb.pendingSync.add({
      operationId: `${type}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      type,
      payload,
      status: 'pending',
      createdAt: new Date().toISOString(),
    });
    await refreshPendingCount();
    setSyncState(navigator.onLine ? 'pending' : 'offline');
  };

  return (
    <AuthContext.Provider
      value={{
        participant,
        isOnline,
        lastSynced,
        pendingCount,
        syncState,
        processSyncQueue,
        enqueueMutation,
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
