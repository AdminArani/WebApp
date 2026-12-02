import { useEffect, useRef, useState } from 'react';
import { DiditSdk } from '@didit-protocol/sdk-web';
import { Alert, Button, Checkbox, CircularProgress, FormControlLabel, Stack, Typography } from '@mui/material';
import { DIDIT_RETURN_PATH_KEY, DIDIT_SESSION_STORAGE_KEY, getDiditAttemptsRemaining, getDiditFailureMessage, getDiditMessage, interpretDiditStatus, postDidit } from '../funciones/diditApi';

const pendingStatuses = ['In Progress', 'Awaiting User', 'In Review', 'Resubmitted'];
const retryStatuses = ['Not Started', 'Declined', 'Expired', 'Kyc Expired', 'Abandoned'];

function DiditKyc({ sid, onApproved, onFlowComplete, onClose, onError, onAttemptsUpdate, initialError = '', initialAttemptsRemaining = null }) {
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState('checking');
  const [identityMatches, setIdentityMatches] = useState(null);
  const [isVerified, setIsVerified] = useState(false);
  const [busy, setBusy] = useState(false);
  const activeRequest = useRef(false);
  const controller = useRef(null);
  const sdkAbierto = useRef(false);
  const [error, setError] = useState(initialError);
  const [attemptsRemaining, setAttemptsRemaining] = useState(initialAttemptsRemaining);
  const [canRetry, setCanRetry] = useState(null);
  const [retryAfter, setRetryAfter] = useState(null);
  const updateAttempts = data => {
    const remaining = getDiditAttemptsRemaining(data);
    if (remaining !== null) {
      setAttemptsRemaining(remaining);
      onAttemptsUpdate?.(remaining);
    }
  };
  const reportError = message => {
    setError(message);
    onError?.(message);
  };
  const closeDialog = () => {
    if (error) onError?.(error);
    onClose?.(error);
  };

  async function checkStatus() {
    const signal = controller.current?.signal;
    const data = await postDidit('status', {
      sid
    }, { signal });
    if (signal?.aborted) throw new Error('Solicitud cancelada.');
    updateAttempts(data);
    setCanRetry(typeof data.can_retry === 'boolean' ? data.can_retry : null);
    setRetryAfter(Number.isFinite(data.retry_after_seconds) && data.retry_after_seconds >= 0 ? data.retry_after_seconds : null);
    const result = interpretDiditStatus(data);
    const nextStatus = result.effectiveStatus;
    if (!result.status) {
      throw new Error('El servidor no devolvió el estado de la verificación.');
    }
    setStatus(nextStatus);
    setIdentityMatches(result.identityMatches);
    setIsVerified(result.isVerified);
    if (result.approved) onApproved();
    const failureMessage = result.identityMatches === false
      ? 'La identidad capturada no corresponde con el titular de la cuenta.'
      : getDiditFailureMessage(data);
    if (failureMessage) reportError(failureMessage);
    return nextStatus;
  }

  useEffect(() => {
    controller.current = new AbortController();
    let polling = false;
    let refreshing = false;
    let disposed = false;
    const pollStatus = async () => {
      if (polling || disposed) return;
      polling = true;
      try {
        for (let attempt = 0; attempt < 30 && !disposed; attempt += 1) {
          const currentStatus = await checkStatus();
          if (!pendingStatuses.includes(currentStatus)) return;
          await new Promise(resolve => setTimeout(resolve, 4000));
        }
        if (!disposed) reportError('La verificación sigue pendiente. El envío de tus datos permanecerá bloqueado hasta recibir la decisión.');
      } catch (requestError) {
        if (!disposed) {
          setStatus('unknown');
          setIdentityMatches(null);
          setIsVerified(false);
          setAttemptsRemaining(null);
          reportError('No se pudo consultar la verificación por un problema técnico. Inténtalo de nuevo.');
        }
      } finally {
        polling = false;
      }
    };

    const refreshStatus = async () => {
      if (disposed || refreshing || polling) return;
      refreshing = true;
      try {
        const currentStatus = await checkStatus();
        if (pendingStatuses.includes(currentStatus)) pollStatus();
      } catch (requestError) {
        if (!disposed) {
          setAttemptsRemaining(null);
          setCanRetry(null);
          setRetryAfter(null);
          setIsVerified(false);
          reportError('No se pudo consultar la verificación por un problema técnico. Inténtalo de nuevo.');
          setStatus('unknown');
        }
      } finally {
        refreshing = false;
      }
    };

    const handleReturn = () => {
      if (!document.hidden) refreshStatus();
    };

    refreshStatus();
    window.addEventListener('focus', handleReturn);
    document.addEventListener('visibilitychange', handleReturn);
    return () => {
      disposed = true;
      controller.current?.abort();
      if (sdkAbierto.current) {
        sdkAbierto.current = false;
        DiditSdk.shared.close();
      }
      window.removeEventListener('focus', handleReturn);
      document.removeEventListener('visibilitychange', handleReturn);
    };
    // Load and refresh the latest server-side decision on mount and return from Didit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function startVerification() {
    if (activeRequest.current || !retryStatuses.includes(status) || attemptsRemaining === 0 || canRetry === false || retryAfter > 0) return;
    activeRequest.current = true;
    setBusy(true);
    reportError('');
    try {
      const session = await postDidit('session', {
        sid,
        consent: true,
        consent_text_version: 'didit-kyc-2026-10'
      }, { signal: controller.current?.signal });
      if (controller.current?.signal.aborted) return;
      if (!session?.url || !session?.session_id) {
        throw new Error('El servidor no devolvió una sesión válida de verificación.');
      }
      updateAttempts(session);
      sessionStorage.setItem(DIDIT_SESSION_STORAGE_KEY, session.session_id);
      localStorage.setItem(DIDIT_RETURN_PATH_KEY, '/perfil');

      const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
        || window.matchMedia('(pointer: coarse)').matches;
      if (isMobile) {
        window.location.assign(session.url);
        return;
      }

      DiditSdk.shared.onComplete = result => {
        sdkAbierto.current = false;
        if (controller.current?.signal.aborted) return;
        localStorage.removeItem(DIDIT_RETURN_PATH_KEY);
        if (result?.type === 'completed') onFlowComplete(session.session_id);
      };
      sdkAbierto.current = true;
      await DiditSdk.shared.startVerification({
        url: session.url,
        configuration: { closeModalOnComplete: true }
      });
    } catch (requestError) {
      sdkAbierto.current = false;
      localStorage.removeItem(DIDIT_RETURN_PATH_KEY);
      if (!controller.current?.signal.aborted) reportError(getDiditMessage(requestError.responseData || requestError.response?.data, 'No se pudo iniciar la verificación por un problema técnico. Inténtalo de nuevo.'));
    } finally {
      activeRequest.current = false;
      setBusy(false);
    }
  }

  useEffect(() => {
    if (initialError) setError(initialError);
  }, [initialError]);

  const approved = status === 'Approved' && identityMatches === true && isVerified;
  const pending = pendingStatuses.includes(status) || (status === 'Approved' && !approved);

  return (
    <Stack spacing={2}>
      <Typography variant="h5">Verificación de identidad</Typography>
      <Typography variant="body2">
        Completa la verificación segura de identidad. Ya no necesitas subir por separado las fotos frontal, trasera y selfie.
      </Typography>
      {!approved && (
        <Alert severity="warning">
          {attemptsRemaining === 0
            ? 'No tienes intentos disponibles para iniciar otra verificación.'
            : attemptsRemaining === null
              ? 'Revisa que el documento se vea completo y pertenezca a la misma persona.'
              : `Intentos disponibles: ${attemptsRemaining}. Revisa que el documento se vea completo y pertenezca a la misma persona.`}
        </Alert>
      )}
      {!approved && canRetry !== null && <Typography variant="body2">{canRetry ? 'El servidor permite reintentar.' : 'El servidor no permite reintentar por ahora.'}</Typography>}
      {!approved && retryAfter !== null && retryAfter > 0 && <Typography variant="body2">{`Tiempo de espera indicado: ${retryAfter} segundos.`}</Typography>}
      {approved && <Alert severity="success">Identidad verificada correctamente.</Alert>}
      {status === 'Approved' && identityMatches === null && <Alert severity="warning">Todavía no se puede confirmar que la identidad corresponda al titular.</Alert>}
      {status === 'Approved' && identityMatches === true && !isVerified && <Alert severity="warning">El servidor aún no confirma la verificación de identidad.</Alert>}
      {!approved && pending && <Alert severity="info">Estado de verificación: {status}.</Alert>}
      {!approved && status === 'Abandoned' && <Alert severity="warning">La verificación quedó incompleta. Puedes iniciar una nueva.</Alert>}
      {!approved && !pending && status !== 'checking' && status !== 'Not Started' && status !== 'Abandoned' && (
        <Alert severity="warning">Estado de verificación: {status}. Completa o reinicia el proceso para continuar.</Alert>
      )}
      {status === 'checking' && <CircularProgress size={24} />}
      {!approved && attemptsRemaining !== 0 && (
        <FormControlLabel
          control={<Checkbox checked={consent} onChange={event => setConsent(event.target.checked)} />}
          label="Autorizo a Arani a compartir mis datos de identidad con el servicio de verificación para realizar este proceso."
        />
      )}
      {error && <Alert severity="error">{error}</Alert>}
      <Stack direction="row" spacing={1} justifyContent="flex-end">
        <Button onClick={closeDialog} disabled={busy}>Cerrar</Button>
        {!approved && attemptsRemaining !== 0 && (
          <Button variant="contained" onClick={startVerification} disabled={!consent || busy || canRetry === false || retryAfter > 0 || !retryStatuses.includes(status)}>
            {busy ? (status === 'Abandoned' ? 'Reiniciando...' : 'Verificando...') : status === 'Abandoned' ? 'Reiniciar verificación' : 'Iniciar verificación'}
          </Button>
        )}
      </Stack>
    </Stack>
  );
}

export default DiditKyc;