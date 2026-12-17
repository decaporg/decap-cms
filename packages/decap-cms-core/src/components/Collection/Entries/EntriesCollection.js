import { Component, Fragment } from 'react';
import PropTypes from 'prop-types';
import ImmutablePropTypes from 'react-immutable-proptypes';
import { connect } from 'react-redux';
import styled from '@emotion/styled';
import { translate } from 'react-polyglot';
import partial from 'lodash/partial';
import { Cursor } from 'decap-cms-lib-util';
import { colors } from 'decap-cms-ui-default';

import {
  loadEntries as actionLoadEntries,
  traverseCollectionCursor as actionTraverseCollectionCursor,
} from '../../../actions/entries';
import { loadUnpublishedEntries } from '../../../actions/editorialWorkflow';
import { usesUnpublishedEntries } from '../../../constants/publishModes';
import {
  selectEntries,
  selectEntriesLoaded,
  selectIsFetching,
  selectGroups,
  selectEntriesSortFields,
} from '../../../reducers/entries';
import { selectUnpublishedEntry, selectUnpublishedEntriesByStatus } from '../../../reducers';
import { selectCollectionEntriesCursor } from '../../../reducers/cursors';
import Entries from './Entries';

const GroupHeading = styled.h2`
  font-size: 22px;
  font-weight: 600;
  line-height: 37px;
  color: ${colors.textLead};
`;

const GroupContainer = styled.div``;

function getGroupEntries(entries, paths) {
  return entries.filter(entry => paths.has(entry.get('path')));
}

function getGroupTitle(group, t) {
  const { label, value } = group;
  if (value === undefined) {
    return t('collection.groups.other');
  }
  if (typeof value === 'boolean') {
    return value ? label : t('collection.groups.negateLabel', { label });
  }
  return `${label} ${value}`.trim();
}

function withGroups(groups, entries, EntriesToRender, t) {
  return groups.map(group => {
    const title = getGroupTitle(group, t);
    return (
      <GroupContainer key={group.id} id={group.id}>
        <GroupHeading>{title}</GroupHeading>
        <EntriesToRender
          entries={getGroupEntries(entries, group.paths)}
          showUnpublishedEntries={false}
        />
      </GroupContainer>
    );
  });
}

export class EntriesCollection extends Component {
  static propTypes = {
    collection: ImmutablePropTypes.map.isRequired,
    collections: ImmutablePropTypes.iterable,
    page: PropTypes.number,
    entries: ImmutablePropTypes.list,
    groups: PropTypes.array,
    isFetching: PropTypes.bool.isRequired,
    viewStyle: PropTypes.string,
    cursor: PropTypes.object.isRequired,
    loadEntries: PropTypes.func.isRequired,
    traverseCollectionCursor: PropTypes.func.isRequired,
    entriesLoaded: PropTypes.bool,
    loadUnpublishedEntries: PropTypes.func.isRequired,
    unpublishedEntriesLoaded: PropTypes.bool,
    unpublishedEntriesFailed: PropTypes.bool,
    isEditorialWorkflowEnabled: PropTypes.bool,
    getWorkflowStatus: PropTypes.func.isRequired,
    getUnpublishedEntries: PropTypes.func.isRequired,
  };

  componentDidMount() {
    // Manually validate PropTypes - React 19 breaking change
    PropTypes.checkPropTypes(EntriesCollection.propTypes, this.props, 'prop', 'EntriesCollection');

    const {
      collection,
      collections,
      entriesLoaded,
      loadEntries,
      unpublishedEntriesLoaded,
      loadUnpublishedEntries,
      isEditorialWorkflowEnabled,
    } = this.props;

    if (collection && !entriesLoaded) {
      loadEntries(collection);
    }

    if (isEditorialWorkflowEnabled && !unpublishedEntriesLoaded) {
      loadUnpublishedEntries(collections);
    }
  }

  componentDidUpdate(prevProps) {
    const {
      collection,
      collections,
      entriesLoaded,
      loadEntries,
      unpublishedEntriesLoaded,
      unpublishedEntriesFailed,
      loadUnpublishedEntries,
      isEditorialWorkflowEnabled,
    } = this.props;

    const collectionChanged = collection !== prevProps.collection;

    if (collectionChanged && !entriesLoaded) {
      loadEntries(collection);
    }

    // After a failed load, wait for a navigation or an explicit load: every
    // re-render, the failure's own toast included, would otherwise retry.
    if (
      isEditorialWorkflowEnabled &&
      ((!unpublishedEntriesLoaded && !unpublishedEntriesFailed) || collectionChanged)
    ) {
      loadUnpublishedEntries(collections);
    }
  }

  handleCursorActions = (cursor, action) => {
    const { collection, traverseCollectionCursor } = this.props;
    traverseCollectionCursor(collection, action);
  };

  render() {
    const {
      collection,
      entries,
      groups,
      isFetching,
      viewStyle,
      cursor,
      page,
      t,
      getWorkflowStatus,
      getUnpublishedEntries,
      filterTerm,
      sortFields,
    } = this.props;

    const EntriesToRender = ({ entries, showPublishedEntries, showUnpublishedEntries }) => {
      const visibilityProps = {};
      if (showPublishedEntries !== undefined) {
        visibilityProps.showPublishedEntries = showPublishedEntries;
      }
      if (showUnpublishedEntries !== undefined) {
        visibilityProps.showUnpublishedEntries = showUnpublishedEntries;
      }

      return (
        <Entries
          collections={collection}
          entries={entries}
          isFetching={isFetching}
          collectionName={collection.get('label')}
          viewStyle={viewStyle}
          cursor={cursor}
          handleCursorActions={partial(this.handleCursorActions, cursor)}
          page={page}
          getWorkflowStatus={getWorkflowStatus}
          getUnpublishedEntries={getUnpublishedEntries}
          filterTerm={filterTerm}
          sortFields={sortFields}
          {...visibilityProps}
        />
      );
    };

    if (groups && groups.length > 0) {
      return (
        <Fragment>
          {withGroups(groups, entries, EntriesToRender, t)}
          <EntriesToRender entries={entries} showPublishedEntries={false} />
        </Fragment>
      );
    }

    return <EntriesToRender entries={entries} />;
  }
}

export function filterNestedEntries(path, collectionFolder, entries, subfolders) {
  const filtered = entries.filter(e => {
    let entryPath = e.get('path').slice(collectionFolder.length + 1);
    if (!entryPath.startsWith(path)) {
      return false;
    }

    // for subdirectories, trim off the parent folder corresponding to
    // this nested collection entry
    if (path) {
      entryPath = entryPath.slice(path.length + 1);
    }

    // if subfolders legacy mode is enabled, show only immediate subfolders
    // also show index file in root folder
    if (subfolders) {
      const depth = entryPath.split('/').length;
      return path ? depth === 2 : depth <= 2;
    }

    // only show immediate children
    return !entryPath.includes('/');
  });
  return filtered;
}

function mapStateToProps(state, ownProps) {
  const { collection, viewStyle, filterTerm } = ownProps;
  const page = state.entries.getIn(['pages', collection.get('name'), 'page']);

  const collections = state.collections;

  let entries = selectEntries(state.entries, collection);
  const groups = selectGroups(state.entries, collection);
  const sortFields = selectEntriesSortFields(state.entries, collection.get('name'));

  if (collection.has('nested')) {
    const collectionFolder = collection.get('folder');
    entries = filterNestedEntries(
      filterTerm || '',
      collectionFolder,
      entries,
      collection.get('nested').get('subfolders') !== false,
    );
  }
  const entriesLoaded = selectEntriesLoaded(state.entries, collection.get('name'));
  const isFetching = selectIsFetching(state.entries, collection.get('name'));

  const rawCursor = selectCollectionEntriesCursor(state.cursors, collection.get('name'));
  const cursor = Cursor.create(rawCursor).clearData();

  const isEditorialWorkflowEnabled = usesUnpublishedEntries(state.config?.publish_mode);
  const unpublishedEntriesLoaded = isEditorialWorkflowEnabled
    ? !!state.editorialWorkflow?.getIn(['pages', 'ids'], false)
    : true;
  const unpublishedEntriesFailed =
    isEditorialWorkflowEnabled && !!state.editorialWorkflow?.getIn(['pages', 'error']);

  return {
    collection,
    collections,
    page,
    entries,
    groups,
    sortFields,
    entriesLoaded,
    isFetching,
    viewStyle,
    cursor,
    unpublishedEntriesLoaded,
    unpublishedEntriesFailed,
    isEditorialWorkflowEnabled,
    getWorkflowStatus: (collectionName, slug) => {
      const unpublishedEntry = selectUnpublishedEntry(state, collectionName, slug);
      return unpublishedEntry ? unpublishedEntry.get('status') : null;
    },
    getUnpublishedEntries: collectionName => {
      if (!isEditorialWorkflowEnabled) return [];

      const allStatuses = ['draft', 'pending_review', 'pending_publish'];
      const unpublishedEntries = [];

      allStatuses.forEach(statusKey => {
        const entriesForStatus = selectUnpublishedEntriesByStatus(state, statusKey);
        if (entriesForStatus) {
          entriesForStatus.forEach(entry => {
            if (entry.get('collection') === collectionName) {
              const entryWithCollection = entry.set('collection', collectionName);
              unpublishedEntries.push(entryWithCollection);
            }
          });
        }
      });

      if (collection.has('nested')) {
        return filterNestedEntries(
          filterTerm || '',
          collection.get('folder'),
          unpublishedEntries,
          collection.get('nested').get('subfolders') !== false,
        );
      }

      return unpublishedEntries;
    },
  };
}

const mapDispatchToProps = {
  loadEntries: actionLoadEntries,
  traverseCollectionCursor: actionTraverseCollectionCursor,
  loadUnpublishedEntries: collections => loadUnpublishedEntries(collections),
};

const ConnectedEntriesCollection = connect(mapStateToProps, mapDispatchToProps)(EntriesCollection);

export default translate()(ConnectedEntriesCollection);
