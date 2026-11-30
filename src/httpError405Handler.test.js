import axios from 'axios';
import { installHttp405Handler, shouldReportNetworkError } from './httpError405Handler';

jest.mock('axios', () => ({
  isCancel: error => error?.__CANCEL__ === true,
  interceptors: { response: { use: jest.fn() } }
}));

test('no contabiliza cancelaciones de Axios ni de fetch como errores de red', () => {
  const url = '/test-cancelaciones';
  for (let attempt = 0; attempt < 4; attempt += 1) {
    expect(shouldReportNetworkError({ code: 'ERR_CANCELED' }, url)).toBe(false);
    expect(shouldReportNetworkError({ name: 'CanceledError' }, url)).toBe(false);
    expect(shouldReportNetworkError({ name: 'AbortError' }, url)).toBe(false);
  }
  expect(shouldReportNetworkError(new Error('Network Error'), url)).toBe(false);
  expect(shouldReportNetworkError(new Error('Network Error'), url)).toBe(false);
  expect(shouldReportNetworkError(new Error('Network Error'), url)).toBe(true);
});

test('una respuesta de Axios reinicia el contador de errores de esa URL', () => {
  const url = '/test-recuperacion';
  const originalFetch = window.fetch;
  window.fetch = jest.fn();
  try {
    installHttp405Handler({ supportEmail: 'support@example.com' });
    expect(shouldReportNetworkError(new Error('Network Error'), url)).toBe(false);
    expect(shouldReportNetworkError(new Error('Network Error'), url)).toBe(false);
    const successHandler = axios.interceptors.response.use.mock.calls[0][0];
    successHandler({ status: 200, config: { url }, data: {} });
    expect(shouldReportNetworkError(new Error('Network Error'), url)).toBe(false);
  } finally {
    window.fetch = originalFetch;
  }
});