import React from 'react';
import axios from 'axios';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { createTheme, ThemeProvider } from '@mui/material/styles';
import { AppContext } from './App';
import Perfil from './Perfil';
import { postDidit, DIDIT_RETURN_PATH_KEY, DIDIT_SESSION_STORAGE_KEY } from './funciones/diditApi';

jest.mock('axios', () => ({ request: jest.fn(), post: jest.fn(), defaults: {} }));
jest.mock('./config', () => ({ apiUrl: 'https://example.test' }));
jest.mock('./App', () => ({ AppContext: require('react').createContext(null) }));
jest.mock('./componentes/DiditKyc', () => () => <div>Autorización de identidad</div>);
jest.mock('./componentes/BarraApp', () => () => null);
jest.mock('./componentes/BarraFinal', () => () => null);
jest.mock('./funciones/diditApi', () => ({
  ...jest.requireActual('./funciones/diditApi'),
  postDidit: jest.fn()
}));

test.each([
  ['Declined', false, /reintentar verificación/i],
  ['Not Started', null, /iniciar verificación/i],
  [null, null, /iniciar verificación/i]
])('una sesión anterior no cierra el diálogo con estado %s y reintento permitido', async (status, identityMatches, buttonName) => {
  localStorage.setItem(DIDIT_RETURN_PATH_KEY, '/perfil');
  sessionStorage.setItem(DIDIT_SESSION_STORAGE_KEY, 'sesion-anterior');
  axios.request.mockImplementation(({ url }) => {
    if (url.includes('getProfile.php')) return Promise.resolve({ data: { status: 'OK', payload: { data: { customer_id: 'cliente', status: '0' } }, files: [], csas: '' } });
    if (url.includes('getCSAS.php')) return Promise.resolve({ data: { status: 'OK', payload: { data: [] } } });
    return Promise.resolve({ data: { status: 'OK', payload: { data: {} } } });
  });
  postDidit.mockResolvedValue({ didit_status: status, identity_matches: identityMatches, is_verified: false, attempts_remaining: 3, can_retry: true });

  render(<AppContext.Provider value={{ logeado: { token: 'sesion-usuario' }, set_logeado: jest.fn() }}>
    <ThemeProvider theme={createTheme()}><MemoryRouter><Perfil /></MemoryRouter></ThemeProvider>
  </AppContext.Provider>);

  const retry = await screen.findByRole('button', { name: buttonName });
  expect(retry).toBeEnabled();
  fireEvent.click(retry);
  expect(await screen.findByText('Autorización de identidad')).toBeInTheDocument();
  await act(async () => { fireEvent.focus(window); });
  await waitFor(() => expect(postDidit).toHaveBeenCalledTimes(2));
  expect(screen.getByText('Autorización de identidad')).toBeInTheDocument();
  localStorage.removeItem(DIDIT_RETURN_PATH_KEY);
  sessionStorage.removeItem(DIDIT_SESSION_STORAGE_KEY);
});

test('un envío pendiente muestra procesamiento y consulta hasta completar sin reenviar', async () => {
  localStorage.setItem(DIDIT_RETURN_PATH_KEY, '/perfil');
  const profile = {
    customer_id: 'cliente', status: '0', income_status: 'empleado', bank: '1', marital_status: '1', income: '100',
    home_status: '1', region: '1', county: '1', city: '1', dependents: '0', education: '1', workplace: 'empresa',
    workplace_position: 'puesto', work_region: '1', work_county: '1', workplace_address: 'direccion', work_experience: '2020-01-01',
    ref_tipo_per: 'amigo', ref_nom_per: 'persona', ref_tel_per: '12345678', ref_correo_per: 'persona@example.test',
    ref_tipo_lab: 'jefe', ref_nom_lab: 'persona', ref_tel_lab: '87654321', ref_correo_lab: 'trabajo@example.test'
  };
  let sendStatus = 'NOT_STARTED';
  axios.request.mockImplementation(({ url }) => {
    if (url.includes('getProfile.php')) return Promise.resolve({ data: { status: 'OK', payload: { data: profile }, files: [], csas: '' } });
    if (url.includes('getCSAS.php')) return Promise.resolve({ data: { status: 'OK', payload: { data: [] } } });
    if (url.includes('send_confirmdata.php')) {
      sendStatus = 'PENDING';
      return Promise.resolve({ data: { status: 'OK', payload: { data: { sync_status: 'PENDING', scores_synced: false } } } });
    }
    return Promise.resolve({ data: { status: 'OK', payload: { data: {} } } });
  });
  axios.post.mockImplementation(url => url.includes('getProfileSendStatus.php')
    ? Promise.resolve({ data: { status: 'OK', payload: { data: { sync_status: sendStatus, scores_synced: sendStatus === 'COMPLETED' } } } })
    : Promise.resolve({ data: 'Approve' }));
  postDidit.mockResolvedValue({ didit_status: 'Approved', identity_matches: true, is_verified: true });

  render(<AppContext.Provider value={{ logeado: { token: 'sesion-usuario' }, set_logeado: jest.fn() }}>
    <ThemeProvider theme={createTheme()}><MemoryRouter><Perfil /></MemoryRouter></ThemeProvider>
  </AppContext.Provider>);

  const send = await screen.findByRole('button', { name: /enviar a validar mis datos/i });
  await waitFor(() => expect(send).toBeEnabled());
  fireEvent.click(send);
  fireEvent.click(screen.getByRole('button', { name: 'Confirmo' }));
  const confirmSend = await screen.findByRole('button', { name: 'Enviar perfil a validar' });
  await act(async () => { fireEvent.click(confirmSend); });
  await waitFor(() => expect(screen.getAllByText('Procesando').length).toBeGreaterThan(0));
  expect(screen.queryByText('Solicitud enviada correctamente.')).not.toBeInTheDocument();
  expect(axios.request.mock.calls.filter(([config]) => config.url.includes('send_confirmdata.php'))).toHaveLength(1);
  sendStatus = 'COMPLETED';
  await act(async () => { fireEvent.focus(window); });
  expect(await screen.findByText('Solicitud enviada correctamente.')).toBeInTheDocument();
  expect(axios.request.mock.calls.filter(([config]) => config.url.includes('send_confirmdata.php'))).toHaveLength(1);
  localStorage.removeItem(DIDIT_RETURN_PATH_KEY);
});