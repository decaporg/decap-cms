import { createRoot } from 'react-dom/client';
import { act } from '@testing-library/react';

import bootstrap from '../bootstrap';
import { store } from '../redux';

jest.mock('react-dom/client', () => ({
  createRoot: jest.fn(() => ({ render: jest.fn() })),
}));
jest.mock('../redux', () => ({
  store: { dispatch: jest.fn(), getState: jest.fn(), subscribe: jest.fn() },
}));
jest.mock('../actions/config', () => ({ loadConfig: jest.fn(() => ({ type: 'LOAD_CONFIG' })) }));
jest.mock('../actions/auth', () => ({ authenticateUser: jest.fn() }));
jest.mock('../components/App/App', () => jest.fn(() => 'CMS app'));

describe('bootstrap', () => {
  beforeEach(() => {
    createRoot.mockClear();
    document.body.innerHTML = '';
  });

  it('reuses the React root when init runs twice', () => {
    bootstrap();
    bootstrap();

    expect(createRoot).toHaveBeenCalledTimes(1);
    expect(createRoot.mock.results[0].value.render).toHaveBeenCalledTimes(2);
  });

  it('creates a new root for a new container', () => {
    bootstrap();

    expect(createRoot).toHaveBeenCalledTimes(1);
    expect(createRoot).toHaveBeenCalledWith(document.getElementById('nc-root'));
  });

  it.each([
    ['without a theme', undefined, ''],
    ['with a theme', { theme: { primary: '#112f4e' } }, '#112f4e'],
  ])('renders the app %s', (_, branding, primary) => {
    store.getState.mockReturnValue({ config: { locale: 'en', branding } });
    createRoot.mockImplementationOnce(jest.requireActual('react-dom/client').createRoot);

    act(() => bootstrap());

    expect(document.getElementById('nc-root').textContent).toBe('CMS app');
    expect(document.documentElement.style.getPropertyValue('--decap-color-primary')).toBe(primary);

    act(() => createRoot.mock.results[0].value.unmount());
  });
});
