import React, { useState, useEffect, useCallback } from 'react';
import { checkBackendConnection } from '../services/api';
import { MOCK_SEARCH_LOGS } from '../data/mockSearchLogs';
import { AppStateContext } from './appState';

export function AppStateProvider({ children }) {
  const [backendStatus, setBackendStatus] = useState({
    checking: true,
    connected: false,
    message: '',
  });

  // QA Preview Mode: 'normal' | 'loading' | 'empty' | 'error'
  const [qaViewMode, setQaViewMode] = useState('normal');

  // Local Search Logs agar pencarian di katalog langsung terlihat di Dashboard (saat mode standalone)
  const [localSearchLogs, setLocalSearchLogs] = useState(() => {
    try {
      const saved = sessionStorage.getItem('catalog_iq_search_logs');
      return saved ? JSON.parse(saved) : MOCK_SEARCH_LOGS;
    } catch {
      return MOCK_SEARCH_LOGS;
    }
  });

  const recheckConnection = useCallback(async () => {
    setBackendStatus((prev) => ({ ...prev, checking: true }));
    const res = await checkBackendConnection();
    setBackendStatus({
      checking: false,
      connected: res.connected,
      message: res.message || 'Terhubung ke Laravel API',
    });
    return res;
  }, []);

  useEffect(() => {
    let active = true;
    checkBackendConnection().then((res) => {
      if (active) {
        setBackendStatus({
          checking: false,
          connected: res.connected,
          message: res.message || 'Terhubung ke Laravel API',
        });
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const addLocalSearchLog = useCallback((entry) => {
    setLocalSearchLogs((prev) => {
      const updated = [
        {
          id: Date.now(),
          query: entry.query,
          categoryFilter: entry.categoryFilter || 'all',
          resultsCount: entry.resultsCount ?? 0,
          ipAddress: '127.0.0.***',
          device:
            typeof navigator !== 'undefined' && /Mobi/i.test(navigator.userAgent)
              ? 'Mobile Browser'
              : 'Desktop Browser',
          timestamp: new Date().toISOString().slice(0, 19).replace('T', ' '),
          convertedToInquiry: false,
        },
        ...prev,
      ].slice(0, 25);

      try {
        sessionStorage.setItem('catalog_iq_search_logs', JSON.stringify(updated));
      } catch {
        // Ignore storage quota errors
      }
      return updated;
    });
  }, []);

  return (
    <AppStateContext.Provider
      value={{
        backendStatus,
        recheckConnection,
        qaViewMode,
        setQaViewMode,
        localSearchLogs,
        addLocalSearchLog,
      }}
    >
      {children}
    </AppStateContext.Provider>
  );
}
