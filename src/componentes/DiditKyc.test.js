import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import DiditKyc from './DiditKyc';
import { postDidit } from '../funciones/diditApi';

jest.mock('axios', () => ({ post: jest.fn(), defaults: {} }));
jest.mock('@didit-protocol/sdk-web', () => ({ DiditSdk: { shared: { startVerification: jest.fn() } } }));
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
  expect(await screen.findByText(/límite de 3 intentos/i)).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /iniciar verificación/i })).not.toBeInTheDocument();
});

test('respeta la prohibición de reintento del servidor', async () => {
  postDidit.mockResolvedValue({ didit_status: 'Declined', identity_matches: false, attempts_remaining: 2, can_retry: false });
  render(<DiditKyc {...makeProps()} />);
  await screen.findByText(/te quedan 2 de 3 intentos/i);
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
});