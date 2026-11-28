import axios from 'axios';
import { getDiditAttemptsRemaining, interpretDiditStatus, postDidit } from './diditApi';

jest.mock('axios', () => ({ post: jest.fn(), defaults: {} }));

describe('interpretDiditStatus', () => {
  test.each([
    [{ didit_status: 'Approved', identity_matches: true }, true, 'Approved'],
    [{ didit_status: 'Approved', identity_matches: false }, false, 'Declined'],
    [{ didit_status: 'Approved', identity_matches: null }, false, 'Approved'],
    [{ didit_status: 'Approved' }, false, 'Approved'],
    [{ verification_status: 'Declined', identity_matches: true }, false, 'Declined'],
    [{ didit_status: 'In Review', identity_matches: true }, false, 'In Review'],
    [{ didit_status: 'Not Started', identity_matches: null }, false, 'Not Started'],
    [{ didit_status: 'In Progress', identity_matches: null }, false, 'In Progress'],
    [{ didit_status: 'Awaiting User', identity_matches: null }, false, 'Awaiting User'],
    [{ didit_status: 'Resubmitted', identity_matches: true }, false, 'Resubmitted'],
    [{ didit_status: 'Expired', identity_matches: true }, false, 'Expired'],
    [{ didit_status: 'Declined', identity_matches: false }, false, 'Declined'],
    [{ didit_status: 'Kyc Expired', identity_matches: true }, false, 'Kyc Expired']
  ])('interpreta %o sin aprobar por defecto', (data, approved, effectiveStatus) => {
    expect(interpretDiditStatus(data)).toMatchObject({ approved, effectiveStatus });
  });

  test('un rechazo posterior no conserva una aprobación histórica', () => {
    expect(interpretDiditStatus({ didit_status: 'Approved', identity_matches: true }).approved).toBe(true);
    expect(interpretDiditStatus({ didit_status: 'Declined', identity_matches: false }).approved).toBe(false);
  });
});

describe('postDidit', () => {
  beforeEach(() => axios.post.mockReset());

  test('acepta exclusivamente una respuesta OK con datos', async () => {
    axios.post.mockResolvedValue({ data: { status: 'OK', payload: { data: { didit_status: 'Approved', identity_matches: true } } } });
    await expect(postDidit('status', { sid: 'test' })).resolves.toMatchObject({ didit_status: 'Approved', identity_matches: true });
  });

  test('rechaza un error de aplicación y conserva la respuesta', async () => {
    const data = { status: 'ER', payload: { code: 'DIDIT_NOT_APPROVED', message: 'Pendiente' } };
    axios.post.mockResolvedValue({ data });
    await expect(postDidit('status', {})).rejects.toMatchObject({ message: 'Pendiente', responseData: data });
  });

  test('rechaza una respuesta OK incompleta', async () => {
    axios.post.mockResolvedValue({ data: { status: 'OK' } });
    await expect(postDidit('status', {})).rejects.toThrow('datos de verificación válidos');
  });

  test('propaga errores HTTP o de conexión sin inventar un rechazo', async () => {
    axios.post.mockRejectedValue(new Error('Network Error'));
    await expect(postDidit('status', {})).rejects.toThrow('Network Error');
  });

  test('envía señal de cancelación a Axios', async () => {
    const controller = new AbortController();
    axios.post.mockResolvedValue({ data: { status: 'OK', payload: { data: {} } } });
    await postDidit('status', {}, { signal: controller.signal });
    expect(axios.post.mock.calls[0][2].signal).toBe(controller.signal);
  });
});

describe('intentos informados por el servidor', () => {
  test('no inventa un contador cuando no viene en la respuesta', () => {
    expect(getDiditAttemptsRemaining({ didit_status: 'Not Started' })).toBeNull();
  });
  test('reconoce intentos agotados', () => {
    expect(getDiditAttemptsRemaining({ attempts_remaining: 0 })).toBe(0);
  });
});