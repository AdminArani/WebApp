import React from 'react';
import axios from 'axios';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { createTheme, ThemeProvider } from '@mui/material/styles';
import { AppContext } from './App';
import Perfil from './Perfil';
import { postDidit, DIDIT_RETURN_PATH_KEY, DIDIT_SESSION_STORAGE_KEY } from './funciones/diditApi';

jest.mock('axios', () => ({ request: jest.fn(), post: jest.fn(), defaults: {} }));
jest.mock('./config', () => ({ apiUrl: 'https://example.test' }));
jest.mock('./App', () => ({ AppContext: require('react').createContext(null) }));
jest.mock('./componentes/DiditKyc', () => () => <div>Autorización de identidad</div>);
jest.mock('./componentes/formEditTelefono.js', () => ({ reiniciarpantalla, cerrar }) => <button onClick={() => { reiniciarpantalla(); cerrar(); }}>Guardar teléfono</button>);
jest.mock('./componentes/BarraApp', () => () => null);
jest.mock('./componentes/BarraFinal', () => () => null);
jest.mock('./funciones/diditApi', () => ({
  ...jest.requireActual('./funciones/diditApi'),
  postDidit: jest.fn()
}));

function RutaActual() {
  const location = useLocation();
  return <output data-testid="ruta-actual">{location.pathname}</output>;
}

function renderPerfilWithSendStatus(getStatus, diditData = { didit_status: 'Approved', identity_matches: true, is_verified: true }) {
  localStorage.setItem(DIDIT_RETURN_PATH_KEY, '/perfil');
  const profile = {
    customer_id: 'cliente', status: '0', income_status: 'empleado', bank: '1', marital_status: '1', income: '100',
    home_status: '1', region: '1', county: '1', city: '1', dependents: '0', education: '1', workplace: 'empresa',
    workplace_position: 'puesto', work_region: '1', work_county: '1', workplace_address: 'direccion', work_experience: '2020-01-01',
    ref_tipo_per: 'amigo', ref_nom_per: 'persona', ref_tel_per: '12345678', ref_correo_per: 'persona@example.test',
    ref_tipo_lab: 'jefe', ref_nom_lab: 'persona', ref_tel_lab: '87654321', ref_correo_lab: 'trabajo@example.test'
  };
  axios.request.mockImplementation(({ url }) => {
    if (url.includes('getProfile.php')) return Promise.resolve({ data: { status: 'OK', payload: { data: profile }, files: [], csas: '' } });
    if (url.includes('getCSAS.php')) return Promise.resolve({ data: { status: 'OK', payload: { data: [] } } });
    return Promise.resolve({ data: { status: 'OK', payload: { data: {} } } });
  });
  axios.post.mockImplementation(url => url.includes('getProfileSendStatus.php')
    ? Promise.resolve({ data: { status: 'OK', payload: { data: { sync_status: getStatus(), scores_synced: getStatus() === 'COMPLETED' } } } })
    : Promise.resolve({ data: 'Approve' }));
  postDidit.mockResolvedValue(diditData);

  return render(<AppContext.Provider value={{ logeado: { token: 'sesion-usuario' }, set_logeado: jest.fn() }}>
    <ThemeProvider theme={createTheme()}><MemoryRouter><Perfil /></MemoryRouter></ThemeProvider>
  </AppContext.Provider>);
}

test('envía a putProfile el código de tipo laboral cuando DecisionRules responde Work Type Not Eligible', async () => {
  renderPerfilWithSendStatus(() => 'NOT_STARTED');
  axios.post.mockImplementation(url => url.includes('getProfileSendStatus.php')
    ? Promise.resolve({ data: { status: 'OK', payload: { data: { sync_status: 'NOT_STARTED', scores_synced: false } } } })
    : Promise.resolve({ data: 'Work Type Not Eligible' }));

  const send = await screen.findByRole('button', { name: /enviar a validar mis datos/i });
  await waitFor(() => expect(send).toBeEnabled());
  fireEvent.click(send);
  fireEvent.click(screen.getByRole('button', { name: 'Confirmo' }));

  expect(await screen.findByText('Evaluación completada')).toBeInTheDocument();
  expect(screen.queryByText(/no se pudo completar la validación/i)).not.toBeInTheDocument();
  const decisionRequest = axios.post.mock.calls.find(([url]) => url.includes('sendRule.php'));
  expect(decisionRequest[1].data.education).toBe('1');
  expect(decisionRequest[1].data.workType).toBe('empleado');
  const profileUpdate = axios.request.mock.calls.find(([request]) => request.url.includes('putProfile.php'));
  expect(profileUpdate[0].data.array.errores_perfil).toBe(12);
});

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
    <ThemeProvider theme={createTheme()}><MemoryRouter initialEntries={['/perfil']}><><RutaActual /><Perfil /></></MemoryRouter></ThemeProvider>
  </AppContext.Provider>);

  const send = await screen.findByRole('button', { name: /enviar a validar mis datos/i });
  await waitFor(() => expect(send).toBeEnabled());
  fireEvent.click(send);
  fireEvent.click(screen.getByRole('button', { name: 'Confirmo' }));
  const confirmSend = await screen.findByRole('button', { name: 'Enviar perfil a validar' });
  await act(async () => { fireEvent.click(confirmSend); });
  await waitFor(() => expect(screen.getAllByText('Procesando').length).toBeGreaterThan(0));
  expect(screen.getByTestId('ruta-actual')).toHaveTextContent('/perfil');
  expect(axios.request.mock.calls.filter(([config]) => config.url.includes('send_confirmdata.php'))).toHaveLength(1);
  sendStatus = 'COMPLETED';
  await act(async () => { window.dispatchEvent(new Event('focus')); });
  expect(await screen.findByText('Solicitud enviada correctamente.')).toBeInTheDocument();
  await waitFor(() => expect(screen.getByTestId('ruta-actual')).toHaveTextContent('/'));
  expect(axios.request.mock.calls.filter(([config]) => config.url.includes('send_confirmdata.php'))).toHaveLength(1);
  expect(axios.post.mock.calls.filter(([url]) => url.includes('getProfileSendStatus.php')).length).toBeGreaterThan(0);
  localStorage.removeItem(DIDIT_RETURN_PATH_KEY);
});

test('Didit aprobado permite revalidar un perfil COMPLETED y reencolar sus scores', async () => {
  const sentRequests = [];
  axios.request.mockImplementation(request => {
    sentRequests.push(request.url);
    if (request.url.includes('getProfile.php')) return Promise.resolve({ data: { status: 'OK', payload: { data: {
      customer_id: 'cliente', status: '0', income_status: 'empleado', bank: '1', marital_status: '1', income: '100',
      home_status: '1', region: '1', county: '1', city: '1', dependents: '0', education: '1', workplace: 'empresa',
      workplace_position: 'puesto', work_region: '1', work_county: '1', workplace_address: 'direccion', work_experience: '2020-01-01',
      ref_tipo_per: 'amigo', ref_nom_per: 'persona', ref_tel_per: '12345678', ref_correo_per: 'persona@example.test',
      ref_tipo_lab: 'jefe', ref_nom_lab: 'persona', ref_tel_lab: '87654321', ref_correo_lab: 'trabajo@example.test'
    } }, files: [], csas: '' } });
    if (request.url.includes('send_confirmdata.php')) return Promise.resolve({ data: { status: 'OK', payload: { data: { sync_status: 'PENDING' } } } });
    return Promise.resolve({ data: { status: 'OK', payload: { data: {} } } });
  });
  axios.post.mockImplementation(url => url.includes('getProfileSendStatus.php')
    ? Promise.resolve({ data: { status: 'OK', payload: { data: { sync_status: 'COMPLETED', scores_synced: true } } } })
    : Promise.resolve({ data: 'Approve' }));
  postDidit.mockResolvedValue({ didit_status: 'Approved', identity_matches: true, is_verified: true });

  render(<AppContext.Provider value={{ logeado: { token: 'sesion-usuario' }, set_logeado: jest.fn() }}>
    <ThemeProvider theme={createTheme()}><MemoryRouter><Perfil /></MemoryRouter></ThemeProvider>
  </AppContext.Provider>);

  const send = await screen.findByRole('button', { name: /enviar a validar mis datos/i });
  await waitFor(() => expect(send).toBeEnabled());
  fireEvent.click(send);
  fireEvent.click(screen.getByRole('button', { name: 'Confirmo' }));
  expect(await screen.findByText('Evaluación completada')).toBeInTheDocument();
  const finalSend = screen.getByRole('button', { name: 'Enviar perfil a validar' });
  await act(async () => { fireEvent.click(finalSend); });

  await waitFor(() => expect(sentRequests.filter(url => url.includes('send_confirmdata.php'))).toHaveLength(1));
  expect(axios.request.mock.calls.find(([request]) => request.url.includes('putProfile.php'))[0].data.array.errores_perfil).toBe(20);
});

test('FAILED se recupera a COMPLETED al volver el foco sin reenviar los datos', async () => {
  const currentStatus = { value: 'FAILED' };
  renderPerfilWithSendStatus(() => currentStatus.value);

  expect(await screen.findByText(/el servidor está reintentando/i)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Procesando' })).toBeDisabled();
  currentStatus.value = 'COMPLETED';
  await act(async () => { window.dispatchEvent(new Event('focus')); });

  expect(await screen.findByText('Solicitud enviada correctamente.')).toBeInTheDocument();
  expect(axios.post.mock.calls.filter(([url]) => url.includes('getProfileSendStatus.php'))).toHaveLength(2);
  expect(axios.request.mock.calls.filter(([config]) => config.url.includes('send_confirmdata.php'))).toHaveLength(0);
});

test('NEEDS_RECONCILIATION muestra que debe contactar a soporte', async () => {
  renderPerfilWithSendStatus(() => 'NEEDS_RECONCILIATION');

  expect(await screen.findByText(/requiere revisión de soporte\. Contacta a soporte/i)).toBeInTheDocument();
  expect(screen.queryByText(/el servidor está reintentando/i)).not.toBeInTheDocument();
  expect(axios.request.mock.calls.filter(([config]) => config.url.includes('send_confirmdata.php'))).toHaveLength(0);
});

test('Abandoned muestra verificación incompleta y permite reiniciarla', async () => {
  renderPerfilWithSendStatus(() => 'NOT_STARTED', {
    didit_status: 'Abandoned', identity_matches: null, is_verified: false, attempts_remaining: 3, can_retry: true
  });

  expect(await screen.findByText('Verificación incompleta')).toBeInTheDocument();
  expect(screen.queryByText(/verificación rechazada|no aprobada/i)).not.toBeInTheDocument();
  const restart = screen.getByRole('button', { name: /reiniciar verificación/i });
  expect(restart).toBeEnabled();
  fireEvent.click(restart);
  expect(await screen.findByText('Autorización de identidad')).toBeInTheDocument();
});

test('FAILED persistente escala a soporte y permite actualizar estado manualmente', async () => {
  jest.useFakeTimers();
  const currentStatus = { value: 'FAILED' };
  try {
    renderPerfilWithSendStatus(() => currentStatus.value);
    await act(async () => { await Promise.resolve(); await Promise.resolve(); });
    expect(screen.getByText(/el servidor está reintentando/i)).toBeInTheDocument();

    for (let attempt = 0; attempt < 60; attempt += 1) {
      await act(async () => {
        jest.advanceTimersByTime(5000);
        await Promise.resolve();
        await Promise.resolve();
      });
    }

    expect(screen.getByRole('alert')).toHaveTextContent(/después de 5 minutos.*contacta a soporte/i);
    currentStatus.value = 'COMPLETED';
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Actualizar estado' }));
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(screen.getByText('Solicitud enviada correctamente.')).toBeInTheDocument();
    expect(axios.request.mock.calls.filter(([config]) => config.url.includes('send_confirmdata.php'))).toHaveLength(0);
  } finally {
    jest.useRealTimers();
  }
});

test('conserva los cambios guardados del perfil después de recargar', async () => {
  localStorage.setItem(DIDIT_RETURN_PATH_KEY, '/perfil');
  localStorage.removeItem('arani_profile_changes_pending_cliente');
  const profile = {
    customer_id: 'cliente', status: '0', mob_phone: '12345678', income_status: 'empleado', bank: '1', marital_status: '1', income: '100',
    home_status: '1', region: '1', county: '1', city: '1', dependents: '0', education: '1', workplace: 'empresa',
    workplace_position: 'puesto', work_region: '1', work_county: '1', workplace_address: 'direccion', work_experience: '2020-01-01',
    ref_tipo_per: 'amigo', ref_nom_per: 'persona', ref_tel_per: '12345678', ref_correo_per: 'persona@example.test',
    ref_tipo_lab: 'jefe', ref_nom_lab: 'persona', ref_tel_lab: '87654321', ref_correo_lab: 'trabajo@example.test'
  };
  let sendStatus = 'COMPLETED';
  axios.request.mockImplementation(({ url }) => {
    if (url.includes('getProfile.php')) return Promise.resolve({ data: { status: 'OK', payload: { data: { ...profile } }, files: [], csas: '', MailEst: 'CMP' } });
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
  window.scrollTo = jest.fn();

  const renderPerfil = () => render(<AppContext.Provider value={{ logeado: { token: 'sesion-usuario' }, set_logeado: jest.fn() }}>
    <ThemeProvider theme={createTheme()}><MemoryRouter><Perfil /></MemoryRouter></ThemeProvider>
  </AppContext.Provider>);
  const firstVisit = renderPerfil();

  expect(await screen.findByText('Identidad verificada')).toBeInTheDocument();
  await waitFor(() => expect(screen.getByRole('button', { name: /enviar a validar mis datos/i })).toBeEnabled());
  for (let step = 0; step < 6; step += 1) fireEvent.click(screen.getByRole('button', { name: 'Anterior' }));
  fireEvent.click(screen.getByText('12345678'));
  await act(async () => { fireEvent.focus(window); });
  expect(screen.getByRole('button', { name: 'Guardar teléfono' })).toBeInTheDocument();
  profile.mob_phone = '87654321';
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Guardar teléfono' })); });
  await waitFor(() => expect(localStorage.getItem('arani_profile_changes_pending_cliente')).toBe('true'));

  firstVisit.unmount();
  localStorage.removeItem(DIDIT_RETURN_PATH_KEY);
  renderPerfil();
  expect(await screen.findByText(/guardaste cambios después del último envío/i)).toBeInTheDocument();
  const resend = screen.getByRole('button', { name: 'Enviar a validar mis datos' });
  expect(resend).toBeEnabled();
  expect(axios.request.mock.calls.filter(([config]) => config.url.includes('send_confirmdata.php'))).toHaveLength(0);
  fireEvent.click(resend);
  fireEvent.click(screen.getByRole('button', { name: 'Confirmo' }));
  const confirmSend = await screen.findByRole('button', { name: 'Enviar perfil a validar' });
  await act(async () => { fireEvent.click(confirmSend); });
  expect(axios.request.mock.calls.filter(([config]) => config.url.includes('send_confirmdata.php'))).toHaveLength(1);
  expect(localStorage.getItem('arani_profile_changes_pending_cliente')).toBeNull();
  expect(await screen.findByRole('button', { name: 'Procesando' })).toBeDisabled();
}, 10000);