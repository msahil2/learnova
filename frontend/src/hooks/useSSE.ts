import { useEffect, useRef, useCallback } from 'react';
import { useAuthStore } from '@/store/auth.store';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';

type SseEventType =
  | 'document:processing'
  | 'document:ready'
  | 'document:failed'
  | 'ping';

interface SsePayload {
  documentId?: string;
  title?: string;
  message?: string;
  progress?: number;
  pageCount?: number;
  wordCount?: number;
  ts?: number;
}

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5000';

/**
 * Connects to /api/events and dispatches React Query invalidations
 * + toast notifications when document processing events arrive.
 *
 * The hook automatically:
 *  - Reconnects on connection drop (exponential back-off, max 30 s)
 *  - Stops reconnecting when the user logs out
 *  - Cleans up on unmount
 */
export function useSSE() {
  const { accessToken, isAuthenticated } = useAuthStore();
  const queryClient = useQueryClient();
  const esRef = useRef<EventSource | null>(null);
  const retryRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const retryDelay = useRef(1000);

  const connect = useCallback(() => {
    if (!isAuthenticated || !accessToken) return;
    if (esRef.current) {
      esRef.current.close();
    }

    // EventSource does not support custom headers, so we pass the token as
    // a query param. The backend reads it as a fallback when Authorization
    // header is absent.
    const url = `${BASE_URL}/api/events?token=${encodeURIComponent(accessToken)}`;
    const es = new EventSource(url);
    esRef.current = es;

    es.onopen = () => {
      retryDelay.current = 1000; // reset back-off on successful connect
    };

    es.addEventListener('document:processing', (e: MessageEvent) => {
      const payload: SsePayload = JSON.parse(e.data);
      // Invalidate the documents list so the status badge updates
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      if (payload.documentId) {
        queryClient.invalidateQueries({ queryKey: ['document', payload.documentId] });
      }
    });

    es.addEventListener('document:ready', (e: MessageEvent) => {
      const payload: SsePayload = JSON.parse(e.data);
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      if (payload.documentId) {
        queryClient.invalidateQueries({ queryKey: ['document', payload.documentId] });
      }
      toast.success(`✅ "${payload.title ?? 'Document'}" is ready to chat!`, {
        duration: 5000,
        id: `doc-ready-${payload.documentId}`,
      });
    });

    es.addEventListener('document:failed', (e: MessageEvent) => {
      const payload: SsePayload = JSON.parse(e.data);
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      toast.error(`❌ Failed to process "${payload.title ?? 'document'}". Try re-uploading.`, {
        duration: 6000,
        id: `doc-failed-${payload.documentId}`,
      });
    });

    es.onerror = () => {
      es.close();
      esRef.current = null;
      // Exponential back-off: 1 s → 2 s → 4 s … max 30 s
      retryRef.current = setTimeout(() => {
        retryDelay.current = Math.min(retryDelay.current * 2, 30_000);
        connect();
      }, retryDelay.current);
    };
  }, [accessToken, isAuthenticated, queryClient]);

  useEffect(() => {
    connect();
    return () => {
      esRef.current?.close();
      esRef.current = null;
      if (retryRef.current) clearTimeout(retryRef.current);
    };
  }, [connect]);
}
