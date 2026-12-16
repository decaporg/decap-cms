import APIError from './APIError';
import Cursor, { CURSOR_COMPATIBILITY_SYMBOL } from './Cursor';
import EditorialWorkflowError, { EDITORIAL_WORKFLOW_ERROR } from './EditorialWorkflowError';
import AccessTokenError, {
  isPermanentAccessTokenError,
  refreshTokenError,
} from './AccessTokenError';
import localForage from './localForage';
import { isAbsolutePath, basename, fileExtensionWithSeparator, fileExtension } from './path';
import { onlySuccessfulPromises, flowAsync, then } from './promise';
import unsentRequest from './unsentRequest';
import {
  filterByExtension,
  collectionKeyForFiles,
  getAllResponses,
  parseLinkHeader,
  parseResponse,
  responseParser,
  getPathDepth,
} from './backendUtil';
import { NotesPollingManager } from './notesPolling';
import {
  formatNoteBody,
  parseNoteBody,
  commentToNote,
  commentsToNotes,
  markOwnNotes,
} from './notesFormat';
import loadScript from './loadScript';
import getBlobSHA from './getBlobSHA';
import { asyncLock } from './asyncLock';
import {
  entriesByFiles,
  entriesByFolder,
  unpublishedEntries,
  getMediaDisplayURL,
  getMediaAsBlob,
  runWithLock,
  blobToFileObj,
  allEntriesByFolder,
} from './implementation';
import {
  readFile,
  readFileMetadata,
  isPreviewContext,
  getPreviewStatus,
  PreviewState,
  requestWithBackoff,
  withBackoff,
  getDefaultBranchName,
  throwOnConflictingBranches,
} from './API';
import {
  CMS_BRANCH_PREFIX,
  generateContentKey,
  isCMSLabel,
  labelToStatus,
  statusToLabel,
  DEFAULT_PR_BODY,
  MERGE_COMMIT_MESSAGE,
  parseContentKey,
  branchFromContentKey,
  contentKeyFromBranch,
} from './APIUtils';
import {
  createPointerFile,
  getLargeMediaFilteredMediaFiles,
  getLargeMediaPatternsFromGitAttributesFile,
  parsePointerFile,
  getPointerFileForMediaFileObj,
} from './git-lfs';

import type { PointerFile as PF } from './git-lfs';
import type { FetchError as FE, ApiRequest as AR } from './API';
import type {
  Implementation as I,
  ImplementationEntry as IE,
  UnpublishedEntryDiff as UED,
  UnpublishedEntry as UE,
  ImplementationMediaFile as IMF,
  ImplementationFile as IF,
  DisplayURLObject as DUO,
  DisplayURL as DU,
  Credentials as Cred,
  User as U,
  Entry as E,
  PersistOptions as PO,
  AssetProxy as AP,
  Config as C,
  UnpublishedEntryMediaFile as UEMF,
  DataFile as DF,
  Note as NT,
  IssueState as IS,
  CommentData as CD,
  ChangeType as CT,
  IssueChangeData as ICD,
  IssueChange as IC,
} from './implementation';
import type { NotesPollingAPI as NPA } from './notesPolling';
import type { ParsedNoteBody as PNB } from './notesFormat';
import type { AsyncLock as AL } from './asyncLock';

export type NotesPollingAPI = NPA;
export type ParsedNoteBody = PNB;
export type AsyncLock = AL;
export type Implementation = I;
export type ImplementationEntry = IE;
export type UnpublishedEntryDiff = UED;
export type UnpublishedEntry = UE;
export type ImplementationMediaFile = IMF;
export type ImplementationFile = IF;
export type DisplayURL = DU;
export type DisplayURLObject = DUO;
export type Credentials = Cred;
export type User = U;
export type Entry = E;
export type UnpublishedEntryMediaFile = UEMF;
export type PersistOptions = PO;
export type AssetProxy = AP;
export type ApiRequest = AR;
export type Config = C;
export type FetchError = FE;
export type PointerFile = PF;
export type DataFile = DF;
export type Note = NT;
export type IssueState = IS;
export type CommentData = CD;
export type IssueChangeData = ICD;
export type IssueChange = IC;
export type ChangeType = CT;

export const DecapCmsLibUtil = {
  APIError,
  Cursor,
  CURSOR_COMPATIBILITY_SYMBOL,
  EditorialWorkflowError,
  EDITORIAL_WORKFLOW_ERROR,
  localForage,
  basename,
  fileExtensionWithSeparator,
  fileExtension,
  onlySuccessfulPromises,
  flowAsync,
  then,
  unsentRequest,
  filterByExtension,
  collectionKeyForFiles,
  parseLinkHeader,
  parseResponse,
  responseParser,
  loadScript,
  getBlobSHA,
  getPathDepth,
  entriesByFiles,
  entriesByFolder,
  unpublishedEntries,
  getMediaDisplayURL,
  getMediaAsBlob,
  readFile,
  readFileMetadata,
  CMS_BRANCH_PREFIX,
  generateContentKey,
  isCMSLabel,
  labelToStatus,
  statusToLabel,
  DEFAULT_PR_BODY,
  MERGE_COMMIT_MESSAGE,
  isPreviewContext,
  getPreviewStatus,
  runWithLock,
  PreviewState,
  parseContentKey,
  createPointerFile,
  getLargeMediaFilteredMediaFiles,
  getLargeMediaPatternsFromGitAttributesFile,
  parsePointerFile,
  getPointerFileForMediaFileObj,
  branchFromContentKey,
  contentKeyFromBranch,
  blobToFileObj,
  requestWithBackoff,
  withBackoff,
  getDefaultBranchName,
  allEntriesByFolder,
  AccessTokenError,
  isPermanentAccessTokenError,
  refreshTokenError,
  throwOnConflictingBranches,
};
export {
  NotesPollingManager,
  formatNoteBody,
  parseNoteBody,
  commentToNote,
  commentsToNotes,
  markOwnNotes,
  APIError,
  Cursor,
  CURSOR_COMPATIBILITY_SYMBOL,
  EditorialWorkflowError,
  EDITORIAL_WORKFLOW_ERROR,
  localForage,
  basename,
  fileExtensionWithSeparator,
  fileExtension,
  onlySuccessfulPromises,
  flowAsync,
  then,
  unsentRequest,
  filterByExtension,
  collectionKeyForFiles,
  parseLinkHeader,
  getAllResponses,
  parseResponse,
  responseParser,
  loadScript,
  getBlobSHA,
  asyncLock,
  isAbsolutePath,
  getPathDepth,
  entriesByFiles,
  entriesByFolder,
  unpublishedEntries,
  getMediaDisplayURL,
  getMediaAsBlob,
  readFile,
  readFileMetadata,
  CMS_BRANCH_PREFIX,
  generateContentKey,
  isCMSLabel,
  labelToStatus,
  statusToLabel,
  DEFAULT_PR_BODY,
  MERGE_COMMIT_MESSAGE,
  isPreviewContext,
  getPreviewStatus,
  runWithLock,
  PreviewState,
  parseContentKey,
  createPointerFile,
  getLargeMediaFilteredMediaFiles,
  getLargeMediaPatternsFromGitAttributesFile,
  parsePointerFile,
  getPointerFileForMediaFileObj,
  branchFromContentKey,
  contentKeyFromBranch,
  blobToFileObj,
  requestWithBackoff,
  withBackoff,
  getDefaultBranchName,
  allEntriesByFolder,
  AccessTokenError,
  isPermanentAccessTokenError,
  refreshTokenError,
  throwOnConflictingBranches,
};
