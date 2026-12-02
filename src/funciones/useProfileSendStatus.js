import { useCallback, useEffect, useRef, useState } from 'react';
import { getProfileSendStatus } from './profileSendStatus';

const STATUS_POLL_INTERVAL_MS = 5000;
const FAILED_RETRY_WINDOW_MS = 5 * 60 * 1000;

export default function useProfileSendStatus(sid) {
  const [snapshot, setSnapshot] = useState({ sid, status: 'CHECKING' });
  const [revision, setRevision] = useState(0);
  const activeRequest = useRef(null);
  const generation = useRef(0);
  const failedSince = useRef({ sid, timestamp: null });

  const refresh = useCallback(() => {
    generation.current += 1;
    activeRequest.current?.abort();
    setRevision(value => value + 1);
  }, []);

  const markProcessing = useCallback(() => {
    generation.current += 1;
    activeRequest.current?.abort();
    setSnapshot({ sid, status: 'PROCESSING' });
  }, [sid]);

  useEffect(() => {
    let disposed = false;
    let timer;
    let polling = false;
    const currentGeneration = generation.current;
    setSnapshot({ sid, status: 'CHECKING' });

    const check = async () => {
      if (disposed || polling || !sid) return;
      clearTimeout(timer);
      polling = true;
      const controller = new AbortController();
      activeRequest.current = controller;
      let nextStatus = 'UNAVAILABLE';
      try {
        nextStatus = await getProfileSendStatus(sid, controller.signal);
      } catch (error) {
        if (controller.signal.aborted) return;
      } finally {
        polling = false;
        if (activeRequest.current === controller) activeRequest.current = null;
      }
      if (disposed || currentGeneration !== generation.current) return;
      if (nextStatus === 'FAILED') {
        if (failedSince.current.sid !== sid) failedSince.current = { sid, timestamp: null };
        if (failedSince.current.timestamp === null) failedSince.current.timestamp = Date.now();
        if (Date.now() - failedSince.current.timestamp >= FAILED_RETRY_WINDOW_MS) nextStatus = 'FAILED_SUPPORT';
      } else if (nextStatus !== 'UNAVAILABLE') {
        failedSince.current = { sid, timestamp: null };
      }
      setSnapshot({ sid, status: nextStatus });
      if (['PENDING', 'PROCESSING', 'FAILED', 'UNAVAILABLE'].includes(nextStatus)) timer = setTimeout(check, STATUS_POLL_INTERVAL_MS);
    };

    const onFocus = () => { if (!document.hidden) check(); };
    check();
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      disposed = true;
      clearTimeout(timer);
      activeRequest.current?.abort();
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, [sid, revision]);

  return { status: snapshot.sid === sid ? snapshot.status : 'CHECKING', refresh, markProcessing };
}