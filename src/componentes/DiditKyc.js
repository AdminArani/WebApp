import { useEffect, useRef, useState } from 'react';
import { DiditSdk } from '@didit-protocol/sdk-web';
import { Alert, Button, Checkbox, CircularProgress, FormControlLabel, Stack, Typography } from '@mui/material';
import { DIDIT_RETURN_PATH_KEY, DIDIT_SESSION_STORAGE_KEY, getDiditAttemptsRemaining, getDiditFailureMessage, getDiditMessage, interpretDiditStatus, postDidit } from '../funciones/diditApi';

const pendingStatuses = ['In Progress', 'Awaiting User', 'In Review', 'Resubmitted'];
const retryStatuses = ['Not Started', 'Declined', 'Expired', 'Kyc Expired'];

function DiditKyc({ sid, onApproved, onFlowComplete, onClose, onError, onAttemptsUpdate, initialError = '', initialAttemptsRemaining = null }) {
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState('checking');
  const [identityMatches, setIdentityMatches] = useState(null);
  const [busy, setBusy] = useState(false);
  const activeRequest = useRef(false);
  const controller = useRef(null);
  const [error, setError] = useState(initialError);
  const [attemptsRemaining, setAttemptsRemaining] = useState(initialAttemptsRemaining);
  const [canRetry, setCanRetry] = useState(null);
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
    const data = await postDidit('status', {
      sid
    }, { signal: controller.current?.signal });
    updateAttempts(data);
    setCanRetry(typeof data.can_retry === 'boolean' ? data.can_retry : null);
    const result = interpretDiditStatus(data);
    const nextStatus = result.effectiveStatus;
    if (!result.status) {
      throw new Error('El servidor no devolvió el estado de la verificación.');
    }
    setStatus(nextStatus);
    setIdentityMatches(result.identityMatches);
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
          updateAttempts(requestError.responseData || requestError.response?.data);
          reportError(getDiditMessage(requestError.responseData || requestError.response?.data, requestError.message));
        }
      } finally {
        polling = false;
      }
    };

    const refreshStatus = async () => {
      try {
        const currentStatus = await checkStatus();
        if (pendingStatuses.includes(currentStatus)) pollStatus();
      } catch (requestError) {
        if (!disposed) {
          updateAttempts(requestError.responseData || requestError.response?.data);
          reportError('No se pudo consultar la verificación por un problema técnico. Inténtalo de nuevo.');
          setStatus('unknown');
        }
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
      window.removeEventListener('focus', handleReturn);
      document.removeEventListener('visibilitychange', handleReturn);
    };
    // Load and refresh the latest server-side decision on mount and return from Didit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function startVerification() {
    if (activeRequest.current || !retryStatuses.includes(status) || attemptsRemaining === 0 || canRetry === false) return;
    activeRequest.current = true;
    setBusy(true);
    reportError('');
    try {
      const session = await postDidit('session', {
        sid,
        consent: true,
        consent_text_version: 'didit-kyc-2026-10'
      }, { signal: controller.current?.signal });
      updateAttempts(session);
      if (!session?.url || !session?.session_id) {
        throw new Error('El servidor no devolvió una sesión válida de verificación.');
      }
      sessionStorage.setItem(DIDIT_SESSION_STORAGE_KEY, session.session_id);
      localStorage.setItem(DIDIT_RETURN_PATH_KEY, '/perfil');

      const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
        || window.matchMedia('(pointer: coarse)').matches;
      if (isMobile) {
        window.location.assign(session.url);
        return;
      }

      DiditSdk.shared.onComplete = result => {
        localStorage.removeItem(DIDIT_RETURN_PATH_KEY);
        if (result?.type === 'completed') onFlowComplete(session.session_id);
      };
      await DiditSdk.shared.startVerification({
        url: session.url,
        configuration: { closeModalOnComplete: true }
      });
    } catch (requestError) {
      localStorage.removeItem(DIDIT_RETURN_PATH_KEY);
      updateAttempts(requestError.responseData || requestError.response?.data);
      if (!controller.current?.signal.aborted) reportError(getDiditMessage(requestError.responseData || requestError.response?.data, 'No se pudo iniciar la verificación por un problema técnico. Inténtalo de nuevo.'));
    } finally {
      activeRequest.current = false;
      setBusy(false);
    }
  }

  useEffect(() => {
    if (initialError) setError(initialError);
  }, [initialError]);

  const approved = status === 'Approved' && identityMatches === true;
  const pending = pendingStatuses.includes(status) || (status === 'Approved' && identityMatches === null);

  return (
    <Stack spacing={2}>
      <Typography variant="h5">Verificación de identidad</Typography>
      <Typography variant="body2">
        Completa la verificación segura de identidad. Ya no necesitas subir por separado las fotos frontal, trasera y selfie.
      </Typography>
      {!approved && (
        <Alert severity="warning">
          {attemptsRemaining === 0
            ? 'Alcanzaste el límite de 3 intentos. Ya no puedes iniciar otra verificación.'
            : attemptsRemaining === null
              ? 'Tienes un máximo de 3 intentos para completar la verificación. Revisa que el documento se vea completo y pertenezca a la misma persona.'
              : `Te quedan ${attemptsRemaining} de 3 intentos. Revisa que el documento se vea completo y pertenezca a la misma persona.`}
        </Alert>
      )}
      {approved && <Alert severity="success">Identidad verificada correctamente.</Alert>}
      {status === 'Approved' && identityMatches === null && <Alert severity="warning">Todavía no se puede confirmar que la identidad corresponda al titular.</Alert>}
      {!approved && pending && <Alert severity="info">Estado de verificación: {status}.</Alert>}
      {!approved && !pending && status !== 'checking' && status !== 'Not Started' && (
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
          <Button variant="contained" onClick={startVerification} disabled={!consent || busy || canRetry === false || !retryStatuses.includes(status)}>
            {busy ? 'Verificando...' : 'Iniciar verificación'}
          </Button>
        )}
      </Stack>
    </Stack>
  );
}

export default DiditKyc;