import axios from 'axios';
import config from '../config';

const diditBaseUrl = `${config.apiUrl}/api/didit`;

export const DIDIT_SESSION_STORAGE_KEY = 'arani_didit_session_id';
export const DIDIT_RETURN_PATH_KEY = 'arani_didit_return_path';

export function getDiditMessage(data, fallback = 'No se pudo completar la verificación.') {
  const message = data?.payload?.message || data?.message || fallback;
  return String(message).replace(/didit/gi, 'servicio de verificación');
}

export async function postDidit(endpoint, body) {
  const response = await axios.post(`${diditBaseUrl}/${endpoint}.php`, body, {
    withCredentials: true,
    headers: { 'Content-Type': 'application/json' }
  });

  if (response.data?.status !== 'OK') {
    throw new Error(getDiditMessage(response.data));
  }

  return response.data?.payload?.data;
}