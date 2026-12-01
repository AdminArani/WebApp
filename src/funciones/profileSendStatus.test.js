import axios from 'axios';
import { getProfileSendStatus, parseProfileSendStatus } from './profileSendStatus';

jest.mock('axios', () => ({ post: jest.fn(), defaults: {} }));

test.each([
  ['PENDING', false, 'PENDING'],
  ['PROCESSING', false, 'PROCESSING'],
  ['COMPLETED', true, 'COMPLETED'],
  ['COMPLETED', false, 'PROCESSING'],
  ['COMPLETED', 'true', 'PROCESSING'],
  ['FAILED', false, 'FAILED'],
  ['NEEDS_RECONCILIATION', false, 'NEEDS_RECONCILIATION'],
  ['NOT_STARTED', false, 'NOT_STARTED']
])('interpreta %s con scores_synced=%s', (syncStatus, scoresSynced, expected) => {
  expect(parseProfileSendStatus({ status: 'OK', payload: { data: { sync_status: syncStatus, scores_synced: scoresSynced } } })).toBe(expected);
});

test('rechaza respuestas incompletas o con error', () => {
  expect(() => parseProfileSendStatus({ status: 'ER' })).toThrow();
  expect(() => parseProfileSendStatus({ status: 'OK', payload: { data: {} } })).toThrow();
  expect(() => parseProfileSendStatus({ status: 'OK', payload: { data: { sync_status: null } } })).toThrow();
});

test('consulta el estado por POST con sid y sin reenviar el perfil', async () => {
  axios.post.mockResolvedValue({ data: { status: 'OK', payload: { data: { sync_status: 'PROCESSING', scores_synced: false } } } });
  const controller = new AbortController();
  await expect(getProfileSendStatus('sesion', controller.signal)).resolves.toBe('PROCESSING');
  expect(axios.post).toHaveBeenCalledWith(expect.stringContaining('/api/app/getProfileSendStatus.php'), { sid: 'sesion' }, expect.objectContaining({ signal: controller.signal, withCredentials: true }));
});