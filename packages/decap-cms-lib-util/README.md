# Lib Util

Shared utilities to handle various `decap-cms-backend-*` backends operations.

## Code structure

This structure should be the same for backends.

At first, look at `Implementation`. This is File Management System API and has factory method for `AuthComponent`.

### File Management System API

An abstraction layer between the CMS and Git-repository manager API.

Used as backend in [cms-core](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/README.md).

### Low-level abstractions for Git-repository manager API:

- `API` - used for Entry files
- `git-lfs` - used for Media files
- and more helpful utilities

### Sharing a backend's cache and retry timer

Use `requestWithBackoff(api, req)` for REST. For a client that sends its own requests,
`withBackoff(api, request, shouldRetry)` calls `request()` up to five more times if
`shouldRetry(error)` returns true. Pass the same API instance to share the pause.

`entriesByFiles` accepts an optional fifth argument, `{ localForage, read, metadataKey }`.
`read(files)` can return a partial list. The regular file readers fill in missing paths.
Have `metadataKey(path)` return a key scoped to the repository, branch and path.
Pass that key as the fourth argument to `readFileMetadata` to reuse the cached
author and date only when the file still has the same blob ID.

