import { Component, createElement } from 'react';
import PropTypes from 'prop-types';
import { translate } from 'react-polyglot';
import ImmutablePropTypes from 'react-immutable-proptypes';
import styled from '@emotion/styled';
import { connect } from 'react-redux';
import { Route, Switch, Redirect } from 'react-router-dom';
import TopBarProgress from 'react-topbar-progress-indicator';
import { Loader, colors, colorsRaw } from 'decap-cms-ui-default';

import { loginUser, logoutUser, sessionInvalidated } from '../../actions/auth';
import { currentBackend, subscribeToSessionInvalid } from '../../backend';
import { createNewEntry } from '../../actions/collections';
import { openMediaLibrary } from '../../actions/mediaLibrary';
import { startDeployNotifications, startDeployStatus } from '../../actions/deployStatus';
import { selectDeployStatusVisible } from '../../reducers/deployStatus';
import MediaLibrary from '../MediaLibrary/MediaLibrary';
import { Notifications } from '../UI';
import { history } from '../../routing/history';
import { SIMPLE, EDITORIAL_WORKFLOW } from '../../constants/publishModes';
import Collection from '../Collection/Collection';
import Workflow from '../Workflow/Workflow';
import Deploys from '../Deploys/Deploys';
import Editor from '../Editor/Editor';
import NotFoundPage from './NotFoundPage';
import Header from './Header';

TopBarProgress.config({
  barColors: {
    0: colorsRaw.blue,
    '1.0': colorsRaw.blue,
  },
  shadowBlur: 0,
  barThickness: 2,
});

/**
 * The progress bar is drawn on a canvas, which throws on `var()`. Give it the
 * color the browser computes for the active theme instead.
 */
function applyThemeToTopBar() {
  const probe = document.createElement('span');
  probe.style.color = colors.active;
  document.body.appendChild(probe);
  const { color } = window.getComputedStyle(probe);
  probe.remove();
  TopBarProgress.config({ barColors: { 0: color, '1.0': color } });
}

const AppMainContainer = styled.div`
  max-width: 1440px;
  margin: 0 auto;
`;

const ErrorContainer = styled.div`
  margin: 20px;
`;

const ErrorCodeBlock = styled.pre`
  margin-left: 20px;
  font-size: 15px;
  line-height: 1.5;
`;

function getDefaultPath(collections) {
  const first = collections.filter(collection => collection.get('hide') !== true).first();
  if (first) {
    return `/collections/${first.get('name')}`;
  } else {
    throw new Error('Could not find a non hidden collection');
  }
}

function RouteInCollection({ collections, render, ...props }) {
  const defaultPath = getDefaultPath(collections);
  return (
    <Route
      {...props}
      render={routeProps => {
        const collectionExists = collections.get(routeProps.match.params.name);
        return collectionExists ? render(routeProps) : <Redirect to={defaultPath} />;
      }}
    />
  );
}

export class App extends Component {
  static propTypes = {
    auth: PropTypes.object.isRequired,
    config: PropTypes.object.isRequired,
    collections: ImmutablePropTypes.map.isRequired,
    loginUser: PropTypes.func.isRequired,
    logoutUser: PropTypes.func.isRequired,
    sessionInvalidated: PropTypes.func.isRequired,
    user: PropTypes.object,
    isFetching: PropTypes.bool.isRequired,
    publishMode: PropTypes.oneOf([SIMPLE, EDITORIAL_WORKFLOW]),
    siteId: PropTypes.string,
    useMediaLibrary: PropTypes.bool,
    openMediaLibrary: PropTypes.func.isRequired,
    showMediaButton: PropTypes.bool,
    startDeployNotifications: PropTypes.func.isRequired,
    startDeployStatus: PropTypes.func.isRequired,
    deployStatusVisible: PropTypes.bool.isRequired,
    t: PropTypes.func.isRequired,
  };

  componentDidMount() {
    // Manually validate PropTypes - React 19 breaking change
    PropTypes.checkPropTypes(App.propTypes, this.props, 'prop', 'App');

    if (this.props.config?.branding) {
      applyThemeToTopBar();
    }

    this.startDeployWatching();

    this.unsubscribeSessionInvalid = subscribeToSessionInvalid(message =>
      this.props.sessionInvalidated(message),
    );
  }

  componentWillUnmount() {
    this.unsubscribeSessionInvalid?.();
  }

  componentDidUpdate(prevProps) {
    if (prevProps.config?.branding !== this.props.config?.branding) {
      applyThemeToTopBar();
    }

    // At mount the config is still loading and both deploy thunks do nothing;
    // retry when the user arrives (they are idempotent).
    if (!prevProps.user && this.props.user) {
      this.startDeployWatching();
    }
  }

  startDeployWatching() {
    // From here rather than the editor: a build outlives the screen the save
    // was made on.
    this.props.startDeployNotifications();
    this.props.startDeployStatus();
  }

  configError(config) {
    const t = this.props.t;
    return (
      <ErrorContainer>
        <h1>{t('app.app.errorHeader')}</h1>
        <div>
          <strong>{t('app.app.configErrors')}:</strong>
          <ErrorCodeBlock>{config.error}</ErrorCodeBlock>
          <span>{t('app.app.checkConfigYml')}</span>
        </div>
      </ErrorContainer>
    );
  }

  handleLogin(credentials) {
    this.props.loginUser(credentials);
  }

  authenticating() {
    const { auth, t } = this.props;
    const backend = currentBackend(this.props.config);

    if (backend == null) {
      return (
        <div>
          <h1>{t('app.app.waitingBackend')}</h1>
        </div>
      );
    }

    return (
      <div>
        <Notifications />
        {createElement(backend.authComponent(), {
          onLogin: this.handleLogin.bind(this),
          error: auth.error,
          inProgress: auth.isFetching,
          siteId: this.props.config.backend.site_domain,
          base_url: this.props.config.backend.base_url,
          authEndpoint: this.props.config.backend.auth_endpoint,
          config: this.props.config,
          clearHash: () => history.replace('/'),
          t,
        })}
      </div>
    );
  }

  handleLinkClick(event, handler, ...args) {
    event.preventDefault();
    handler(...args);
  }

  render() {
    const {
      user,
      config,
      collections,
      logoutUser,
      isFetching,
      publishMode,
      useMediaLibrary,
      openMediaLibrary,
      t,
      showMediaButton,
      location,
      deployStatusVisible,
    } = this.props;

    if (config === null) {
      return null;
    }

    if (config.error) {
      return this.configError(config);
    }

    if (config.isFetching) {
      return <Loader active>{t('app.app.loadingConfig')}</Loader>;
    }

    if (user == null) {
      return this.authenticating(t);
    }

    const defaultPath = getDefaultPath(collections);
    const hasWorkflow = publishMode === EDITORIAL_WORKFLOW;
    // Auto-hide: no route and no nav item until the backend reports a deploy.
    const hasDeployStatus = deployStatusVisible;

    // Work out if this is an editor route, following the same URL matching as the router.
    // - /collections/:name/entries/*
    // - /collections/:name/new
    const [, base, , view] = location.pathname.split('/');
    const isEditorRoute = base === 'collections' && (view === 'entries' || view === 'new');

    return (
      <>
        <Notifications />
        {!isEditorRoute && (
          <Header
            user={user}
            collections={collections}
            onCreateEntryClick={createNewEntry}
            onLogoutClick={logoutUser}
            openMediaLibrary={openMediaLibrary}
            hasWorkflow={hasWorkflow}
            displayUrl={config.display_url}
            logoUrl={config.logo_url} // Deprecated, replaced by `logo.src`
            logo={config.logo}
            isTestRepo={config.backend.name === 'test-repo'}
            showMediaButton={showMediaButton}
          />
        )}
        <AppMainContainer>
          {isFetching && <TopBarProgress />}
          <Switch>
            {/*
              Redirect through a Route so the Switch does not pass its match to the Redirect:
              React Router would then compile `to` as a path pattern, which throws on a
              collection name with characters such as `(` or `:` in it.
            */}
            <Route exact path={['/', '/search/']} render={() => <Redirect to={defaultPath} />} />
            <RouteInCollection
              exact
              collections={collections}
              path="/collections/:name/search/"
              render={({ match }) => <Redirect to={`/collections/${match.params.name}`} />}
            />
            <Route
              // This happens on Identity + Invite Only + External Provider email not matching
              // the registered user
              path="/error=access_denied&error_description=Signups+not+allowed+for+this+instance"
              render={() => <Redirect to={defaultPath} />}
            />
            {hasWorkflow ? <Route path="/workflow" component={Workflow} /> : null}
            {hasDeployStatus ? <Route path="/deploys" component={Deploys} /> : null}
            <RouteInCollection
              exact
              collections={collections}
              path="/collections/:name"
              render={props => <Collection {...props} />}
            />
            <RouteInCollection
              path="/collections/:name/new"
              collections={collections}
              render={props => <Editor {...props} newRecord />}
            />
            <RouteInCollection
              path="/collections/:name/entries/*"
              collections={collections}
              render={props => <Editor {...props} />}
            />
            <RouteInCollection
              path="/collections/:name/search/:searchTerm"
              collections={collections}
              render={props => <Collection {...props} isSearchResults isSingleSearchResult />}
            />
            <RouteInCollection
              collections={collections}
              path="/collections/:name/filter/:filterTerm*"
              render={props => <Collection {...props} />}
            />
            <Route
              path="/search/:searchTerm"
              render={props => <Collection {...props} isSearchResults />}
            />
            <RouteInCollection
              // `+` keeps nested entry paths like `about/index` in one param
              path="/edit/:name/:entryName+"
              collections={collections}
              render={({ match }) => {
                const { name, entryName } = match.params;
                return <Redirect to={`/collections/${name}/entries/${entryName}`} />;
              }}
            />
            <Route component={NotFoundPage} />
          </Switch>
          {useMediaLibrary ? <MediaLibrary /> : null}
        </AppMainContainer>
      </>
    );
  }
}

function mapStateToProps(state) {
  const { auth, config, collections, globalUI, mediaLibrary, deployStatus } = state;
  const user = auth.user;
  const isFetching = globalUI.isFetching;
  const publishMode = config.publish_mode;
  const useMediaLibrary = !mediaLibrary.get('externalLibrary');
  const showMediaButton = mediaLibrary.get('showMediaButton');
  return {
    auth,
    config,
    collections,
    user,
    isFetching,
    publishMode,
    showMediaButton,
    useMediaLibrary,
    deployStatusVisible: selectDeployStatusVisible(deployStatus),
  };
}

const mapDispatchToProps = {
  openMediaLibrary,
  loginUser,
  logoutUser,
  sessionInvalidated,
  startDeployNotifications,
  startDeployStatus,
};

export default connect(mapStateToProps, mapDispatchToProps)(translate()(App));
