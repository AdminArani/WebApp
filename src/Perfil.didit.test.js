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