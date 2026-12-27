import { Map, List, fromJS } from 'immutable';
import get from 'lodash/get';
import { join, basename } from 'path';

import { sanitizeSlug } from '../lib/urlHelper';
import {
  DRAFT_CREATE_FROM_ENTRY,
  DRAFT_CREATE_EMPTY,
  DRAFT_DISCARD,
  DRAFT_CHANGE_FIELD,
  DRAFT_FIELDS_EXTERNALLY_CHANGED,
  DRAFT_CLEAR_FIELD_HIGHLIGHTS,
  DRAFT_VALIDATION_ERRORS,
  DRAFT_CLEAR_ERRORS,
  DRAFT_LOCAL_BACKUP_RETRIEVED,
  DRAFT_CREATE_FROM_LOCAL_BACKUP,
  DRAFT_CREATE_DUPLICATE_FROM_ENTRY,
  DRAFT_LOAD_REQUEST,
  ENTRY_PERSIST_REQUEST,
  ENTRY_PERSIST_SUCCESS,
  ENTRY_PERSIST_FAILURE,
  ENTRY_DELETE_SUCCESS,
  ADD_DRAFT_ENTRY_MEDIA_FILE,
  REMOVE_DRAFT_ENTRY_MEDIA_FILE,
  DRAFT_NOTES_LOAD,
  DRAFT_NOTE_ADD,
  DRAFT_NOTE_UPDATE,
  DRAFT_NOTE_DELETE,
  NOTES_POLLING_UPDATE,
} from '../actions/entries';
import {
  UNPUBLISHED_ENTRY_PERSIST_REQUEST,
  UNPUBLISHED_ENTRY_PERSIST_SUCCESS,
  UNPUBLISHED_ENTRY_PERSIST_FAILURE,
  UNPUBLISHED_ENTRY_STATUS_CHANGE_REQUEST,
  UNPUBLISHED_ENTRY_STATUS_CHANGE_SUCCESS,
  UNPUBLISHED_ENTRY_STATUS_CHANGE_FAILURE,
  UNPUBLISHED_ENTRY_PUBLISH_REQUEST,
  UNPUBLISHED_ENTRY_PUBLISH_SUCCESS,
  UNPUBLISHED_ENTRY_PUBLISH_FAILURE,
} from '../actions/editorialWorkflow';
import { selectFolderEntryExtension, selectHasMetaPath } from './collections';
import { selectEditingDraft } from './entries';
import { getDataPath, duplicateI18nFields } from '../lib/i18n';

const initialState = Map({
  entry: Map(),
  fieldsMetaData: Map(),
  fieldsErrors: Map(),
  notes: List(),
  hasChanged: false,
  key: '',
});

/**
 * Merges incoming field metadata into the metadata already collected for the
 * draft. Nested Maps are merged so that metadata for different fields,
 * collections and options accumulates, while any other value (notably Lists) is
 * replaced by the incoming one.
 *
 * NOTE: this cannot be `mergeDeep`. immutable 4 concatenates Lists when merging
 * deeply, so re-sending metadata that contains a list - e.g. a relation widget
 * resending the data of an already selected entry - would keep appending to it.
 * `mergeDeepWith` is no help either: its merger is not called for two Lists.
 */
function mergeFieldsMetaData(existing, incoming) {
  return existing.mergeWith(
    (oldValue, newValue) =>
      Map.isMap(oldValue) && Map.isMap(newValue)
        ? mergeFieldsMetaData(oldValue, newValue)
        : newValue,
    incoming,
  );
}

function entryDraftReducer(state = Map(), action) {
  switch (action.type) {
    case DRAFT_LOAD_REQUEST:
      // The draft now belongs to this load; see `draftLoadRequested`.
      return state.set('pendingLoad', action.payload.loadId);
    case DRAFT_CREATE_FROM_ENTRY:
      // Existing Entry
      if (
        action.payload.loadId !== undefined &&
        action.payload.loadId !== state.get('pendingLoad')
      ) {
        // A load the user has moved on from, e.g. to a new entry.
        return state;
      }
      return state.withMutations(state => {
        state.delete('pendingLoad');
        state.set('entry', fromJS(action.payload.entry));
        state.setIn(['entry', 'newRecord'], false);
        state.set('fieldsMetaData', Map());
        state.set('fieldsErrors', Map());
        state.set('notes', List());
        state.set('hasChanged', false);
        state.set('key', crypto.randomUUID());
      });
    case DRAFT_CREATE_EMPTY:
      // New Entry
      return state.withMutations(state => {
        state.delete('pendingLoad');
        state.set('entry', fromJS(action.payload));
        state.setIn(['entry', 'newRecord'], true);
        state.set('fieldsMetaData', Map());
        state.set('fieldsErrors', Map());
        state.set('notes', List());
        state.set('hasChanged', false);
        state.set('key', crypto.randomUUID());
      });
    case DRAFT_CREATE_FROM_LOCAL_BACKUP:
      // Local Backup
      return state.withMutations(state => {
        state.delete('pendingLoad');
        const backupDraftEntry = state.get('localBackup');
        const backupEntry = backupDraftEntry.get('entry');
        state.delete('localBackup');
        state.set('entry', backupEntry);
        state.setIn(['entry', 'newRecord'], !backupEntry.get('path'));
        state.set('fieldsMetaData', Map());
        state.set('fieldsErrors', Map());
        state.set('notes', List());
        state.set('hasChanged', true);
        state.set('key', crypto.randomUUID());
      });
    case DRAFT_CREATE_DUPLICATE_FROM_ENTRY:
      // Duplicate Entry
      return state.withMutations(state => {
        state.delete('pendingLoad');
        state.set('entry', fromJS(action.payload));
        state.setIn(['entry', 'newRecord'], true);
        state.set('mediaFiles', List());
        state.set('fieldsMetaData', Map());
        state.set('notes', List());
        state.set('fieldsErrors', Map());
        state.set('hasChanged', true);
      });
    case DRAFT_DISCARD:
      return initialState;
    case DRAFT_LOCAL_BACKUP_RETRIEVED: {
      const { entry } = action.payload;
      const newState = new Map({
        entry: fromJS(entry),
      });
      return state.set('localBackup', newState);
    }
    case DRAFT_CHANGE_FIELD: {
      return state.withMutations(state => {
        const { field, value, metadata, entries, i18n } = action.payload;
        const name = field.get('name');
        const meta = field.get('meta');

        const dataPath = (i18n && getDataPath(i18n.currentLocale, i18n.defaultLocale)) || ['data'];
        if (meta) {
          state.setIn(['entry', 'meta', name], value);
        } else {
          state.setIn(['entry', ...dataPath, name], value);
          if (i18n) {
            state = duplicateI18nFields(state, field, i18n.locales, i18n.defaultLocale);
          }
        }
        state.updateIn(['fieldsMetaData'], (fieldsMetaData = Map()) =>
          mergeFieldsMetaData(fieldsMetaData, fromJS(metadata)),
        );
        const newData = state.getIn(['entry', ...dataPath]);
        const newMeta = state.getIn(['entry', 'meta']);
        state.set(
          'hasChanged',
          !entries.some(e => newData.equals(e.get(...dataPath))) ||
            !entries.some(e => newMeta.equals(e.get('meta'))),
        );
      });
    }
    // Per top-level field: an external-change counter for its control's key,
    // and whether it is highlighted. Readers treat a missing map as empty.
    case DRAFT_FIELDS_EXTERNALLY_CHANGED: {
      const { names } = action.payload;
      return state.withMutations(state => {
        for (const name of names) {
          state.updateIn(['fieldRevisions', name], (revision = 0) => revision + 1);
          state.setIn(['fieldHighlights', name], true);
        }
      });
    }

    case DRAFT_CLEAR_FIELD_HIGHLIGHTS: {
      const { names } = action.payload;
      return state.withMutations(state => {
        for (const name of names) state.deleteIn(['fieldHighlights', name]);
      });
    }

    case DRAFT_VALIDATION_ERRORS:
      if (action.payload.errors.length === 0) {
        return state.deleteIn(['fieldsErrors', action.payload.uniquefieldId]);
      } else {
        return state.setIn(['fieldsErrors', action.payload.uniquefieldId], action.payload.errors);
      }

    case DRAFT_CLEAR_ERRORS: {
      const { uniqueFieldId } = action.payload;
      return state.deleteIn(['fieldsErrors', uniqueFieldId]);
    }

    case ENTRY_PERSIST_REQUEST:
    case UNPUBLISHED_ENTRY_PERSIST_REQUEST: {
      return state.setIn(['entry', 'isPersisting'], true);
    }

    case ENTRY_PERSIST_FAILURE:
    case UNPUBLISHED_ENTRY_PERSIST_FAILURE: {
      return state.deleteIn(['entry', 'isPersisting']);
    }

    // The workflow board changes the status of entries and publishes them with no draft open.
    // Writing to `entry` then leaves a draft without a collection, which the editor can't render.
    case UNPUBLISHED_ENTRY_STATUS_CHANGE_REQUEST:
      return selectEditingDraft(state) ? state.setIn(['entry', 'isUpdatingStatus'], true) : state;

    case UNPUBLISHED_ENTRY_STATUS_CHANGE_FAILURE:
    case UNPUBLISHED_ENTRY_STATUS_CHANGE_SUCCESS:
      return state.deleteIn(['entry', 'isUpdatingStatus']);

    case UNPUBLISHED_ENTRY_PUBLISH_REQUEST:
      return selectEditingDraft(state) ? state.setIn(['entry', 'isPublishing'], true) : state;

    case UNPUBLISHED_ENTRY_PUBLISH_SUCCESS:
    case UNPUBLISHED_ENTRY_PUBLISH_FAILURE:
      return state.deleteIn(['entry', 'isPublishing']);

    case ENTRY_PERSIST_SUCCESS:
    case UNPUBLISHED_ENTRY_PERSIST_SUCCESS:
      return state.withMutations(state => {
        state.deleteIn(['entry', 'isPersisting']);
        state.set('hasChanged', false);
        // The user can leave the editor before the save finishes; don't bring the draft back.
        if (selectEditingDraft(state) && !state.getIn(['entry', 'slug'])) {
          state.setIn(['entry', 'slug'], action.payload.slug);
        }
      });

    case ENTRY_DELETE_SUCCESS:
      return state.withMutations(state => {
        state.deleteIn(['entry', 'isPersisting']);
        state.set('hasChanged', false);
      });

    case ADD_DRAFT_ENTRY_MEDIA_FILE: {
      return state.withMutations(state => {
        const mediaFiles = state.getIn(['entry', 'mediaFiles']);

        state.setIn(
          ['entry', 'mediaFiles'],
          mediaFiles
            .filterNot(file => file.get('id') === action.payload.id)
            .insert(0, fromJS(action.payload)),
        );
        state.set('hasChanged', true);
      });
    }

    case REMOVE_DRAFT_ENTRY_MEDIA_FILE: {
      return state.withMutations(state => {
        const mediaFiles = state.getIn(['entry', 'mediaFiles']);

        state.setIn(
          ['entry', 'mediaFiles'],
          mediaFiles.filterNot(file => file.get('id') === action.payload.id),
        );
        state.set('hasChanged', true);
      });
    }

    case DRAFT_NOTES_LOAD:
      return state.set('notes', fromJS(action.payload.notes));

    case DRAFT_NOTE_ADD:
      return state.update('notes', notes => notes.push(fromJS(action.payload.note)));

    case DRAFT_NOTE_UPDATE:
      return state.update('notes', notes =>
        notes.map(note =>
          note.get('id') === action.payload.id ? note.merge(fromJS(action.payload.updates)) : note,
        ),
      );

    case DRAFT_NOTE_DELETE:
      return state.update('notes', notes =>
        notes.filterNot(note => note.get('id') === action.payload.id),
      );

    case NOTES_POLLING_UPDATE:
      return state.set('notes', fromJS(action.payload.notes));

    default:
      return state;
  }
}

function cleanTitleForFilename(title) {
  if (!title) return 'untitled';

  const cleanedTitle = sanitizeSlug(title.toString().toLowerCase().trim(), {
    sanitize_replacement: '-',
    encoding: 'unicode',
  });

  return cleanedTitle || 'untitled';
}

export function selectCustomPath(collection, entryDraft) {
  if (!selectHasMetaPath(collection)) {
    return;
  }
  const meta = entryDraft.getIn(['entry', 'meta']);
  const path = meta && meta.get('path');

  if (!path) {
    return;
  }

  const extension = selectFolderEntryExtension(collection);
  const indexFile = get(collection.toJS(), ['meta', 'path', 'index_file']);

  // If index_file is specified, use the old behavior for backward compatibility
  if (indexFile) {
    const customPath = join(collection.get('folder'), path, `${indexFile}.${extension}`);
    return customPath;
  }

  // New behavior: generate filename from entry title
  const isNewEntry = entryDraft.getIn(['entry', 'newRecord']);
  const currentPath = entryDraft.getIn(['entry', 'path']);

  let filename;
  if (isNewEntry || !currentPath) {
    // For new entries, generate filename from title
    const entryData = entryDraft.getIn(['entry', 'data']);
    const title = entryData && entryData.get('title');
    filename = cleanTitleForFilename(title);
  } else {
    // For existing entries, preserve the current filename
    const currentFilename = basename(currentPath, `.${extension}`);
    filename = currentFilename;
  }

  const customPath = join(collection.get('folder'), path, `${filename}.${extension}`);
  return customPath;
}

export default entryDraftReducer;
