import { render } from '@testing-library/react';
import { fromJS } from 'immutable';
import { I18n } from 'react-polyglot';
import { MemoryRouter } from 'react-router-dom';
import TopBarProgress from 'react-topbar-progress-indicator';

import { App } from '../App';

jest.mock('react-topbar-progress-indicator', () =>
  Object.assign(
    jest.fn(() => null),
    { config: jest.fn() },
  ),
);

/**
 * Regression cover for the wiring, not the rendering: at mount the config is
 * still loading, so both deploy thunks do nothing until the user arrives.
 */
function renderApp(props) {
  return render(
    <MemoryRouter>
      <I18n locale="en" messages={{}}>
        <App
          auth={{}}
          config={{ error: 'stop here', backend: {} }}
          collections={fromJS({})}
          loginUser={jest.fn()}
          logoutUser={jest.fn()}
          sessionInvalidated={jest.fn()}
          isFetching={false}
          openMediaLibrary={jest.fn()}
          startDeployNotifications={jest.fn()}
          startDeployStatus={jest.fn()}
          deployStatusVisible={false}
          t={key => key}
          {...props}
        />
      </I18n>
    </MemoryRouter>,
  );
}

describe('App deploy watching', () => {
  it('starts watching at mount', () => {
    const startDeployNotifications = jest.fn();
    const startDeployStatus = jest.fn();

    renderApp({ startDeployNotifications, startDeployStatus });

    expect(startDeployNotifications).toHaveBeenCalledTimes(1);
    expect(startDeployStatus).toHaveBeenCalledTimes(1);
  });

  it('retries once the user arrives, when a backend actually exists', () => {
    const startDeployNotifications = jest.fn();
    const startDeployStatus = jest.fn();

    const { rerender } = renderApp({ startDeployNotifications, startDeployStatus });

    rerender(
      <MemoryRouter>
        <I18n locale="en" messages={{}}>
          <App
            auth={{}}
            config={{ error: 'stop here', backend: {} }}
            collections={fromJS({})}
            loginUser={jest.fn()}
            logoutUser={jest.fn()}
            sessionInvalidated={jest.fn()}
            isFetching={false}
            openMediaLibrary={jest.fn()}
            startDeployNotifications={startDeployNotifications}
            startDeployStatus={startDeployStatus}
            deployStatusVisible={false}
            user={{ login: 'editor' }}
            t={key => key}
          />
        </I18n>
      </MemoryRouter>,
    );

    expect(startDeployStatus).toHaveBeenCalledTimes(2);
    expect(startDeployNotifications).toHaveBeenCalledTimes(2);
  });

  it('does not re-subscribe on every unrelated render', () => {
    const startDeployStatus = jest.fn();
    const props = {
      auth: {},
      config: { error: 'stop here', backend: {} },
      collections: fromJS({}),
      loginUser: jest.fn(),
      logoutUser: jest.fn(),
      sessionInvalidated: jest.fn(),
      isFetching: false,
      openMediaLibrary: jest.fn(),
      startDeployNotifications: jest.fn(),
      startDeployStatus,
      deployStatusVisible: false,
      user: { login: 'editor' },
      t: key => key,
    };

    const { rerender } = render(
      <MemoryRouter>
        <I18n locale="en" messages={{}}>
          <App {...props} />
        </I18n>
      </MemoryRouter>,
    );

    rerender(
      <MemoryRouter>
        <I18n locale="en" messages={{}}>
          <App {...props} isFetching />
        </I18n>
      </MemoryRouter>,
    );

    expect(startDeployStatus).toHaveBeenCalledTimes(1);
  });
});

describe('App progress bar', () => {
  // The bar is drawn on a canvas, where `var()` throws and takes the app down.
  it('never gets a CSS variable as its color', () => {
    const [[initial]] = TopBarProgress.config.mock.calls;
    expect(Object.values(initial.barColors)).toEqual(['#3a69c7', '#3a69c7']);
  });

  it('gets the computed theme color once the config has a theme', () => {
    const getComputedStyle = jest
      .spyOn(window, 'getComputedStyle')
      .mockReturnValue({ color: 'rgb(17, 47, 78)' });

    renderApp({
      config: { error: 'stop here', backend: {}, branding: { theme: { primary: '#112f4e' } } },
    });

    expect(TopBarProgress.config).toHaveBeenLastCalledWith({
      barColors: { 0: 'rgb(17, 47, 78)', '1.0': 'rgb(17, 47, 78)' },
    });
    getComputedStyle.mockRestore();
  });
});
