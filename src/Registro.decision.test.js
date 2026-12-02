import React from 'react';
import axios from 'axios';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AppContext } from './App';
import Registro from './Registro';

jest.mock('axios', () => ({ request: jest.fn(), defaults: {} }));
jest.mock('./config', () => ({ apiUrl: 'https://example.test' }));
jest.mock('./componentes/BarraFinal', () => () => null);

const respuestaCenso = {
  status: 'success',
  data: { EDAD: 30, DES_PRIMER_NOMBRE: 'ANA', DES_PRIMER_APELLIDO: 'LOPEZ' }
};

async function prepararRegistro() {
  global.fetch = jest.fn().mockResolvedValue({ json: () => Promise.resolve(respuestaCenso) });
  render(
    <AppContext.Provider value={{ set_logeado: jest.fn() }}>
      <MemoryRouter><Registro /></MemoryRouter>
    </AppContext.Provider>
  );

  fireEvent.change(screen.getByLabelText(/número de identidad/i), { target: { value: '0801199012345' } });
  await waitFor(() => expect(global.fetch).toHaveBeenCalled());
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
  fireEvent.change(screen.getByLabelText(/primer nombre/i), { target: { value: 'ANA' } });
  fireEvent.change(screen.getByLabelText(/primer apellido/i), { target: { value: 'LOPEZ' } });
  return screen.findByRole('button', { name: 'Paso siguiente' });
}

beforeEach(() => {
  axios.request.mockReset();
});

test('decision aprobado avanza al paso de datos personales', async () => {
  axios.request.mockResolvedValue({ data: { success: true, decision: 'aprobado' } });
  const nextButton = await prepararRegistro();

  fireEvent.click(nextButton);

  await waitFor(() => expect(screen.getByText('Datos personales')).toHaveClass('Mui-active'));
  expect(axios.request).toHaveBeenCalledWith(expect.objectContaining({
    url: 'https://example.test/api/EquifaxNew/validarclientenuevo.php',
    method: 'post',
    data: { identidad: '0801199012345' }
  }));
});

test('decision denegado muestra rechazo y bloquea el avance', async () => {
  axios.request.mockResolvedValue({ data: { success: true, decision: 'denegado' } });
  const nextButton = await prepararRegistro();

  fireEvent.click(nextButton);

  expect(await screen.findByText(/lamentablemente no puedes registrarte/i)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Paso siguiente' })).toBeDisabled();
  expect(screen.getByText('Datos personales')).not.toHaveClass('Mui-active');
});

test('un error temporal permite reintentar la consulta', async () => {
  axios.request
    .mockResolvedValueOnce({ data: { success: false, retry: true, message: 'Error temporal' } })
    .mockResolvedValueOnce({ data: { success: true, decision: 'aprobado' } });
  const nextButton = await prepararRegistro();

  fireEvent.click(nextButton);
  const retryButton = await screen.findByRole('button', { name: 'Reintentar' });
  expect(retryButton).toBeEnabled();

  fireEvent.click(retryButton);

  await waitFor(() => expect(screen.getByText('Datos personales')).toHaveClass('Mui-active'));
  expect(axios.request).toHaveBeenCalledTimes(2);
});