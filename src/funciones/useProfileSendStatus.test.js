import { act, renderHook, waitFor } from '@testing-library/react';
import useProfileSendStatus from './useProfileSendStatus';
import { getProfileSendStatus } from './profileSendStatus';

jest.mock('axios', () => ({ post: jest.fn(), defaults: {} }));
jest.mock('./profileSendStatus', () => ({ getProfileSendStatus: jest.fn() }));

beforeEach(() => getProfileSendStatus.mockReset());

test.each(['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED', 'NEEDS_RECONCILIATION'])(
  'recupera %s del servidor al montar o recargar', async status => {
    getProfileSendStatus.mockResolvedValue(status);
    const first = renderHook(() => useProfileSendStatus('usuario'));
    await waitFor(() => expect(first.result.current.status).toBe(status));
    first.unmount();
    const reloaded = renderHook(() => useProfileSendStatus('usuario'));
    await waitFor(() => expect(reloaded.result.current.status).toBe(status));
    expect(getProfileSendStatus).toHaveBeenCalledTimes(2);
  }
);

test('recupera procesamiento y consulta hasta que el servidor confirme éxito', async () => {
  jest.useFakeTimers();
  try {
    getProfileSendStatus.mockResolvedValueOnce('PENDING').mockResolvedValueOnce('COMPLETED');
    const { result } = renderHook(() => useProfileSendStatus('usuario'));
    await act(async () => {});
    expect(result.current.status).toBe('PENDING');
    await act(async () => { jest.advanceTimersByTime(5000); });
    expect(result.current.status).toBe('COMPLETED');
    expect(getProfileSendStatus).toHaveBeenCalledTimes(2);
  } finally {
    jest.useRealTimers();
  }
});

test.each(['PENDING', 'PROCESSING'])('al recargar con job %s retoma el seguimiento hasta COMPLETED', async status => {
  jest.useFakeTimers();
  try {
    getProfileSendStatus.mockResolvedValueOnce(status).mockResolvedValueOnce('COMPLETED');
    const reloadedPage = renderHook(() => useProfileSendStatus('usuario'));
    await act(async () => { await Promise.resolve(); await Promise.resolve(); });
    expect(reloadedPage.result.current.status).toBe(status);
    expect(getProfileSendStatus).toHaveBeenCalledTimes(1);

    await act(async () => {
      jest.advanceTimersByTime(5000);
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(reloadedPage.result.current.status).toBe('COMPLETED');
    expect(getProfileSendStatus).toHaveBeenCalledTimes(2);
  } finally {
    jest.useRealTimers();
  }
});

test('mantiene consulta en FAILED y recupera COMPLETED cuando la página vuelve al foco', async () => {
  getProfileSendStatus.mockResolvedValueOnce('FAILED').mockResolvedValueOnce('COMPLETED');
  const { result } = renderHook(() => useProfileSendStatus('usuario'));

  await waitFor(() => expect(result.current.status).toBe('FAILED'));
  await act(async () => { window.dispatchEvent(new Event('focus')); });

  await waitFor(() => expect(result.current.status).toBe('COMPLETED'));
  expect(getProfileSendStatus).toHaveBeenCalledTimes(2);
});

test('al reingresar vuelve a consultar FAILED y refleja la recuperación del servidor', async () => {
  getProfileSendStatus.mockResolvedValueOnce('FAILED').mockResolvedValueOnce('COMPLETED');
  const firstVisit = renderHook(() => useProfileSendStatus('usuario'));
  await waitFor(() => expect(firstVisit.result.current.status).toBe('FAILED'));
  firstVisit.unmount();

  const reentry = renderHook(() => useProfileSendStatus('usuario'));
  await waitFor(() => expect(reentry.result.current.status).toBe('COMPLETED'));
  expect(getProfileSendStatus).toHaveBeenCalledTimes(2);
});

test('NEEDS_RECONCILIATION no se reconsulta automáticamente', async () => {
  jest.useFakeTimers();
  try {
    getProfileSendStatus.mockResolvedValue('NEEDS_RECONCILIATION');
    const { result } = renderHook(() => useProfileSendStatus('usuario'));
    await act(async () => {});
    expect(result.current.status).toBe('NEEDS_RECONCILIATION');
    await act(async () => { jest.advanceTimersByTime(15000); });
    expect(getProfileSendStatus).toHaveBeenCalledTimes(1);
  } finally {
    jest.useRealTimers();
  }
});

test('FAILED deja de consultarse a los cinco minutos y escala a soporte', async () => {
  jest.useFakeTimers();
  try {
    getProfileSendStatus.mockResolvedValue('FAILED');
    const { result } = renderHook(() => useProfileSendStatus('usuario'));
    await act(async () => {});
    expect(result.current.status).toBe('FAILED');

    for (let attempt = 0; attempt < 60; attempt += 1) {
      await act(async () => {
        jest.advanceTimersByTime(5000);
        await Promise.resolve();
        await Promise.resolve();
      });
    }

    expect(result.current.status).toBe('FAILED_SUPPORT');
    const callsAtEscalation = getProfileSendStatus.mock.calls.length;
    await act(async () => { jest.advanceTimersByTime(15000); });
    expect(getProfileSendStatus).toHaveBeenCalledTimes(callsAtEscalation);
  } finally {
    jest.useRealTimers();
  }
});

test('un cambio de cuenta descarta una respuesta anterior', async () => {
  let resolveFirst;
  getProfileSendStatus.mockImplementation(sid => sid === 'usuario-a'
    ? new Promise(resolve => { resolveFirst = resolve; })
    : Promise.resolve('FAILED'));
  const { result, rerender } = renderHook(({ sid }) => useProfileSendStatus(sid), { initialProps: { sid: 'usuario-a' } });
  rerender({ sid: 'usuario-b' });
  await waitFor(() => expect(result.current.status).toBe('FAILED'));
  await act(async () => { resolveFirst('COMPLETED'); });
  expect(result.current.status).toBe('FAILED');
});

test('un fallo de consulta bloquea hasta confirmar el estado', async () => {
  getProfileSendStatus.mockRejectedValue(new Error('Network Error'));
  const { result } = renderHook(() => useProfileSendStatus('usuario'));
  await waitFor(() => expect(result.current.status).toBe('UNAVAILABLE'));
});