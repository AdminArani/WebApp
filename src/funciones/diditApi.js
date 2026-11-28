import axios from 'axios';
import config from '../config';

const diditBaseUrl = `${config.apiUrl}/api/didit`;

export const DIDIT_SESSION_STORAGE_KEY = 'arani_didit_session_id';
export const DIDIT_RETURN_PATH_KEY = 'arani_didit_return_path';
export const DIDIT_ERROR_STORAGE_KEY = 'arani_didit_error';

export const DIDIT_STATUSES = ['Not Started', 'In Progress', 'In Review', 'Awaiting User', 'Approved', 'Declined', 'Resubmitted', 'Expired', 'Kyc Expired'];

export function interpretDiditStatus(data) {
  const rawStatus = data?.didit_status ?? data?.verification_status;
  const identityMatches = data?.identity_matches === true ? true : data?.identity_matches === false ? false : null;
  const status = DIDIT_STATUSES.includes(rawStatus) ? rawStatus : null;
  const approved = status === 'Approved' && identityMatches === true;
  const effectiveStatus = identityMatches === false ? 'Declined' : status;
  return { status, effectiveStatus, identityMatches, approved };
}

export function getDiditMessage(data, fallback = 'No se pudo completar la verificación.') {
  const message = data?.payload?.data?.message
    || data?.payload?.message
    || data?.message
    || data?.reason
    || data?.decline_reason
    || data?.error_description
    || data?.error?.message
    || fallback;
  return String(message).replace(/didit/gi, 'servicio de verificación');
}

export function getDiditFailureMessage(data) {
  const details = data?.payload?.data || data?.payload || data;
  const rawStatus = String(details?.verification_status || details?.status || '');
  const status = rawStatus.toLowerCase();
  const failurePattern = /declin|reject|fail|mismatch|expired|invalid identity|no pertenece|no coincide|no corresponde/;
  const reasonFields = [details?.code, details?.reason, details?.decline_reason, details?.message, details?.error_description]
    .filter(Boolean);
  const reason = reasonFields.join(' ').toLowerCase();
  if (!failurePattern.test(`${status} ${reason}`)) return '';

  const descriptiveStatus = rawStatus.length > 18 && failurePattern.test(status)
    ? rawStatus
    : '';
  const fallback = /mismatch|invalid identity|no pertenece|no coincide|no corresponde/.test(`${status} ${reason}`)
    ? 'La identidad no coincide con el titular de la cuenta. Verifica los datos e inténtalo de nuevo.'
    : 'La verificación no fue aprobada. Revisa los datos de identidad e inténtalo de nuevo.';
  const failureMessage = descriptiveStatus
    || details?.message
    || details?.decline_reason
    || details?.reason
    || details?.error_description
    || '';
  return getDiditMessage({ ...details, message: failureMessage }, fallback);
}

export function getDiditAttemptsRemaining(data) {
  const details = data?.payload?.data || data?.payload || data;
  const remaining = details?.attempts_remaining
    ?? details?.remaining_attempts
    ?? details?.remainingAttempts
    ?? details?.attemptsLeft;
  if (remaining !== undefined && remaining !== null && Number.isFinite(Number(remaining))) {
    return Math.max(0, Number(remaining));
  }

  const used = details?.attempts_used ?? details?.attempt_count ?? details?.attemptsUsed ?? details?.attemptCount;
  const maximum = details?.max_attempts ?? details?.attempt_limit ?? details?.maxAttempts ?? 3;
  if (used !== undefined && used !== null && Number.isFinite(Number(used)) && Number.isFinite(Number(maximum))) {
    return Math.max(0, Number(maximum) - Number(used));
  }

  const code = String(details?.code || data?.code || '').toUpperCase();
  if (['MAX_ATTEMPTS', 'ATTEMPTS_EXHAUSTED', 'ATTEMPT_LIMIT_REACHED', 'MAX_ATTEMPTS_REACHED'].includes(code)) {
    return 0;
  }
  return null;
}

export async function postDidit(endpoint, body, options = {}) {
  const response = await axios.post(`${diditBaseUrl}/${endpoint}.php`, body, {
    signal: options.signal,
    withCredentials: true,
    headers: { 'Content-Type': 'application/json' }
  });

  if (response.data?.status !== 'OK') {
    const error = new Error(getDiditMessage(response.data));
    error.responseData = response.data;
    throw error;
  }

  if (!response.data?.payload?.data || typeof response.data.payload.data !== 'object') {
    throw new Error('El servidor no devolvió datos de verificación válidos.');
  }
  return response.data.payload.data;
}