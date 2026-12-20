# Change Log

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

## [3.7.1](https://github.com/decaporg/decap-cms/compare/decap-cms-backend-turbo-github@3.7.0...decap-cms-backend-turbo-github@3.7.1) (2026-12-16)

**Note:** Version bump only for package decap-cms-backend-turbo-github





# [3.7.0](https://github.com/decaporg/decap-cms/compare/decap-cms-backend-turbo-github@3.6.0...decap-cms-backend-turbo-github@3.7.0) (2026-12-03)

### Features

- support React 18 and 19 ([#8093](https://github.com/decaporg/decap-cms/issues/8093)) ([7437a63](https://github.com/decaporg/decap-cms/commit/7437a6332e875e58ea931411c3c400ea43314ffb))

# [3.6.0](https://github.com/decaporg/decap-cms/compare/decap-cms-backend-turbo-github@3.5.2...decap-cms-backend-turbo-github@3.6.0) (2026-11-18)

**Note:** Version bump only for package decap-cms-backend-turbo-github

## [3.5.2](https://github.com/decaporg/decap-cms/compare/decap-cms-backend-turbo-github@3.5.1...decap-cms-backend-turbo-github@3.5.2) (2026-10-26)

**Note:** Version bump only for package decap-cms-backend-turbo-github

## [3.5.1](https://github.com/decaporg/decap-cms/compare/decap-cms-backend-turbo-github@3.5.0...decap-cms-backend-turbo-github@3.5.1) (2026-10-14)

**Note:** Version bump only for package decap-cms-backend-turbo-github

# [3.5.0](https://github.com/decaporg/decap-cms/compare/decap-cms-backend-turbo-github@3.5.0-beta.5...decap-cms-backend-turbo-github@3.5.0) (2026-10-14)

**Note:** Version bump only for package decap-cms-backend-turbo-github

# [3.5.0-beta.5](https://github.com/decaporg/decap-cms/compare/decap-cms-backend-turbo-github@3.5.0-beta.3...decap-cms-backend-turbo-github@3.5.0-beta.5) (2026-10-13)

### Bug Fixes

- **turbo-github,turbo-gitlab:** send site_id on login and drop the GraphQL deep import ([c779d90](https://github.com/decaporg/decap-cms/commit/c779d90b180efa2dd2a03755766b563d23c33008))

### Features

- **lib-turbo:** share the Turbo backends' session, fetch, cache and login code ([367b528](https://github.com/decaporg/decap-cms/commit/367b5286afe2c98bb28be38866b43275ab63bd65))

# [3.5.0-beta.4](https://github.com/decaporg/decap-cms/compare/decap-cms-backend-turbo-github@3.5.0-beta.3...decap-cms-backend-turbo-github@3.5.0-beta.4) (2026-10-12)

### Bug Fixes

- **turbo-github,turbo-gitlab:** send site_id on login and drop the GraphQL deep import ([c779d90](https://github.com/decaporg/decap-cms/commit/c779d90b180efa2dd2a03755766b563d23c33008))

### Features

- **lib-turbo:** share the Turbo backends' session, fetch, cache and login code ([367b528](https://github.com/decaporg/decap-cms/commit/367b5286afe2c98bb28be38866b43275ab63bd65))

# [3.5.0-beta.3](https://github.com/decaporg/decap-cms/compare/decap-cms-backend-turbo-github@3.5.0-beta.2...decap-cms-backend-turbo-github@3.5.0-beta.3) (2026-10-08)

### Bug Fixes

- **turbo-gitlab:** end a dead session once instead of failing every request ([ae38113](https://github.com/decaporg/decap-cms/commit/ae38113192bdfc3b7453f10e44614fff2f77005f))
- **turbo:** end a dead session once instead of failing every request ([ef2cefa](https://github.com/decaporg/decap-cms/commit/ef2cefaead2c043c5594a6f3cafd2d1b79649972))
- **turbo:** make the editor bridge opt-in ([3983a1a](https://github.com/decaporg/decap-cms/commit/3983a1a775fe469ac29313ed6bf34a0b3c1c4217))
- **turbo:** refuse login to a site the user is not assigned to ([918c481](https://github.com/decaporg/decap-cms/commit/918c48132f92861fab60c07975adb3ee17b12dc7))
- **turbo:** stop CMS tabs and the dashboard logging each other out ([fbb445d](https://github.com/decaporg/decap-cms/commit/fbb445dd39be3a97f10b7bde059ca85d478dfa7c))

### Features

- **core:** editor API, field actions and the Turbo editor bridge ([2884f29](https://github.com/decaporg/decap-cms/commit/2884f29fc2e72661b98b24d0f126ed5b2a6db311))

# [3.5.0-beta.2](https://github.com/decaporg/decap-cms/compare/decap-cms-backend-turbo-github@3.5.0-beta.1...decap-cms-backend-turbo-github@3.5.0-beta.2) (2026-09-22)

### Features

- attribute Turbo notes to signed-in editor and fix github issue lookup ([2414aca](https://github.com/decaporg/decap-cms/commit/2414aca6e024ad8e3d417ac7b547491592cca66e))

# [3.5.0-beta.1](https://github.com/decaporg/decap-cms/compare/decap-cms-backend-turbo-github@3.5.0-beta.0...decap-cms-backend-turbo-github@3.5.0-beta.1) (2026-09-14)

### Bug Fixes

- **turbo-github:** send the branch this deploy edits as the commit base ([fc3b647](https://github.com/decaporg/decap-cms/commit/fc3b64788eec1817a4cb02316eff4484921831d9))

# 3.5.0-beta.0 (2026-09-10)

### Bug Fixes

- **backend-turbo-github:** reinstate unsaved files in collection sync ([03a283d](https://github.com/decaporg/decap-cms/commit/03a283d289c6a9d6d0b7df1f0d18aafe96019d1c))
- **core,turbo-github:** three defects in deploy watching ([90b58c8](https://github.com/decaporg/decap-cms/commit/90b58c82234907f0b0342edc0f4681b7dc9a070d))
- **deploy-status:** only the site's own branch can be Live ([69f5776](https://github.com/decaporg/decap-cms/commit/69f57764b0d31cafc306c9d3f8a7deb9de7da257))
- don't let a stale trailing refresh mask a successful active-site update ([ea0a9ea](https://github.com/decaporg/decap-cms/commit/ea0a9ea7f6409ed161d75e31377a65ca04c79e23))
- pass site_id as query param so exchange CORS preflight can validate it ([473577b](https://github.com/decaporg/decap-cms/commit/473577beb3f2721e9271d359310e6620ebf6e428))
- refresh stale token before setting active site id in Supabase ([a8534c5](https://github.com/decaporg/decap-cms/commit/a8534c5e933b13e33115ea18085a3412125e02f6))
- **turbo-backends:** refresh session before authenticated requests ([1259a0a](https://github.com/decaporg/decap-cms/commit/1259a0ab0803b19f8e269c8a3c6130a9963d4232))
- **turbo-github,turbo-gitlab:** let config.yml's branch beat the sites row ([c38e1fa](https://github.com/decaporg/decap-cms/commit/c38e1fa36cc2805b7a224a6f2c7cfee28f25a446))
- **turbo-github,turbo-gitlab:** make control-plane repo/branch authoritative over config.yml ([affc358](https://github.com/decaporg/decap-cms/commit/affc3584898c5c36e84f230a2084f4c441710642))
- **turbo-github,turbo-gitlab:** refresh the token before fetching permissions ([e456ac6](https://github.com/decaporg/decap-cms/commit/e456ac6dbf74e9787929513b84a2ca2b70ed48a9))
- **turbo-github,turbo-gitlab:** stop sending an email, and log the branch actually committed to ([28e58fd](https://github.com/decaporg/decap-cms/commit/28e58fd764e02714b72f33163c9f246f59d87e87))
- **turbo-github,turbo-gitlab:** treat a dead refresh token as terminal ([0aba0fc](https://github.com/decaporg/decap-cms/commit/0aba0fc7a145ea92b955ad8366d0d65fdb0799b3))
- **turbo-github:** do not watch a deploy for an editorial-workflow save ([3529064](https://github.com/decaporg/decap-cms/commit/35290647f6d6c512b9ea83fddbdf8fb34f1366d4))
- **turbo-github:** three defects in the ledger watcher ([73fc570](https://github.com/decaporg/decap-cms/commit/73fc570b2146e626d53f959733b96c8739db870f))
- **turbo-github:** verify a cached entry is current before trusting it ([9062ea9](https://github.com/decaporg/decap-cms/commit/9062ea9aebfcad7087943cb810b4f637d8c445d4))

### Features

- add turbo gitlab backend, rename turbo-github ([ea09b39](https://github.com/decaporg/decap-cms/commit/ea09b3995721227d0eb57c329ad2616d3defd439))
- **backend-turbo-github:** commit via Turbo edge endpoint ([9033db7](https://github.com/decaporg/decap-cms/commit/9033db71879c8ee4512818aee447cb7717bb0ace))
- **backend-turbo:** add save-path metrics to cms_entry_saved event ([476ee34](https://github.com/decaporg/decap-cms/commit/476ee34fa40dbe659ce36e1a0b8c57269c196a40))
- **core,turbo-github:** async, entry-scoped deploy notifications (A4b) ([ce3ef09](https://github.com/decaporg/decap-cms/commit/ce3ef092ab65d73502d3340ab281b33c26050ce9))
- **deploy-status:** a Deploys page and a header state indicator (A8) ([1827898](https://github.com/decaporg/decap-cms/commit/18278989b65d3f5dcef1f433feed7e84e00d346f))
- **deploy-status:** saved entry and published-to columns, stateful nav ([6bce67b](https://github.com/decaporg/decap-cms/commit/6bce67b506ef075f412107ff0be8e114910a216d))
- **deploys:** live per branch, a stalled state, and table controls ([feb232e](https://github.com/decaporg/decap-cms/commit/feb232e87f57c5558bd6c29da2470d8c509f6340))
- exchange one-time code for tokens instead of reading them from URL ([a5280e8](https://github.com/decaporg/decap-cms/commit/a5280e85dbfa52487699fc9c597abab505973fc5))
- **turbo-github,turbo-gitlab:** add getToken ([c664150](https://github.com/decaporg/decap-cms/commit/c66415095f48be3e721be4e61a8b6b093653d6d9))
- **turbo-github,turbo-gitlab:** enrich cms_entry_saved telemetry ([eb40df6](https://github.com/decaporg/decap-cms/commit/eb40df66a575b121eb15a143a21e7e3ec268b612))
- **turbo-github,turbo-gitlab:** show signed-in user identity and clear session on logout ([295ae6d](https://github.com/decaporg/decap-cms/commit/295ae6dae7989b8006b2579e564dbb1461631ee8))
- **turbo-github:** flag assets in the commit payload (B2) ([05ad284](https://github.com/decaporg/decap-cms/commit/05ad284cd750bc55c5dda2532364bb46ec6cb98a))
- **turbo-github:** poll site_deployments for deploy status (A3) ([b95546d](https://github.com/decaporg/decap-cms/commit/b95546d9c026900232e56f380ad906952cdcbc29)), closes [#1](https://github.com/decaporg/decap-cms/issues/1) [#2](https://github.com/decaporg/decap-cms/issues/2)
- **turbo-github:** serve files collections from the Turbo cache ([14d0e9a](https://github.com/decaporg/decap-cms/commit/14d0e9a077187adf91ba6f3be898bd4717dfe7ef))
- **turbo-gitlab:** sync collections server-side, matching turbo-github ([4d9400b](https://github.com/decaporg/decap-cms/commit/4d9400bd5703f36882ce10a9cdfb71e596414ee8))
- **turbo:** surface a deferred sync instead of silently short collections ([7b42f7c](https://github.com/decaporg/decap-cms/commit/7b42f7c6aa7235cb8e74d0b4077e600f7d6b04b4))

### Performance Improvements

- **core,turbo-github,turbo-gitlab:** stop hydrating every draft, cache i18n siblings ([b26cb27](https://github.com/decaporg/decap-cms/commit/b26cb27223714928e06b684527ca233559e8f769))
- **core,turbo-github:** answer "is this entry in the workflow" from state ([f8e58ae](https://github.com/decaporg/decap-cms/commit/f8e58aeea99ebbaa41fd19d438f2c20cb033ee47))
- **turbo-github,turbo-gitlab,backend-github:** cut redundant and duplicate reads ([133dd26](https://github.com/decaporg/decap-cms/commit/133dd267c28f50a4d324b8a8d2575e76cc8ffefc))
- **turbo-github:** route a first editorial-workflow save through \_content/commit ([cd9b028](https://github.com/decaporg/decap-cms/commit/cd9b02829a881aaac6034ae98667914049dd6019))
