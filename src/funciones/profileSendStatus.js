import axios from 'axios';
import config from '../config';

export function parseProfileSendStatus(data) {
  if (data?.status !== 'OK' || !data?.payload?.data || typeof data.payload.data !== 'object') {
    throw new Error('No se pudo confirmar el estado del envío.');
  }
  const { sync_status: syncStatus, scores_synced: scoresSynced } = data.payload.data;
  if (syncStatus === 'NOT_STARTED') return 'NOT_STARTED';
  if (syncStatus === 'PENDING' || syncStatus === 'PROCESSING') return syncStatus;
  if (syncStatus === 'COMPLETED') return scoresSynced === true ? 'COMPLETED' : 'PROCESSING';
  if (syncStatus === 'FAILED' || syncStatus === 'NEEDS_RECONCILIATION') return syncStatus;
  throw new Error('El servidor devolvió un estado de envío desconocido.');
}

export async function getProfileSendStatus(sid, signal) {
  const response = await axios.post(`${config.apiUrl}/api/app/getProfileSendStatus.php`, { sid }, {
    signal,
    withCredentials: true,
    suppressHttpErrorModal: true
  });
  return parseProfileSendStatus(response.data);
}