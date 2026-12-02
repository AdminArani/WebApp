import { render, screen } from '@testing-library/react';
import App from './App';
test('renders login instructions', () => {
  render(<App />);
  expect(screen.getByText(/para ingresar rellena los campos con tus datos de ingreso/i)).toBeInTheDocument();
});
