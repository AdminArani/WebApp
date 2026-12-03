import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import DiditKyc from './DiditKyc';
import { postDidit } from '../funciones/diditApi';
import { DiditSdk } from '@didit-protocol/sdk-web';

jest.mock('axios', () => ({ post: jest.fn(), defaults: {} }));
jest.mock('@didit-protocol/sdk-web', () => ({ DiditSdk: { shared: { startVerification: jest.fn(), close: jest.fn() } } }));
jest.mock('../funciones/diditApi', () => ({
  ...jest.requireActual('../funciones/diditApi'),
  postDidit: jest.fn()
}));

const makeProps = () => ({
  sid: 'test',
  onApproved: jest.fn(),
  onFlowComplete: jest.fn(),
  onClose: jest.fn(),
  onError: jest.fn(),
  onAttemptsUpdate: jest.fn()
});

beforeEach(() => {
  postDidit.mockReset();
  DiditSdk.shared.startVerification.mockReset();
  DiditSdk.shared.close.mockReset();
  sessionStorage.clear();
});

test('no aprueba si la identidad no coincide', async () => {
  postDidit.mockResolvedValue({ didit_status: 'Approved', identity_matches: false });
  const props = makeProps();
  render(<DiditKyc {...props} />);
  await waitFor(() => expect(props.onError).toHaveBeenCalledWith(expect.stringContaining('no corresponde')));
  expect(props.onApproved).not.toHaveBeenCalled();
});

test('no aprueba si no se conoce la identidad', async () => {
  postDidit.mockResolvedValue({ didit_status: 'Approved', identity_matches: null });
  const props = makeProps();
  render(<DiditKyc {...props} />);
  await waitFor(() => expect(screen.queryByRole('progressbar')).not.toBeInTheDocument());
  expect(props.onApproved).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: /iniciar verificación/i })).toBeDisabled();
});

test('impide iniciar una segunda sesión mientras está pendiente', async () => {
  postDidit.mockResolvedValue({ didit_status: 'In Review', identity_matches: null });
  render(<DiditKyc {...makeProps()} />);
  await waitFor(() => expect(screen.getByText(/estado de verificación/i)).toBeInTheDocument());
  fireEvent.click(screen.getByRole('checkbox'));
  expect(screen.getByRole('button', { name: /iniciar verificación/i })).toBeDisabled();
  expect(postDidit.mock.calls.every(([endpoint]) => endpoint === 'status')).toBe(true);
});

test('no ofrece más intentos cuando el servidor indica cero', async () => {
  postDidit.mockResolvedValue({ didit_status: 'Declined', identity_matches: false, attempts_remaining: 0 });
  render(<DiditKyc {...makeProps()} />);
  expect(await screen.findByText(/no tienes intentos disponibles/i)).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /iniciar verificación/i })).not.toBeInTheDocument();
});

test('respeta la prohibición de reintento del servidor', async () => {
  postDidit.mockResolvedValue({ didit_status: 'Declined', identity_matches: false, attempts_remaining: 2, can_retry: false });
  render(<DiditKyc {...makeProps()} />);
  await screen.findByText(/intentos disponibles: 2/i);
  fireEvent.click(screen.getByRole('checkbox'));
  expect(screen.getByRole('button', { name: /iniciar verificación/i })).toBeDisabled();
});

test('un fallo técnico de estado no consume intentos ni aprueba', async () => {
  postDidit.mockRejectedValue(new Error('Network Error'));
  const props = makeProps();
  render(<DiditKyc {...props} />);
  await waitFor(() => expect(props.onError).toHaveBeenCalledWith(expect.stringContaining('problema técnico')));
  expect(props.onAttemptsUpdate).not.toHaveBeenCalled();
  expect(props.onApproved).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: /iniciar verificación/i })).toBeDisabled();
});

test('un doble clic no crea dos sesiones', async () => {
  postDidit.mockImplementation(endpoint => endpoint === 'status'
    ? Promise.resolve({ didit_status: 'Not Started', identity_matches: null })
    : new Promise(() => {}));
  render(<DiditKyc {...makeProps()} />);
  await waitFor(() => expect(screen.queryByRole('progressbar')).not.toBeInTheDocument());
  fireEvent.click(screen.getByRole('checkbox'));
  const button = screen.getByRole('button', { name: /iniciar verificación/i });
  fireEvent.click(button);
  fireEvent.click(button);
  expect(postDidit.mock.calls.filter(([endpoint]) => endpoint === 'session')).toHaveLength(1);
  expect(postDidit.mock.calls.find(([endpoint]) => endpoint === 'session')[1]).toEqual({
    sid: 'test',
    consent: true,
    consent_text_version: 'didit-kyc-2026-10'
  });
});

test('permite crear sesión si no hay estado y el servidor autoriza reintentar', async () => {
  postDidit.mockImplementation(endpoint => endpoint === 'status'
    ? Promise.resolve({ didit_status: null, identity_matches: null, is_verified: false, attempts_remaining: 3, can_retry: true })
    : new Promise(() => {}));
  render(<DiditKyc {...makeProps()} />);
  await screen.findByText(/intentos disponibles: 3/i);
  fireEvent.click(screen.getByRole('checkbox'));
  const button = screen.getByRole('button', { name: /iniciar verificación/i });
  expect(button).toBeEnabled();
  fireEvent.click(button);
  expect(postDidit.mock.calls.filter(([endpoint]) => endpoint === 'session')).toHaveLength(1);
});

test('permite reiniciar una verificación Abandoned como incompleta, no rechazada', async () => {
  postDidit.mockImplementation(endpoint => endpoint === 'status'
    ? Promise.resolve({ didit_status: 'Abandoned', identity_matches: null, is_verified: false, attempts_remaining: 2, can_retry: true })
    : Promise.resolve({ session_id: 'session-restarted', url: 'https://example.com/verify' }));
  DiditSdk.shared.startVerification.mockReturnValue(new Promise(() => {}));
  const originalMatchMedia = window.matchMedia;
  window.matchMedia = () => ({ matches: false });
  try {
    const props = makeProps();
    render(<DiditKyc {...props} />);

    expect(await screen.findByText(/verificación quedó incompleta/i)).toBeInTheDocument();
    expect(props.onError).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: 'Reiniciar verificación' }));

    await waitFor(() => expect(postDidit).toHaveBeenCalledWith('session', expect.objectContaining({ sid: 'test', consent: true }), expect.any(Object)));
    expect(props.onError.mock.calls.every(([message]) => !message)).toBe(true);
  } finally {
    window.matchMedia = originalMatchMedia;
  }
});

test('cierra el modal del SDK si el componente se desmonta mientras está abierto', async () => {
  postDidit.mockImplementation(endpoint => endpoint === 'status'
    ? Promise.resolve({ didit_status: 'Not Started', identity_matches: null })
    : Promise.resolve({ session_id: 'session-test', url: 'https://example.com/verify' }));
  DiditSdk.shared.startVerification.mockReturnValue(new Promise(() => {}));
  const originalMatchMedia = window.matchMedia;
  window.matchMedia = () => ({ matches: false });
  try {
    const view = render(<DiditKyc {...makeProps()} />);
    await waitFor(() => expect(screen.queryByRole('progressbar')).not.toBeInTheDocument());
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: /iniciar verificación/i }));
    await waitFor(() => expect(DiditSdk.shared.startVerification).toHaveBeenCalledWith(expect.objectContaining({
      configuration: { closeModalOnComplete: true }
    })));
    view.unmount();
    expect(DiditSdk.shared.close).toHaveBeenCalledTimes(1);
  } finally {
    window.matchMedia = originalMatchMedia;
  }
});

test('conserva /perfil para el retorno cuando Didit termina y el SDK dispara Continuar', async () => {
  postDidit.mockImplementation(endpoint => endpoint === 'status'
    ? Promise.resolve({ didit_status: 'Not Started', identity_matches: null })
    : Promise.resolve({ session_id: 'session-return', url: 'https://example.com/verify' }));
  DiditSdk.shared.startVerification.mockResolvedValue(undefined);
  const originalMatchMedia = window.matchMedia;
  window.matchMedia = () => ({ matches: false });
  try {
    const props = makeProps();
    render(<DiditKyc {...props} />);
    await waitFor(() => expect(screen.queryByRole('progressbar')).not.toBeInTheDocument());
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: /iniciar verificación/i }));
    await waitFor(() => expect(DiditSdk.shared.startVerification).toHaveBeenCalled());
    expect(localStorage.getItem('arani_didit_return_path')).toBe('/perfil');

    await act(async () => { DiditSdk.shared.onComplete({ type: 'completed' }); });

    expect(props.onFlowComplete).toHaveBeenCalledWith('session-return');
    expect(localStorage.getItem('arani_didit_return_path')).toBe('/perfil');
  } finally {
    window.matchMedia = originalMatchMedia;
  }
});

test('requiere is_verified verdadero para mostrar aprobación', async () => {
  postDidit.mockResolvedValue({ didit_status: 'Approved', identity_matches: true, is_verified: false });
  const props = makeProps();
  render(<DiditKyc {...props} />);
  expect(await screen.findByText(/servidor aún no confirma/i)).toBeInTheDocument();
  expect(props.onApproved).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: /iniciar verificación/i })).toBeDisabled();
});

test('muestra la espera y bloquea reintentos durante el plazo', async () => {
  postDidit.mockResolvedValue({ didit_status: 'Declined', identity_matches: false, attempts_remaining: 2, can_retry: true, retry_after_seconds: 45 });
  render(<DiditKyc {...makeProps()} />);
  expect(await screen.findByText(/45 segundos/i)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('checkbox'));
  expect(screen.getByRole('button', { name: /iniciar verificación/i })).toBeDisabled();
});

test('el fallo técnico al iniciar no actualiza el contador', async () => {
  postDidit.mockImplementation(endpoint => endpoint === 'status'
    ? Promise.resolve({ didit_status: 'Not Started', identity_matches: null, attempts_remaining: 3 })
    : Promise.reject({ response: { data: { status: 'ER', payload: { attempts_remaining: 2 } } } }));
  const props = makeProps();
  render(<DiditKyc {...props} />);
  await screen.findByText(/intentos disponibles: 3/i);
  fireEvent.click(screen.getByRole('checkbox'));
  fireEvent.click(screen.getByRole('button', { name: /iniciar verificación/i }));
  await waitFor(() => expect(props.onError).toHaveBeenCalledWith(expect.stringContaining('problema técnico')));
  expect(props.onAttemptsUpdate).toHaveBeenCalledTimes(1);
  expect(props.onAttemptsUpdate).toHaveBeenCalledWith(3);
});

test('ignora una respuesta tardía después de cerrar la sesión', async () => {
  let resolveStatus;
  postDidit.mockReturnValue(new Promise(resolve => { resolveStatus = resolve; }));
  const props = makeProps();
  const view = render(<DiditKyc {...props} />);
  view.unmount();
  resolveStatus({ didit_status: 'Approved', identity_matches: true, is_verified: true });
  await waitFor(() => expect(props.onApproved).not.toHaveBeenCalled());
});

test('dos instancias consultan su propia sesión y no comparten aprobación', async () => {
  postDidit.mockImplementation((endpoint, body) => Promise.resolve(body.sid === 'cuenta-a'
    ? { didit_status: 'Approved', identity_matches: true, is_verified: true }
    : { didit_status: 'Declined', identity_matches: false, is_verified: false }));
  const first = { ...makeProps(), sid: 'cuenta-a' };
  const second = { ...makeProps(), sid: 'cuenta-b' };
  render(<><DiditKyc {...first} /><DiditKyc {...second} /></>);
  await waitFor(() => expect(first.onApproved).toHaveBeenCalled());
  await waitFor(() => expect(second.onError).toHaveBeenCalledWith(expect.stringContaining('no corresponde')));
  expect(second.onApproved).not.toHaveBeenCalled();
  expect(postDidit.mock.calls.map(([, body]) => body.sid)).toEqual(expect.arrayContaining(['cuenta-a', 'cuenta-b']));
});

test('una actualización repetida consulta de nuevo y respeta el estado vigente', async () => {
  postDidit.mockResolvedValue({ didit_status: 'Not Started', identity_matches: null, is_verified: false });
  const props = makeProps();
  render(<DiditKyc {...props} />);
  await waitFor(() => expect(screen.queryByRole('progressbar')).not.toBeInTheDocument());
  postDidit.mockResolvedValue({ didit_status: 'Declined', identity_matches: false, is_verified: false });
  await act(async () => { fireEvent.focus(window); });
  await waitFor(() => expect(props.onError).toHaveBeenCalledWith(expect.stringContaining('no corresponde')));
  await act(async () => { fireEvent.focus(window); });
  await waitFor(() => expect(postDidit.mock.calls.filter(([endpoint]) => endpoint === 'status').length).toBeGreaterThanOrEqual(3));
  expect(props.onApproved).not.toHaveBeenCalled();
});