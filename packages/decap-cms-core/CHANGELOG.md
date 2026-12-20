# Change Log

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

# [3.23.0](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.22.0...decap-cms-core@3.23.0) (2026-12-16)


### Bug Fixes

* **core:** keep editorial workflow deploy preview links current ([#8127](https://github.com/decaporg/decap-cms/issues/8127)) ([fc869da](https://github.com/decaporg/decap-cms/commit/fc869dad5ff60920d82d591c65888a30bbd4330a)), closes [decaporg/decap-turbo#17](https://github.com/decaporg/decap-turbo/issues/17) [decaporg/decap-turbo#17](https://github.com/decaporg/decap-turbo/issues/17)
* **lib-widgets:** escape the collection folder when computing dirname ([#8122](https://github.com/decaporg/decap-cms/issues/8122)) ([9897e4d](https://github.com/decaporg/decap-cms/commit/9897e4d126dde2eaffc1b680577a15b59af9b83d))


### Features

* **core:** let widgets set a default value for new entries ([#8119](https://github.com/decaporg/decap-cms/issues/8119)) ([e35fcdd](https://github.com/decaporg/decap-cms/commit/e35fcddadae7bcd43d77d5a5551d406e8e800e5d)), closes [#1424](https://github.com/decaporg/decap-cms/issues/1424) [#1424](https://github.com/decaporg/decap-cms/issues/1424)





# [3.22.0](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.21.0...decap-cms-core@3.22.0) (2026-12-03)

### Bug Fixes

- **backend-gitlab:** only list editorial merge requests from cms/ branches ([#8100](https://github.com/decaporg/decap-cms/issues/8100)) ([74e016a](https://github.com/decaporg/decap-cms/commit/74e016af4a189b3b41eb13c54f07707fa363d739))
- **core:** keep entry card image values out of the generated CSS ([51d3ab5](https://github.com/decaporg/decap-cms/commit/51d3ab59e8ce324e1f744f40bc992762a18bd459))
- **core:** keep preview scrollable after resizing the editor panes ([#8090](https://github.com/decaporg/decap-cms/issues/8090)) ([209180e](https://github.com/decaporg/decap-cms/commit/209180e2817a328861706881a007bc49cf155c93)), closes [#7800](https://github.com/decaporg/decap-cms/issues/7800)
- **core:** load the entry in the address when the editor moves to another one ([#8110](https://github.com/decaporg/decap-cms/issues/8110)) ([470e51c](https://github.com/decaporg/decap-cms/commit/470e51cd1e59d9260f65ddd9e3e6b009e6852796))
- **core:** open the first collection when its name has special characters ([#8102](https://github.com/decaporg/decap-cms/issues/8102)) ([85b028e](https://github.com/decaporg/decap-cms/commit/85b028e204b80b939343fd61043fe49b2367113c)), closes [#7337](https://github.com/decaporg/decap-cms/issues/7337)
- **core:** resolve cached media assets from public folder paths ([#8112](https://github.com/decaporg/decap-cms/issues/8112)) ([1a1d148](https://github.com/decaporg/decap-cms/commit/1a1d14819883174549ddb20c36dde4f1ce34f5f5)), closes [#7639](https://github.com/decaporg/decap-cms/issues/7639)
- **core:** search all text fields in search all ([#8089](https://github.com/decaporg/decap-cms/issues/8089)) ([4fafeb1](https://github.com/decaporg/decap-cms/commit/4fafeb18540badc137bc12751c4067d9ada2a9b7)), closes [#8088](https://github.com/decaporg/decap-cms/issues/8088)
- **core:** show field label in default preview for long values ([#8091](https://github.com/decaporg/decap-cms/issues/8091)) ([19dbd62](https://github.com/decaporg/decap-cms/commit/19dbd625e7d342b6deed517a5879deb4754bef88)), closes [#7532](https://github.com/decaporg/decap-cms/issues/7532)
- **core:** upload the original image when media processing fails ([#8111](https://github.com/decaporg/decap-cms/issues/8111)) ([3005161](https://github.com/decaporg/decap-cms/commit/3005161fde381107a64b86741c38878a55e406dc))
- never move other entries along with a moved entry ([#8101](https://github.com/decaporg/decap-cms/issues/8101)) ([966373c](https://github.com/decaporg/decap-cms/commit/966373ce25771033bbb35c3aaaf95f09eab1be7d)), closes [#8107](https://github.com/decaporg/decap-cms/issues/8107)

### Features

- support React 18 and 19 ([#8093](https://github.com/decaporg/decap-cms/issues/8093)) ([7437a63](https://github.com/decaporg/decap-cms/commit/7437a6332e875e58ea931411c3c400ea43314ffb))

# [3.21.0](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.20.2...decap-cms-core@3.21.0) (2026-11-18)

### Bug Fixes

- **core:** allow a blank meta path when it is not required ([#8058](https://github.com/decaporg/decap-cms/issues/8058)) ([dd5e670](https://github.com/decaporg/decap-cms/commit/dd5e6703c04bad5eb8fa6ed6190bbf73b9b4a9f0)), closes [#7094](https://github.com/decaporg/decap-cms/issues/7094)
- **core:** ignore entry loads the user has already left ([#8079](https://github.com/decaporg/decap-cms/issues/8079)) ([c18246a](https://github.com/decaporg/decap-cms/commit/c18246ab004a9bb25f66ad014c4b941b7b3a728c)), closes [#8065](https://github.com/decaporg/decap-cms/issues/8065) [#5055](https://github.com/decaporg/decap-cms/issues/5055)
- **core:** keep config field order when writing JSON files ([#8060](https://github.com/decaporg/decap-cms/issues/8060)) ([ae9b74e](https://github.com/decaporg/decap-cms/commit/ae9b74e97d902bc1dd3c28407b37bec9aa8c3e94))
- **core:** keep the case of nested entry paths in their slug ([#8071](https://github.com/decaporg/decap-cms/issues/8071)) ([930dc66](https://github.com/decaporg/decap-cms/commit/930dc6641f33248f4a2cdf24ea7a4c1b17522ccd)), closes [#8007](https://github.com/decaporg/decap-cms/issues/8007) [#8068](https://github.com/decaporg/decap-cms/issues/8068)
- **core:** never overwrite an entry when a nested path is taken ([#8082](https://github.com/decaporg/decap-cms/issues/8082)) ([0d561b5](https://github.com/decaporg/decap-cms/commit/0d561b5b7885425931948c85e270f8e9f8c6f799))
- **core:** reset regex state when validating field pattern ([#8061](https://github.com/decaporg/decap-cms/issues/8061)) ([00d12c4](https://github.com/decaporg/decap-cms/commit/00d12c4b1da0b207b44df59b7c48e41f8e6b5632)), closes [#6500](https://github.com/decaporg/decap-cms/issues/6500)
- **core:** resolve i18n locale paths relative to the collection folder ([#8072](https://github.com/decaporg/decap-cms/issues/8072)) ([5afea43](https://github.com/decaporg/decap-cms/commit/5afea43e7d8348a4eb0ca625ff458d51d0ea48a8)), closes [#8069](https://github.com/decaporg/decap-cms/issues/8069)
- **core:** skip config schema validation when eval is forbidden ([#8084](https://github.com/decaporg/decap-cms/issues/8084)) ([bf6fca1](https://github.com/decaporg/decap-cms/commit/bf6fca1cf317a4c750c4e82f50d4b8844824c48a)), closes [#2138](https://github.com/decaporg/decap-cms/issues/2138)
- **core:** update editor controls after filling in from another locale ([#8064](https://github.com/decaporg/decap-cms/issues/8064)) ([a80a56c](https://github.com/decaporg/decap-cms/commit/a80a56c4a25b955c58e4f7e0ba8c60cb144f1e2b)), closes [#7507](https://github.com/decaporg/decap-cms/issues/7507)
- file control listens to getAsset changes and only rerenders when… ([#8057](https://github.com/decaporg/decap-cms/issues/8057)) ([1246e44](https://github.com/decaporg/decap-cms/commit/1246e44ff5f82f7aeedeae975acac9b23e4176ab)), closes [#8055](https://github.com/decaporg/decap-cms/issues/8055) [#8055](https://github.com/decaporg/decap-cms/issues/8055)

### Features

- **core:** add configurable slug collision policy ([#7999](https://github.com/decaporg/decap-cms/issues/7999)) ([0f02721](https://github.com/decaporg/decap-cms/commit/0f02721f0d057217a026bc63da9d4ee98736de4d))

## [3.20.2](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.20.1...decap-cms-core@3.20.2) (2026-10-26)

### Bug Fixes

- **core:** add min and max to relation field types ([#8034](https://github.com/decaporg/decap-cms/issues/8034)) ([3eb4401](https://github.com/decaporg/decap-cms/commit/3eb44011911e203b223f57f3e83496c84f9802d3)), closes [#6800](https://github.com/decaporg/decap-cms/issues/6800)
- **core:** allow uppercase characters in nested collection meta path ([#8007](https://github.com/decaporg/decap-cms/issues/8007)) ([3071551](https://github.com/decaporg/decap-cms/commit/307155155c865f322ba3c36fdbdacb2ea7bcc349)), closes [#7461](https://github.com/decaporg/decap-cms/issues/7461)
- **core:** never evaluate JavaScript front matter ([a2b0ae1](https://github.com/decaporg/decap-cms/commit/a2b0ae1539d35129b530c43ff4fd957de2656841))
- **core:** preserve full entries returned by preSave handlers ([#7989](https://github.com/decaporg/decap-cms/issues/7989)) ([3d0f655](https://github.com/decaporg/decap-cms/commit/3d0f6550bb699776da72a3c0c550c4f908d5f7e4)), closes [#7966](https://github.com/decaporg/decap-cms/issues/7966)
- place slug collision suffix before collection path ([#8000](https://github.com/decaporg/decap-cms/issues/8000)) ([9155f27](https://github.com/decaporg/decap-cms/commit/9155f271ea47a000a275f869acf16020c8cd3f99))
- several small issues ([#8043](https://github.com/decaporg/decap-cms/issues/8043)) ([70d8e25](https://github.com/decaporg/decap-cms/commit/70d8e2560fc424f220a957a5c35a8161bd173bed)), closes [#2209](https://github.com/decaporg/decap-cms/issues/2209) [#3562](https://github.com/decaporg/decap-cms/issues/3562) [#3622](https://github.com/decaporg/decap-cms/issues/3622) [#3828](https://github.com/decaporg/decap-cms/issues/3828) [#4753](https://github.com/decaporg/decap-cms/issues/4753) [#5125](https://github.com/decaporg/decap-cms/issues/5125) [#6215](https://github.com/decaporg/decap-cms/issues/6215) [#7105](https://github.com/decaporg/decap-cms/issues/7105) [#7203](https://github.com/decaporg/decap-cms/issues/7203)

## [3.20.1](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.20.0...decap-cms-core@3.20.1) (2026-10-14)

**Note:** Version bump only for package decap-cms-core

# [3.20.0](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.20.0-beta.4...decap-cms-core@3.20.0) (2026-10-14)

**Note:** Version bump only for package decap-cms-core

# [3.20.0-beta.4](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.20.0-beta.2...decap-cms-core@3.20.0-beta.4) (2026-10-13)

### Bug Fixes

- **core:** hide create, delete and publish on view-only collections ([915b0be](https://github.com/decaporg/decap-cms/commit/915b0bec8660ce1421a0b184ac698d2d59cdc8a0))
- **core:** search body only on backends that search it, and other GA fixes ([e57639b](https://github.com/decaporg/decap-cms/commit/e57639bcd7f91a3541cd95280dd0125ec13ecc9e))

# [3.20.0-beta.3](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.20.0-beta.2...decap-cms-core@3.20.0-beta.3) (2026-10-12)

### Bug Fixes

- **core:** hide create, delete and publish on view-only collections ([915b0be](https://github.com/decaporg/decap-cms/commit/915b0bec8660ce1421a0b184ac698d2d59cdc8a0))
- **core:** search body only on backends that search it, and other GA fixes ([e57639b](https://github.com/decaporg/decap-cms/commit/e57639bcd7f91a3541cd95280dd0125ec13ecc9e))

# [3.20.0-beta.2](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.20.0-beta.1...decap-cms-core@3.20.0-beta.2) (2026-10-08)

### Bug Fixes

- **core:** keep field actions from re-rendering every field ([b98ac09](https://github.com/decaporg/decap-cms/commit/b98ac09d6ee41c29eb0237959352b37be42ab28e)), closes [#7793](https://github.com/decaporg/decap-cms/issues/7793)
- **core:** keep generated slugs and i18n deletes within what git accepts ([9752f3c](https://github.com/decaporg/decap-cms/commit/9752f3c662fabd2e7ddcb74782c5c3fb37b957ef))
- **core:** stop a failed workflow load from retrying on every render ([20c99e0](https://github.com/decaporg/decap-cms/commit/20c99e0c443feb3a2dba23fd10c657f54e58dc0e))
- **turbo:** end a dead session once instead of failing every request ([ef2cefa](https://github.com/decaporg/decap-cms/commit/ef2cefaead2c043c5594a6f3cafd2d1b79649972))
- **turbo:** make the editor bridge opt-in ([3983a1a](https://github.com/decaporg/decap-cms/commit/3983a1a775fe469ac29313ed6bf34a0b3c1c4217))
- **turbo:** stop CMS tabs and the dashboard logging each other out ([fbb445d](https://github.com/decaporg/decap-cms/commit/fbb445dd39be3a97f10b7bde059ca85d478dfa7c))

### Features

- **core:** editor API, field actions and the Turbo editor bridge ([2884f29](https://github.com/decaporg/decap-cms/commit/2884f29fc2e72661b98b24d0f126ed5b2a6db311))

# [3.20.0-beta.1](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.20.0-beta.0...decap-cms-core@3.20.0-beta.1) (2026-09-22)

### Features

- attribute Turbo notes to signed-in editor and fix github issue lookup ([2414aca](https://github.com/decaporg/decap-cms/commit/2414aca6e024ad8e3d417ac7b547491592cca66e))

## [3.19.1](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.19.0...decap-cms-core@3.19.1) (2026-09-22)

**Note:** Version bump only for package decap-cms-core

# [3.20.0-beta.0](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.19.0...decap-cms-core@3.20.0-beta.0) (2026-09-10)

### Bug Fixes

- always route local_backend through proxy detection ([479d9b0](https://github.com/decaporg/decap-cms/commit/479d9b0a73440f5166a82831edebd3c07602cc6c))
- **core,media-library-s3:** stop handing media libraries the refresh token ([27927cb](https://github.com/decaporg/decap-cms/commit/27927cbbec0189c7e1220cda9da4692a8a57ed5a))
- **core,turbo-github:** three defects in deploy watching ([90b58c8](https://github.com/decaporg/decap-cms/commit/90b58c82234907f0b0342edc0f4681b7dc9a070d))
- **core:** do not let a stale listing certify a draft as published ([ccdd71d](https://github.com/decaporg/decap-cms/commit/ccdd71d30bd0ac768e1a95a7e9a7ef02c7fd1948))
- **core:** don't let a create overwrite an existing i18n entry ([d3d40d1](https://github.com/decaporg/decap-cms/commit/d3d40d1b3a8e7604e3ebe8839517e23328a53051))
- **core:** give the unpublished-entry shortcut a freshness window ([591c145](https://github.com/decaporg/decap-cms/commit/591c14591d6be18a13e2dc3889fc59916921cc5d))
- **core:** key a new workflow entry on the slug the backend committed ([efbd052](https://github.com/decaporg/decap-cms/commit/efbd05279483aa0a13390128309e88a568cb6b96))
- **core:** let a new save clear the previous deploy toast in every state ([6e7bee0](https://github.com/decaporg/decap-cms/commit/6e7bee01f7ec24782440114b2406a9b81d79d7f2))
- **core:** let an update cancel a queued dismissal ([a115a19](https://github.com/decaporg/decap-cms/commit/a115a1906d4c772da9b099f8c2cf493391d1c01e))
- **core:** match the preview-path sentinel by origin, not by prefix ([7f6e6b1](https://github.com/decaporg/decap-cms/commit/7f6e6b1b55dcd2ea7acd237e0e49ffc8430b8613))
- **core:** stop a persisted slug passing for a loaded workflow list ([5deeb6e](https://github.com/decaporg/decap-cms/commit/5deeb6e68f9206bf2153d4c351f64be83a764850))
- **core:** stop Editor crashing when its route names a collection missing from state ([465bdd7](https://github.com/decaporg/decap-cms/commit/465bdd7b08be4e8b14cc7b47ae190e5db8ce1d55))
- **deploy-status:** only the site's own branch can be Live ([69f5776](https://github.com/decaporg/decap-cms/commit/69f57764b0d31cafc306c9d3f8a7deb9de7da257))
- **deploy-status:** subscribe once the user exists, not only at mount ([4339011](https://github.com/decaporg/decap-cms/commit/43390116c416967112439e8af3ec0f236f3611d4))
- **deploys:** name the success state in the filter ([a32ba30](https://github.com/decaporg/decap-cms/commit/a32ba3051b20d59478913b97a9f9792760cb0a37))
- dispatch doneAuthenticating after login failure ([8ee54c9](https://github.com/decaporg/decap-cms/commit/8ee54c97c12bbf067718ff898f9317ae4d118ad0))
- make pnpm run build and lint work under corepack-managed pnpm ([2792b04](https://github.com/decaporg/decap-cms/commit/2792b04c9ff9c80b780850fbb3b0b31e3659bb68))
- release editor before media library reload on entry save ([b51a744](https://github.com/decaporg/decap-cms/commit/b51a744885158529066fee890d25ea68d4237861))
- reload entries after persist based on backend config ([8caaf54](https://github.com/decaporg/decap-cms/commit/8caaf5416138d97bb6ca591a5f68e4452e2a370d))

### Features

- add S3-compatible media library, remove standalone Bunny package ([8d19951](https://github.com/decaporg/decap-cms/commit/8d1995164017e6c6c5b7263acd4da91be7ea0686))
- add turbo gitlab backend, rename turbo-github ([ea09b39](https://github.com/decaporg/decap-cms/commit/ea09b3995721227d0eb57c329ad2616d3defd439))
- **core,turbo-github:** async, entry-scoped deploy notifications (A4b) ([ce3ef09](https://github.com/decaporg/decap-cms/commit/ce3ef092ab65d73502d3340ab281b33c26050ce9))
- **core:** follow a save's deploy in one updating toast (A4) ([4aa5b0a](https://github.com/decaporg/decap-cms/commit/4aa5b0afc2c14dd62097eecb9967e843a49d29d9))
- **deap-turbo:** create decap-turbo backend - wip ([17f228a](https://github.com/decaporg/decap-cms/commit/17f228ad5e9ef0281a4c8db2c2faff97cc6f563f))
- **decap-turbo:** add backend preload config check in handleLocalBackend function ([9cd8963](https://github.com/decaporg/decap-cms/commit/9cd8963bf2e4ddd3bf2c7cc55f555629bd600b21))
- **decap-turbo:** implement backend-agnostic permissions handling ([bd173a2](https://github.com/decaporg/decap-cms/commit/bd173a2294fea62a4e4b4fe8a891e9e4b9263c21))
- **decap-turbo:** update configuration handling and improve error messaging ([f8f151b](https://github.com/decaporg/decap-cms/commit/f8f151b2597c25cd7bb84f3a5cad690b427d2845))
- **deploy-status:** a Deploys page and a header state indicator (A8) ([1827898](https://github.com/decaporg/decap-cms/commit/18278989b65d3f5dcef1f433feed7e84e00d346f))
- **deploy-status:** saved entry and published-to columns, stateful nav ([6bce67b](https://github.com/decaporg/decap-cms/commit/6bce67b506ef075f412107ff0be8e114910a216d))
- **deploys:** filter by the state shown, and sort every column ([b3b3a6a](https://github.com/decaporg/decap-cms/commit/b3b3a6a43d01b2381d83dccb4736c3fbefa966fe))
- **deploys:** live per branch, a stalled state, and table controls ([feb232e](https://github.com/decaporg/decap-cms/commit/feb232e87f57c5558bd6c29da2470d8c509f6340))
- harden turbo backend auth, config, and API error handling ([ae1bd79](https://github.com/decaporg/decap-cms/commit/ae1bd79389019716b49111d8fcaeb23ee359a992))
- **proxy:** add supabase-github-proxy as possible backend in CmsBackendType ([24be973](https://github.com/decaporg/decap-cms/commit/24be973e02c3cac4173c19ac6326f44c15aef18e))
- **proxy:** force reload entries after publishing if backend is supabase-github-proxy ([dc9b27c](https://github.com/decaporg/decap-cms/commit/dc9b27cc4fc04cbbf809407ec88da599b02af86e))
- **proxy:** wip - first draft / caching allEntriesByFolder ([56ca436](https://github.com/decaporg/decap-cms/commit/56ca436725668a997ba4ee24122d1e10bbb2ed3c))
- rename turbo keys, add backend config resolver ([60b963b](https://github.com/decaporg/decap-cms/commit/60b963ba094255fb9de7052e516b5b65fc3fd1d7))
- **supabase-github-proxy:** add site_id support, update readme ([87ed396](https://github.com/decaporg/decap-cms/commit/87ed3964e035d3b8d6666dce0e5f31e4db1c08dd))
- **supabase-github-proxy:** allow searching on the cached backend query ([a8bec9b](https://github.com/decaporg/decap-cms/commit/a8bec9b874e09373abe05444c89b1921599a6238))
- **turbo-github,turbo-gitlab:** show signed-in user identity and clear session on logout ([295ae6d](https://github.com/decaporg/decap-cms/commit/295ae6dae7989b8006b2579e564dbb1461631ee8))
- **widget-markdown:** support inline custom editor components ([#7958](https://github.com/decaporg/decap-cms/issues/7958)) ([65526d2](https://github.com/decaporg/decap-cms/commit/65526d2daa8e38a998f59b8c3476e27e3b166656)), closes [#7951](https://github.com/decaporg/decap-cms/issues/7951) [#7936](https://github.com/decaporg/decap-cms/issues/7936)

### Performance Improvements

- **core,turbo-github,turbo-gitlab:** stop hydrating every draft, cache i18n siblings ([b26cb27](https://github.com/decaporg/decap-cms/commit/b26cb27223714928e06b684527ca233559e8f769))
- **core,turbo-github:** answer "is this entry in the workflow" from state ([f8e58ae](https://github.com/decaporg/decap-cms/commit/f8e58aeea99ebbaa41fd19d438f2c20cb033ee47))

# [3.19.0](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.18.1...decap-cms-core@3.19.0) (2026-09-10)

### Features

- **widget-markdown:** support inline custom editor components ([#7958](https://github.com/decaporg/decap-cms/issues/7958)) ([e857f7d](https://github.com/decaporg/decap-cms/commit/e857f7dac60872a499b16c36ad38adce7489c383)), closes [#7951](https://github.com/decaporg/decap-cms/issues/7951) [#7936](https://github.com/decaporg/decap-cms/issues/7936)

## [3.18.1](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.18.0...decap-cms-core@3.18.1) (2026-09-08)

### Bug Fixes

- applying collection filter on i18n: single file ([#7612](https://github.com/decaporg/decap-cms/issues/7612)) ([8b56355](https://github.com/decaporg/decap-cms/commit/8b563553a396d4fbcff54b40ad391fdee192e11e))
- Windows path-mock regression and media library upload/delete edge case ([#7965](https://github.com/decaporg/decap-cms/issues/7965)) ([d532e66](https://github.com/decaporg/decap-cms/commit/d532e66237ed07bbdfcbea7ba2d97a8a4032c8de))

# [3.18.0](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.17.1...decap-cms-core@3.18.0) (2026-08-31)

### Bug Fixes

- solve flaky/failing tests ([#7951](https://github.com/decaporg/decap-cms/issues/7951)) ([bfe0dfd](https://github.com/decaporg/decap-cms/commit/bfe0dfd65b888f8c20f6afb879fcaff495cee7b1))

## [3.17.1](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.17.0...decap-cms-core@3.17.1) (2026-07-24)

### Bug Fixes

- bump incompatible react-tostify version ([#7914](https://github.com/decaporg/decap-cms/issues/7914)) ([d8436e6](https://github.com/decaporg/decap-cms/commit/d8436e6a2536c57f200448d10ede5aa87f0a65f8))

# [3.17.0](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.16.0...decap-cms-core@3.17.0) (2026-07-23)

### Bug Fixes

- add separator and sorting for unpublished entries ([#7624](https://github.com/decaporg/decap-cms/issues/7624)) ([2f5c54d](https://github.com/decaporg/decap-cms/commit/2f5c54d96d3eaf657d0b75a0a2578073731907a7)), closes [#7542](https://github.com/decaporg/decap-cms/issues/7542)
- remove weird padding from group by headings ([#7866](https://github.com/decaporg/decap-cms/issues/7866)) ([825f3d8](https://github.com/decaporg/decap-cms/commit/825f3d8e40b328d6e52f435a8c1aba271bf24016))

### Features

- add collection size limit feature ([#7451](https://github.com/decaporg/decap-cms/issues/7451)) ([40c4ac0](https://github.com/decaporg/decap-cms/commit/40c4ac0d5ee126b92f35fa3651d1f4aacbdea733))

# [3.16.0](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.15.0...decap-cms-core@3.16.0) (2026-06-15)

### Features

- **locales:** unify "New entry" button label to "＋ %{collectionLabel}" across all locales ([#7842](https://github.com/decaporg/decap-cms/issues/7842)) ([0e82bc5](https://github.com/decaporg/decap-cms/commit/0e82bc5fbf4670cf64a933e9abda89e7ac3a0637))

# [3.15.0](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.14.0...decap-cms-core@3.15.0) (2026-06-08)

### Bug Fixes

- remove unused dependencies and specify missing dependencies ([#7833](https://github.com/decaporg/decap-cms/issues/7833)) ([e324a14](https://github.com/decaporg/decap-cms/commit/e324a142f7f0ba63c760b2e8524d971c35200f87))

### Features

- **ui:** make collections and workflow views responsive ([#7827](https://github.com/decaporg/decap-cms/issues/7827)) ([11f3540](https://github.com/decaporg/decap-cms/commit/11f35405cd1a1d1216e97b890173f46436752019))
- **ui:** make media library responsive ([#7820](https://github.com/decaporg/decap-cms/issues/7820)) ([3c3fd81](https://github.com/decaporg/decap-cms/commit/3c3fd819fbdbff08e6a0a4d2df15857a8d03c983))

# [3.14.0](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.13.0...decap-cms-core@3.14.0) (2026-06-01)

### Bug Fixes

- **#7794:** populate relation widget from url ([#7806](https://github.com/decaporg/decap-cms/issues/7806)) ([f8de615](https://github.com/decaporg/decap-cms/commit/f8de615a52860e06848a4ff9d2da2fee653a552a)), closes [#7794](https://github.com/decaporg/decap-cms/issues/7794)
- **core:** return full entry object from invokeEvent instead of just data ([#7667](https://github.com/decaporg/decap-cms/issues/7667)) ([6ef2f9b](https://github.com/decaporg/decap-cms/commit/6ef2f9bdf81ce9df55642fe1414e5e687cff95fd))
- **richtext:** invalid imports, rich text widget types, improve paste handling ([#7803](https://github.com/decaporg/decap-cms/issues/7803)) ([9db5e1e](https://github.com/decaporg/decap-cms/commit/9db5e1ed29bfa7e1500e5374aea13796d31f1021)), closes [#7796](https://github.com/decaporg/decap-cms/issues/7796) [#7797](https://github.com/decaporg/decap-cms/issues/7797) [#7802](https://github.com/decaporg/decap-cms/issues/7802)

### Features

- include slug and path in result ([#7436](https://github.com/decaporg/decap-cms/issues/7436)) ([17fb630](https://github.com/decaporg/decap-cms/commit/17fb6306d7e5001df75e8d5b832838fbdf61c4a6))
- **slugs:** allow filters in template strings ([#6690](https://github.com/decaporg/decap-cms/issues/6690)) ([25db74b](https://github.com/decaporg/decap-cms/commit/25db74b710b351258d2d39385d1f8254821544e3)), closes [#4783](https://github.com/decaporg/decap-cms/issues/4783)
- **ui:** make app header responsive ([#7825](https://github.com/decaporg/decap-cms/issues/7825)) ([64118e4](https://github.com/decaporg/decap-cms/commit/64118e404b47c2efbb1b1842f3da87dfae23767b)), closes [#7298](https://github.com/decaporg/decap-cms/issues/7298)
- **ui:** make dropdown positioning responsive ([#7828](https://github.com/decaporg/decap-cms/issues/7828)) ([2fdf798](https://github.com/decaporg/decap-cms/commit/2fdf798412188559738c5bbd5f593c3f352d24fc))

# [3.13.0](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.12.0...decap-cms-core@3.13.0) (2026-04-17)

### Features

- allow special characters to pass through slugification ([#6220](https://github.com/decaporg/decap-cms/issues/6220)) ([074354d](https://github.com/decaporg/decap-cms/commit/074354d9a83d63d87818ff1c527c38262a421426))

# [3.12.0](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.11.0...decap-cms-core@3.12.0) (2026-04-16)

### Bug Fixes

- **frontmatter:** improve duplicate frontmatter key error handling ([#7679](https://github.com/decaporg/decap-cms/issues/7679)) ([cbe162d](https://github.com/decaporg/decap-cms/commit/cbe162d740bcbfafc4e76a77ac49e2029bc3a4c4))

### Features

- add config option to enable Signed-off-by in commit messages ([#7766](https://github.com/decaporg/decap-cms/issues/7766)) ([4b9ea40](https://github.com/decaporg/decap-cms/commit/4b9ea4040f3b858793052cee287caa3cce2f3af3))

### Performance Improvements

- use Clipboard API ([#7780](https://github.com/decaporg/decap-cms/issues/7780)) ([c90804f](https://github.com/decaporg/decap-cms/commit/c90804fa623020dd7246cc8154c6992a1bc2a79e))

# [3.11.0](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.10.1...decap-cms-core@3.11.0) (2026-03-24)

### Bug Fixes

- increase deploy preview polling and cancel on unmount ([#7758](https://github.com/decaporg/decap-cms/issues/7758)) ([a814f95](https://github.com/decaporg/decap-cms/commit/a814f953af4723a38e99ec0cd066f6000229b978))
- set PENDING status on deploy preview request and failure ([#7756](https://github.com/decaporg/decap-cms/issues/7756)) ([d9e4292](https://github.com/decaporg/decap-cms/commit/d9e4292a14a722bd8e1c5a8da2337c9bf3fec814)), closes [#7755](https://github.com/decaporg/decap-cms/issues/7755)

### Features

- add configurable issue url ([#7734](https://github.com/decaporg/decap-cms/issues/7734)) ([56e057b](https://github.com/decaporg/decap-cms/commit/56e057b9332d69663e7b52b22938d463497161e2))
- add loading feedback to deploy preview button ([#7757](https://github.com/decaporg/decap-cms/issues/7757)) ([61d8b8b](https://github.com/decaporg/decap-cms/commit/61d8b8bdc0a89a29e546cd3ac58ce0f67936f551))

## [3.10.1](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.10.0...decap-cms-core@3.10.1) (2026-02-23)

### Bug Fixes

- **a11y:** aria-labels ([#7720](https://github.com/decaporg/decap-cms/issues/7720)) ([cc92370](https://github.com/decaporg/decap-cms/commit/cc92370595a85590ffede50a99259d52ba3eb76b))

# [3.10.0](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.9.0...decap-cms-core@3.10.0) (2025-12-18)

### Bug Fixes

- **lib-util:** treat root-relative media paths as absolute ([#7650](https://github.com/decaporg/decap-cms/issues/7650)) ([5d0e417](https://github.com/decaporg/decap-cms/commit/5d0e4175f042f43b2e63cc57b631d6b684fea0fc))
- slugFormatter populates date template variables using date from entry if it exists ([#7633](https://github.com/decaporg/decap-cms/issues/7633)) ([b5a7de0](https://github.com/decaporg/decap-cms/commit/b5a7de02c8fa47faab3a7ef2389439d7552c68ac))

### Features

- add default_sort option to sortable fields ([#7665](https://github.com/decaporg/decap-cms/issues/7665)) ([5e782ee](https://github.com/decaporg/decap-cms/commit/5e782ee33ab7b7f144fd34ed817b2a93caa4f942))

# [3.9.0](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.8.1...decap-cms-core@3.9.0) (2025-09-30)

### Bug Fixes

- **7281:** remove the string "DRAFT_MEDIA_FILES" ([#7432](https://github.com/decaporg/decap-cms/issues/7432)) ([cbde141](https://github.com/decaporg/decap-cms/commit/cbde14160a41f27c22e686f65461272f9ba4fa1f))

### Features

- add allow_remove and allow_reorder flags ([#7573](https://github.com/decaporg/decap-cms/issues/7573)) ([ff961f4](https://github.com/decaporg/decap-cms/commit/ff961f4bfe7c0a8970451d9b21645738b6cb1560))

## [3.8.1](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.8.0...decap-cms-core@3.8.1) (2025-07-31)

**Note:** Version bump only for package decap-cms-core

# [3.8.0](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.7.1...decap-cms-core@3.8.0) (2025-07-15)

### Bug Fixes

- apply duplicate i18n values on entry load ([#7145](https://github.com/decaporg/decap-cms/issues/7145)) ([fc88f4f](https://github.com/decaporg/decap-cms/commit/fc88f4fecfb698ff2456f2cafcf757078773d999))

### Features

- add logo to header ([#7487](https://github.com/decaporg/decap-cms/issues/7487)) ([b540ace](https://github.com/decaporg/decap-cms/commit/b540acec943eb231df6aac7b1d515d9b4b84fa5d))

## [3.7.1](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.7.0...decap-cms-core@3.7.1) (2025-07-10)

**Note:** Version bump only for package decap-cms-core

# [3.7.0](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.6.3...decap-cms-core@3.7.0) (2025-06-26)

### Bug Fixes

- **#7375:** fix dependency issues ([#7394](https://github.com/decaporg/decap-cms/issues/7394)) ([871ee26](https://github.com/decaporg/decap-cms/commit/871ee2653bb26b500efb39b6862e8d3681ec0338))

## [3.6.3](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.6.2...decap-cms-core@3.6.3) (2025-06-06)

### Bug Fixes

- dropdown menu with adjusts to content ([#7490](https://github.com/decaporg/decap-cms/issues/7490)) ([0a47bc4](https://github.com/decaporg/decap-cms/commit/0a47bc4dd41019e0ba5a520881b4ac2441e7250c))

## [3.6.2](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.6.1...decap-cms-core@3.6.2) (2025-05-15)

### Bug Fixes

- **#7371:** Duplicate Localized Content When Duplicating Entries with i18n Enabled ([#7372](https://github.com/decaporg/decap-cms/issues/7372)) ([c5b1dfe](https://github.com/decaporg/decap-cms/commit/c5b1dfe50ae34230c735d58dd1df475fa17ee578)), closes [#7371](https://github.com/decaporg/decap-cms/issues/7371)
- **nested-i18n:** pass newPath only when customPath differs from current path ([#7418](https://github.com/decaporg/decap-cms/issues/7418)) ([86d41d7](https://github.com/decaporg/decap-cms/commit/86d41d79b20583041570bce30b46835a36bcecf2))

## [3.6.1](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.6.0...decap-cms-core@3.6.1) (2025-02-13)

**Note:** Version bump only for package decap-cms-core

# [3.6.0](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.5.0...decap-cms-core@3.6.0) (2025-01-29)

### Bug Fixes

- **widgetsFor:** return widgets for variable type lists ([#7296](https://github.com/decaporg/decap-cms/issues/7296)) ([9be2693](https://github.com/decaporg/decap-cms/commit/9be2693d1b35bf56c7ef05bdece6c24a21ba7567)), closes [/github.com/decaporg/decap-cms/issues/2307#issuecomment-638326225](https://github.com//github.com/decaporg/decap-cms/issues/2307/issues/issuecomment-638326225)

### Features

- **nested collections:** allow non-index files ([#7359](https://github.com/decaporg/decap-cms/issues/7359)) ([47a2f70](https://github.com/decaporg/decap-cms/commit/47a2f70ef788ae8e61bbbc0ac21e00d68d0029d0)), closes [#4972](https://github.com/decaporg/decap-cms/issues/4972)
- visual editing (click-to-edit) ([#7374](https://github.com/decaporg/decap-cms/issues/7374)) ([989c2dd](https://github.com/decaporg/decap-cms/commit/989c2dd6ed80f69b572b8b73c4e37b5106ae04fb))

# [3.5.0](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.4.2...decap-cms-core@3.5.0) (2024-11-12)

### Bug Fixes

- clear field error in Editor after the field value is changed ([#7216](https://github.com/decaporg/decap-cms/issues/7216)) ([d9655ea](https://github.com/decaporg/decap-cms/commit/d9655eae8cc47fb3a63815f75321710b5192c6ef))

## [3.4.2](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.4.1...decap-cms-core@3.4.2) (2024-08-13)

### Reverts

- Revert "Update dependencies (#7264)" ([22d483a](https://github.com/decaporg/decap-cms/commit/22d483a5b0c654071ae05735ac4f49abdc13d38c)), closes [#7264](https://github.com/decaporg/decap-cms/issues/7264)

## [3.4.1](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.4.0...decap-cms-core@3.4.1) (2024-08-13)

**Note:** Version bump only for package decap-cms-core

# [3.4.0](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.3.7...decap-cms-core@3.4.0) (2024-08-07)

### Bug Fixes

- **i18n:** allow to store the new entry in the draft after a pre save ([#7227](https://github.com/decaporg/decap-cms/issues/7227)) ([dc8b684](https://github.com/decaporg/decap-cms/commit/dc8b68408576a320424e226e59c95a92cb0b134f))
- improve field error position ([#7260](https://github.com/decaporg/decap-cms/issues/7260)) ([853487b](https://github.com/decaporg/decap-cms/commit/853487b2645ec9fa8a24a829b0028c620c7b6734))

## [3.3.7](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.3.6...decap-cms-core@3.3.7) (2024-06-27)

### Bug Fixes

- change AppHeaderButton style fixing [#7208](https://github.com/decaporg/decap-cms/issues/7208) ([#7209](https://github.com/decaporg/decap-cms/issues/7209)) ([7483f19](https://github.com/decaporg/decap-cms/commit/7483f191025b52af8957ea87119ac4f9490b65de))
- change EditorToolbar position style ([#7198](https://github.com/decaporg/decap-cms/issues/7198)) ([dc71d72](https://github.com/decaporg/decap-cms/commit/dc71d728138cd322b815ae40eb297e43327105b2)), closes [#7197](https://github.com/decaporg/decap-cms/issues/7197)

## [3.3.6](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.3.5...decap-cms-core@3.3.6) (2024-03-29)

**Note:** Version bump only for package decap-cms-core

## [3.3.5](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.3.4...decap-cms-core@3.3.5) (2024-03-28)

**Note:** Version bump only for package decap-cms-core

## [3.3.4](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.3.3...decap-cms-core@3.3.4) (2024-03-21)

**Note:** Version bump only for package decap-cms-core

## [3.3.3](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.3.2...decap-cms-core@3.3.3) (2024-03-08)

### Bug Fixes

- /decaporg/decap-cms/issues/6812 show code widget content if initially hidden ([#7131](https://github.com/decaporg/decap-cms/issues/7131)) ([b18b51b](https://github.com/decaporg/decap-cms/commit/b18b51bc876d3aad887b56ea1ef191c45b40fbcb))
- images not loading in editor ([#7111](https://github.com/decaporg/decap-cms/issues/7111)) ([0c68d20](https://github.com/decaporg/decap-cms/commit/0c68d20005fd1c8d340eebb8e06d67daed6ee18e))

## [3.3.2](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.3.1...decap-cms-core@3.3.2) (2024-02-21)

**Note:** Version bump only for package decap-cms-core

## [3.3.1](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.3.0...decap-cms-core@3.3.1) (2024-02-01)

**Note:** Version bump only for package decap-cms-core

# [3.3.0](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.3.0-beta.4...decap-cms-core@3.3.0) (2024-02-01)

**Note:** Version bump only for package decap-cms-core

# [3.3.0-beta.4](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.3.0-beta.3...decap-cms-core@3.3.0-beta.4) (2024-01-31)

### Bug Fixes

- add EOL for files ([#7039](https://github.com/decaporg/decap-cms/issues/7039)) ([6a45d3b](https://github.com/decaporg/decap-cms/commit/6a45d3b0571590f0f6be4b735a07cb94cb4e1439))

# [3.3.0-beta.3](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.3.0-beta.2...decap-cms-core@3.3.0-beta.3) (2024-01-16)

### Bug Fixes

- avoid unnecessary rerenders ([#7004](https://github.com/decaporg/decap-cms/issues/7004)) ([fdfb497](https://github.com/decaporg/decap-cms/commit/fdfb49758148bd104dfd8dec753793e762c372b0))
- change dayjs to per-package dependency ([#6992](https://github.com/decaporg/decap-cms/issues/6992)) ([0c278b0](https://github.com/decaporg/decap-cms/commit/0c278b0a83d93233d3b3e860d3029df20fe1c501))

# [3.3.0-beta.2](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.3.0-beta.1...decap-cms-core@3.3.0-beta.2) (2023-11-23)

### Performance Improvements

- replace moment with dayjs ([#6980](https://github.com/decaporg/decap-cms/issues/6980)) ([22370b1](https://github.com/decaporg/decap-cms/commit/22370b13e49a4a5f58a60ebd4bc40ce4b141eb11))

# [3.3.0-beta.1](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.3.0-beta.0...decap-cms-core@3.3.0-beta.1) (2023-11-23)

**Note:** Version bump only for package decap-cms-core

# [3.3.0-beta.0](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.3.0...decap-cms-core@3.3.0-beta.0) (2023-10-20)

### Reverts

- Revert "chore(release): publish" ([b89fc89](https://github.com/decaporg/decap-cms/commit/b89fc894dfbb5f4136b2e5427fd25a29378a58c6))

## [3.2.8](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.2.6...decap-cms-core@3.2.8) (2023-10-20)

### Features

- **backend:** add gitea backend ([#6808](https://github.com/decaporg/decap-cms/issues/6808)) ([0d89a58](https://github.com/decaporg/decap-cms/commit/0d89a58e93f64f868ff3e4e8f0945ccf166ad738))

## [3.2.7](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.2.6...decap-cms-core@3.2.7) (2023-10-20)

### Features

- **backend:** add gitea backend ([#6808](https://github.com/decaporg/decap-cms/issues/6808)) ([0d89a58](https://github.com/decaporg/decap-cms/commit/0d89a58e93f64f868ff3e4e8f0945ccf166ad738))

## [3.2.6](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.2.5...decap-cms-core@3.2.6) (2023-10-13)

### Bug Fixes

- handle single file i18n ([#6942](https://github.com/decaporg/decap-cms/issues/6942)) ([283fe5b](https://github.com/decaporg/decap-cms/commit/283fe5bafa079a631247e9bc7ff1ac8fccdf5f69))

## [3.2.5](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.2.4...decap-cms-core@3.2.5) (2023-10-11)

### Bug Fixes

- consider i18n structure when determining regex ruleString for github backend ([#6937](https://github.com/decaporg/decap-cms/issues/6937)) ([1aac51d](https://github.com/decaporg/decap-cms/commit/1aac51d864e15a6b1646eb13ca8d95ad8554b0d5))

## [3.2.4](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.2.3...decap-cms-core@3.2.4) (2023-09-06)

**Note:** Version bump only for package decap-cms-core

## [3.2.3](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.2.2...decap-cms-core@3.2.3) (2023-09-06)

### Bug Fixes

- fill from locale error if undefined ([#6897](https://github.com/decaporg/decap-cms/issues/6897)) ([2c8aaf8](https://github.com/decaporg/decap-cms/commit/2c8aaf8c589da8436588b33261e6af9701d59b42))

### Performance Improvements

- filter by path when loading collection from github backend ([#6898](https://github.com/decaporg/decap-cms/issues/6898)) ([18ef773](https://github.com/decaporg/decap-cms/commit/18ef773f35db1b7ef3ab5a0f25527d87745b9c73))

## [3.2.2](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.2.1...decap-cms-core@3.2.2) (2023-08-25)

### Bug Fixes

- update peer dependencies ([#6886](https://github.com/decaporg/decap-cms/issues/6886)) ([e580ce5](https://github.com/decaporg/decap-cms/commit/e580ce52ce5f80fa040e8fbcab7fed0744f4f695))

## [3.2.1](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.2.0...decap-cms-core@3.2.1) (2023-08-25)

**Note:** Version bump only for package decap-cms-core

# [3.2.0](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.1.1...decap-cms-core@3.2.0) (2023-08-24)

### Features

- register custom formats take 2 ([#6205](https://github.com/decaporg/decap-cms/issues/6205)) ([b3d41ea](https://github.com/decaporg/decap-cms/commit/b3d41eaede2253b92b52fba3c49968d20abe86b0))

## [3.1.1](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.1.0...decap-cms-core@3.1.1) (2023-08-23)

### Bug Fixes

- adding multiple images via media library ([b1a6a63](https://github.com/decaporg/decap-cms/commit/b1a6a634f86b426db92a21fa04c32836fa760721))
- lint medialibrary ([39932d2](https://github.com/decaporg/decap-cms/commit/39932d27540480c56b3afc2a816a48a886cfc4d6))

# [3.1.0](https://github.com/decaporg/decap-cms/compare/decap-cms-core@3.0.0...decap-cms-core@3.1.0) (2023-08-23)

### Features

- changed minimum of 2 locales to minimum of 1 ([#6406](https://github.com/decaporg/decap-cms/issues/6406)) ([f3a30b5](https://github.com/decaporg/decap-cms/commit/f3a30b56090d57163ee70dcb12b024706dbc086b))

# [3.0.0](https://github.com/decaporg/decap-cms/compare/decap-cms-core@2.56.0...decap-cms-core@3.0.0) (2023-08-18)

**Note:** Version bump only for package decap-cms-core

# [2.56.0](https://github.com/decaporg/decap-cms/compare/decap-cms-core@2.56.0-beta.1...decap-cms-core@2.56.0) (2023-08-18)

**Note:** Version bump only for package decap-cms-core

# 2.56.0-beta.1 (2023-08-18)

### Features

- rename packages ([#6863](https://github.com/decaporg/decap-cms/issues/6863)) ([d515e7b](https://github.com/decaporg/decap-cms/commit/d515e7bd33216a775d96887b08c4f7b1962941bb))

# [2.56.0-beta.0](https://github.com/decaporg/decap-cms/compare/decap-cms-core@2.55.2...decap-cms-core@2.56.0-beta.0) (2023-07-27)

### Bug Fixes

- **#6355:** publish button dropdown items overflow menu ([#6796](https://github.com/decaporg/decap-cms/issues/6796)) ([88382dc](https://github.com/decaporg/decap-cms/commit/88382dc100924b28adaf545879a5845654e594f1)), closes [#6355](https://github.com/decaporg/decap-cms/issues/6355)
- accessibility - color contrast and keyboard navigation ([#6757](https://github.com/decaporg/decap-cms/issues/6757)) ([194d1ce](https://github.com/decaporg/decap-cms/commit/194d1ce351c35d3feed4c1be704fbf79ac3c0efa))
- sets a limit for editor minSize in editor split view ([#6492](https://github.com/decaporg/decap-cms/issues/6492)) ([48719f6](https://github.com/decaporg/decap-cms/commit/48719f6242a542446ff141a6599acaf4c9a03724))

### Features

- add choose url option to file or image ts interface ([#6466](https://github.com/decaporg/decap-cms/issues/6466)) ([4f4eb38](https://github.com/decaporg/decap-cms/commit/4f4eb381c2c3d87420d5d7c84eec3dca101faf81))
- **decap-cms-core:** add lazy property to images in Media Library ([#6613](https://github.com/decaporg/decap-cms/issues/6613)) ([aa16cb8](https://github.com/decaporg/decap-cms/commit/aa16cb878094cda5e9e687b61066fbbbc1e71d48))

## [2.55.2](https://github.com/decaporg/decap-cms/compare/decap-cms-core@2.55.1...decap-cms-core@2.55.2) (2022-04-13)

### Bug Fixes

- preview show error stack trace ([#6281](https://github.com/decaporg/decap-cms/issues/6281)) ([ada077d](https://github.com/decaporg/decap-cms/commit/ada077d22c28eb2e6999b30b868740912af44111))

## [2.55.1](https://github.com/decaporg/decap-cms/compare/decap-cms-core@2.55.0...decap-cms-core@2.55.1) (2022-04-13)

### Bug Fixes

- **relation-widget:** i18n options ([#6299](https://github.com/decaporg/decap-cms/issues/6299)) ([4bf6464](https://github.com/decaporg/decap-cms/commit/4bf64642e4c0be4adce81af1d407bdbd5770a727))

# [2.55.0](https://github.com/decaporg/decap-cms/compare/decap-cms-core@2.54.8...decap-cms-core@2.55.0) (2022-03-28)

### Features

- **image-widget:** media library gallery tools ([#6087](https://github.com/decaporg/decap-cms/issues/6087)) ([#6236](https://github.com/decaporg/decap-cms/issues/6236)) ([80c577a](https://github.com/decaporg/decap-cms/commit/80c577a462e91e29ce3517cf1419af35d9de3928))

## [2.54.8](https://github.com/decaporg/decap-cms/compare/decap-cms-core@2.54.7...decap-cms-core@2.54.8) (2022-03-14)

### Bug Fixes

- replace instanceof check ([#6284](https://github.com/decaporg/decap-cms/issues/6284)) ([a0d3917](https://github.com/decaporg/decap-cms/commit/a0d391724973161b68891a7ebcf4fdac4fe2384c))

## [2.54.7](https://github.com/decaporg/decap-cms/compare/decap-cms-core@2.54.6...decap-cms-core@2.54.7) (2022-03-08)

**Note:** Version bump only for package decap-cms-core

## [2.54.6](https://github.com/decaporg/decap-cms/compare/decap-cms-core@2.54.5...decap-cms-core@2.54.6) (2022-02-28)

### Bug Fixes

- **i18n:** fix that unable to delete page with SINGLE_FILE i18n structure ([#6218](https://github.com/decaporg/decap-cms/issues/6218)) ([a14580a](https://github.com/decaporg/decap-cms/commit/a14580a7549c7576fd1c6f5bc4fde0373215ec99))

## [2.54.5](https://github.com/decaporg/decap-cms/compare/decap-cms-core@2.54.4...decap-cms-core@2.54.5) (2022-01-21)

### Bug Fixes

- remove redundant log from EditorControlPane ([#6141](https://github.com/decaporg/decap-cms/issues/6141)) ([6c924db](https://github.com/decaporg/decap-cms/commit/6c924db10b9f1baab15cdcebdc1e2c01bca4ec83))

## [2.54.4](https://github.com/decaporg/decap-cms/compare/decap-cms-core@2.54.3...decap-cms-core@2.54.4) (2022-01-21)

**Note:** Version bump only for package decap-cms-core

## [2.54.3](https://github.com/decaporg/decap-cms/compare/decap-cms-core@2.54.2...decap-cms-core@2.54.3) (2021-12-21)

### Bug Fixes

- **deps:** update dependency react-frame-component to v5.2.1 ([#6048](https://github.com/decaporg/decap-cms/issues/6048)) ([f558ce0](https://github.com/decaporg/decap-cms/commit/f558ce06e3692ec4fa59189cdcc7f06e8d6c58bf))

## [2.54.2](https://github.com/decaporg/decap-cms/compare/decap-cms-core@2.54.1...decap-cms-core@2.54.2) (2021-12-08)

### Bug Fixes

- add generic type support for CmsWidget and CmsWidgetParam ([#6018](https://github.com/decaporg/decap-cms/issues/6018)) ([83fc501](https://github.com/decaporg/decap-cms/commit/83fc5018a5df650b7052b584ccff15698164b139))

## [2.54.1](https://github.com/decaporg/decap-cms/compare/decap-cms-core@2.54.0...decap-cms-core@2.54.1) (2021-12-03)

### Bug Fixes

- **types:** Add missing `auth_type` to `CmsBackend` type ([#5981](https://github.com/decaporg/decap-cms/issues/5981)) ([db4dd10](https://github.com/decaporg/decap-cms/commit/db4dd10f4794d4e45daee4f2a74bda1e45919abe))

# [2.54.0](https://github.com/decaporg/decap-cms/compare/decap-cms-core@2.53.1...decap-cms-core@2.54.0) (2021-11-01)

### Features

- **locales:** allow copying data from other locales ([#5850](https://github.com/decaporg/decap-cms/issues/5850)) ([#5881](https://github.com/decaporg/decap-cms/issues/5881)) ([5e2d181](https://github.com/decaporg/decap-cms/commit/5e2d1814981e2c09762b18d9ff66d1fefcbe73b3))

## [2.53.1](https://github.com/decaporg/decap-cms/compare/decap-cms-core@2.53.0...decap-cms-core@2.53.1) (2021-10-25)

### Bug Fixes

- **i18n:** return the correct locale from filenames ([#5922](https://github.com/decaporg/decap-cms/issues/5922)) ([6a42f98](https://github.com/decaporg/decap-cms/commit/6a42f98b518d2b42c6e181e4dffdae8115b22f1e))

# [2.53.0](https://github.com/decaporg/decap-cms/compare/decap-cms-core@2.52.0...decap-cms-core@2.53.0) (2021-10-21)

### Features

- **core:** pass `locale` to custom preview templates ([#5912](https://github.com/decaporg/decap-cms/issues/5912)) ([c789852](https://github.com/decaporg/decap-cms/commit/c7898525ecdc67e55886774ce3fbfffb644542f5)), closes [#5911](https://github.com/decaporg/decap-cms/issues/5911)

# [2.52.0](https://github.com/decaporg/decap-cms/compare/decap-cms-core@2.51.1...decap-cms-core@2.52.0) (2021-10-18)

### Features

- display author of changes in workflow tab ([#5780](https://github.com/decaporg/decap-cms/issues/5780)) ([3f607e4](https://github.com/decaporg/decap-cms/commit/3f607e41d9c4d8fe5329a9ab6841cada7742825e))

## [2.51.1](https://github.com/decaporg/decap-cms/compare/decap-cms-core@2.51.0...decap-cms-core@2.51.1) (2021-10-08)

### Bug Fixes

- **i18n:** fixes that preview not changing with locale ([#5875](https://github.com/decaporg/decap-cms/issues/5875)) ([b331cc6](https://github.com/decaporg/decap-cms/commit/b331cc6373a715a022e92405bb2082dee961a8c6))

# [2.51.0](https://github.com/decaporg/decap-cms/compare/decap-cms-core@2.50.0...decap-cms-core@2.51.0) (2021-09-30)

### Features

- change invoke CMS Events to throw Error ([#5813](https://github.com/decaporg/decap-cms/issues/5813)) ([90bf4cb](https://github.com/decaporg/decap-cms/commit/90bf4cb06a630b8839e17c6b44b0bd2871fdece4))

# [2.50.0](https://github.com/decaporg/decap-cms/compare/decap-cms-core@2.49.0...decap-cms-core@2.50.0) (2021-09-13)

### Features

- fallback to title when identifier_field is missing ([#5775](https://github.com/decaporg/decap-cms/issues/5775)) ([bd46a75](https://github.com/decaporg/decap-cms/commit/bd46a7540328f45abad378a672274edc5859870b))

# [2.49.0](https://github.com/decaporg/decap-cms/compare/decap-cms-core@2.48.0...decap-cms-core@2.49.0) (2021-09-10)

### Bug Fixes

- remove svg checkmark from editor toolbar ([#5776](https://github.com/decaporg/decap-cms/issues/5776)) ([6190822](https://github.com/decaporg/decap-cms/commit/6190822506c796833dda0ffe1686af3564d8d177))

### Features

- pass strikethrough markdown for hint message on field ([#5727](https://github.com/decaporg/decap-cms/issues/5727)) ([27f0448](https://github.com/decaporg/decap-cms/commit/27f04484e688ac4b4f990548e643297134647299))

# [2.48.0](https://github.com/decaporg/decap-cms/compare/decap-cms-core@2.47.2...decap-cms-core@2.48.0) (2021-08-30)

### Features

- remove space between buttons ([#5729](https://github.com/decaporg/decap-cms/issues/5729)) ([737573a](https://github.com/decaporg/decap-cms/commit/737573a98b0ae8a0ba13384ab0afca3d6fe134ed))

## [2.47.2](https://github.com/decaporg/decap-cms/compare/decap-cms-core@2.47.1...decap-cms-core@2.47.2) (2021-08-17)

### Bug Fixes

- **markdown-widget:** support arbitrary component order ([#5597](https://github.com/decaporg/decap-cms/issues/5597)) ([fbfab7c](https://github.com/decaporg/decap-cms/commit/fbfab7cda54aba68c948188d0ad5660431d275fc))

## [2.47.1](https://github.com/decaporg/decap-cms/compare/decap-cms-core@2.47.0...decap-cms-core@2.47.1) (2021-08-10)

### Bug Fixes

- **workflow:** indicate that disabled publish button is not clickable ([#5698](https://github.com/decaporg/decap-cms/issues/5698)) ([e2842d8](https://github.com/decaporg/decap-cms/commit/e2842d85ddd93c3959b6b157e9b114b265549057))

# [2.47.0](https://github.com/decaporg/decap-cms/compare/decap-cms-core@2.46.0...decap-cms-core@2.47.0) (2021-08-03)

### Features

- disable 'Save' button when there are no changes ([#5595](https://github.com/decaporg/decap-cms/issues/5595)) ([4b566a7](https://github.com/decaporg/decap-cms/commit/4b566a78f4282a6f04caf3deafaaac4d74acfd63))

# [2.46.0](https://github.com/decaporg/decap-cms/compare/decap-cms-core@2.45.0...decap-cms-core@2.46.0) (2021-07-25)

### Features

- **widget-markdown:** allow registering remark plugins ([#5633](https://github.com/decaporg/decap-cms/issues/5633)) ([437f4bc](https://github.com/decaporg/decap-cms/commit/437f4bc634c5a52758bd06ab1709f2e66a71dce7))

# [2.45.0](https://github.com/decaporg/decap-cms/compare/decap-cms-core@2.44.0...decap-cms-core@2.45.0) (2021-07-07)

### Features

- pass markdown for hint message on field ([#5584](https://github.com/decaporg/decap-cms/issues/5584)) ([610421e](https://github.com/decaporg/decap-cms/commit/610421ea6722276e37fe3c6123386d20fbbac1cf))

# [2.44.0](https://github.com/decaporg/decap-cms/compare/decap-cms-core@2.43.0...decap-cms-core@2.44.0) (2021-07-07)

### Features

- show current status in status button ([#5574](https://github.com/decaporg/decap-cms/issues/5574)) ([fbc3728](https://github.com/decaporg/decap-cms/commit/fbc3728294b7eb23fb65cb47b3892c92d39b8148))

# [2.43.0](https://github.com/decaporg/decap-cms/compare/decap-cms-core@2.42.0...decap-cms-core@2.43.0) (2021-07-06)

### Features

- **open-authoring:** add hover tooltip ([#5567](https://github.com/decaporg/decap-cms/issues/5567)) ([1822815](https://github.com/decaporg/decap-cms/commit/1822815118b9d35fce8e65a8424f2cb748253ac3))

# [2.42.0](https://github.com/decaporg/decap-cms/compare/decap-cms-core@2.41.0...decap-cms-core@2.42.0) (2021-07-06)

### Features

- hide delete entry if open authoring ([#5568](https://github.com/decaporg/decap-cms/issues/5568)) ([9e4fd37](https://github.com/decaporg/decap-cms/commit/9e4fd37d1127af2916d04db5c0fff7bb45efe473))

# [2.41.0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.40.12...decap-cms-core@2.41.0) (2021-06-24)

### Features

- make search optional ([58bfa2d](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/58bfa2d96efd6d14410cb9c453b8291b90008562))

## [2.40.12](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.40.11...decap-cms-core@2.40.12) (2021-06-10)

**Note:** Version bump only for package decap-cms-core

## [2.40.11](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.40.10...decap-cms-core@2.40.11) (2021-06-01)

**Note:** Version bump only for package decap-cms-core

## [2.40.10](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.40.9...decap-cms-core@2.40.10) (2021-05-31)

**Note:** Version bump only for package decap-cms-core

## [2.40.9](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.40.8...decap-cms-core@2.40.9) (2021-05-30)

**Note:** Version bump only for package decap-cms-core

## [2.40.8](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.40.7...decap-cms-core@2.40.8) (2021-05-30)

**Note:** Version bump only for package decap-cms-core

## [2.40.7](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.40.6...decap-cms-core@2.40.7) (2021-05-30)

### Bug Fixes

- **types:** mark registerEventListener options as optional ([#5443](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/5443)) ([3f351ea](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/3f351ea745a9a464d695c2574d43c9894db3fea9))

## [2.40.6](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.40.5...decap-cms-core@2.40.6) (2021-05-23)

### Bug Fixes

- **deps:** update react-dnd monorepo (major) ([#5405](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/5405)) ([5974ee8](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/5974ee83112658e86a265049a72a577cafbb93a4))

## [2.40.5](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.40.4...decap-cms-core@2.40.5) (2021-05-19)

**Note:** Version bump only for package decap-cms-core

## [2.40.4](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.40.3...decap-cms-core@2.40.4) (2021-05-19)

### Bug Fixes

- **config:** allow empty public folder for collection,file,field ([#5391](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/5391)) ([558b21f](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/558b21f7002e3239d7632674fe57886425f7e15b))

## [2.40.3](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.40.2...decap-cms-core@2.40.3) (2021-05-12)

### Bug Fixes

- **deps:** update dependency react-sortable-hoc to v2 ([#5371](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/5371)) ([b5dabc2](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/b5dabc212953348bee83d41c36ca1f949c87b6b5))

## [2.40.2](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.40.1...decap-cms-core@2.40.2) (2021-05-12)

### Bug Fixes

- **deps:** update dependency react-scroll-sync to ^0.9.0 ([#5370](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/5370)) ([bd9adda](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/bd9adda64adbbea4a8c6c036c5f450250b272bb1))

## [2.40.1](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.40.0...decap-cms-core@2.40.1) (2021-05-10)

### Bug Fixes

- type for CmsEventListener handler property ([#5353](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/5353)) ([db66c7e](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/db66c7e8ddb6c6969f4f9d786bd7981514e01f2d))

# [2.40.0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.39.8...decap-cms-core@2.40.0) (2021-05-04)

### Features

- added react 17 as peer dependency in packages ([#5316](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/5316)) ([9e42380](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/9e423805707321396eec137f5b732a5b07a0dd3f))

## [2.39.8](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.39.7...decap-cms-core@2.39.8) (2021-05-03)

### Bug Fixes

- **deps:** update dependency react-waypoint to v10 ([#5329](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/5329)) ([fc908b7](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/fc908b7489bb3167998af372c68628e1b609e6cf))

## [2.39.7](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.39.6...decap-cms-core@2.39.7) (2021-04-29)

### Bug Fixes

- allow absolute urls in public_folder ([#5311](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/5311)) ([d1bcbe0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/d1bcbe0a4c06e1ecc6ab1b46e7b16b8eac41bf8a))
- Remove `Unpublish` UI button if collection has a `delete: false`. ([#3887](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3887)) ([#5314](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/5314)) ([724d172](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/724d172cf03256782e764cf8abb0b3920c6da435))
- **deps:** update dependency react-frame-component to v5 ([#5299](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/5299)) ([b8eea35](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/b8eea354795729f89e9603d1a8344cb52954bb92))

## [2.39.6](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.39.5...decap-cms-core@2.39.6) (2021-04-18)

**Note:** Version bump only for package decap-cms-core

## [2.39.5](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.39.4...decap-cms-core@2.39.5) (2021-04-13)

### Bug Fixes

- add missing dependencies ([#5265](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/5265)) ([1e12e20](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/1e12e208d4a797dff2031d8b52369cf14a39cfeb))

## [2.39.4](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.39.3...decap-cms-core@2.39.4) (2021-04-07)

**Note:** Version bump only for package decap-cms-core

## [2.39.3](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.39.2...decap-cms-core@2.39.3) (2021-04-07)

**Note:** Version bump only for package decap-cms-core

## [2.39.2](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.39.1...decap-cms-core@2.39.2) (2021-04-06)

### Bug Fixes

- allow any default list as default value for list widgets ([#5030](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/5030)) ([83c2354](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/83c235423e76023fe10f167c8f9087cba7a4c922))

## [2.39.1](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.39.0...decap-cms-core@2.39.1) (2021-04-01)

### Bug Fixes

- **deps:** update dependency immer to v9 ([#5149](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/5149)) ([fb543bd](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/fb543bd929fe47bf0c611c88a177ae51ea94ebb5))

# [2.39.0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.38.10...decap-cms-core@2.39.0) (2021-03-30)

### Bug Fixes

- [#5143](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/5143) added types for registerWidget() ([#5158](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/5158)) ([ec1ba5f](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/ec1ba5ff0b8cddf9b804e37ace6d329ff713b93c))
- **deps:** update dependency ajv to v8 ([#5178](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/5178)) ([f470fdf](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/f470fdf32d02084af5c03522e6a3f0c8c0f92dc4))

### Features

- [#5082](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/5082) add persistMedia function in widget props ([#5124](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/5124)) ([21bb212](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/21bb2128eee79e1dd407cff1a53910ee4be4ef69))

## [2.38.10](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.38.9...decap-cms-core@2.38.10) (2021-03-21)

**Note:** Version bump only for package decap-cms-core

## [2.38.9](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.38.8...decap-cms-core@2.38.9) (2021-03-21)

### Bug Fixes

- i18n regex logic ([#5136](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/5136)) ([b0c0ea6](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/b0c0ea60c2a2c64f312ab56110438b4d822a11a9))

## [2.38.8](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.38.7...decap-cms-core@2.38.8) (2021-03-18)

### Bug Fixes

- proper type for media library action ([#5100](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/5100)) ([387fcbf](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/387fcbf05b2152811f7e797c26565161dd2f3f81))

## [2.38.7](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.38.6...decap-cms-core@2.38.7) (2021-03-11)

### Bug Fixes

- entry disappears from workflow screen on failing to merge pull request ([#5085](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/5085)) ([20e89cc](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/20e89cc5e2d90821c5fa7bb9d455597c0a3e9d80))
- field based media_folder ([#5095](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/5095)) ([c64f8f7](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/c64f8f720c071f342f52ed3ae23332bc39096893))

## [2.38.6](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.38.5...decap-cms-core@2.38.6) (2021-03-11)

**Note:** Version bump only for package decap-cms-core

## [2.38.5](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.38.4...decap-cms-core@2.38.5) (2021-02-25)

### Bug Fixes

- **core:** ensure GridCardLink fills entire card ([#5017](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/5017)) ([b7f91d7](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/b7f91d70787078322e4829be929055213529688b))

## [2.38.4](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.38.3...decap-cms-core@2.38.4) (2021-02-23)

### Bug Fixes

- **core:** typedef: globalStyles should not be required in CmsWidgetParam ([#4990](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/4990)) ([8563fd6](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/8563fd6914126bcbbe405fe9b396f9a129a8d2b0))

## [2.38.3](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.38.2...decap-cms-core@2.38.3) (2021-02-22)

### Bug Fixes

- **types:** fix user-facing config types in decap-cms-core ([#4985](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/4985)) ([85dd871](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/85dd8714d937c2ccafdb85de320758a4f245f9b3))

## [2.38.2](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.38.1...decap-cms-core@2.38.2) (2021-02-16)

### Bug Fixes

- **typings:** incorrect import in index.d.ts ([#4962](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/4962)) ([10cb14f](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/10cb14f8d55fedc905b242b59ecafda826c9b7d2))

## [2.38.1](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.38.0...decap-cms-core@2.38.1) (2021-02-15)

### Bug Fixes

- convert config before passing to resolveBackend ([#4948](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/4948)) ([9dd64a7](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/9dd64a78b9bc4249da8d88c26ade09a7852489eb))

# [2.38.0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.37.2...decap-cms-core@2.38.0) (2021-02-10)

### Features

- **locale:** Make editor interface buttons translatable ([#4938](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/4938)) ([c023653](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/c0236536ddec23216de9554f859339cd6eb7c553))

## [2.37.2](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.37.1...decap-cms-core@2.37.2) (2021-02-07)

**Note:** Version bump only for package decap-cms-core

## [2.37.1](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.37.0...decap-cms-core@2.37.1) (2021-02-07)

### Bug Fixes

- json FM ending with object parse error ([#4909](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/4909)) ([60454bb](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/60454bb4dea3122c8b63ed9d00ef8c8ce5016281))

# [2.37.0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.36.15...decap-cms-core@2.37.0) (2021-02-03)

### Features

- **media-library:** add copy to clipboard, allow avif ([#4914](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/4914)) ([4b73e11](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/4b73e11db0627f4046d5e23e2fa3b53b3f6788de))

## [2.36.15](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.36.14...decap-cms-core@2.36.15) (2021-02-01)

### Bug Fixes

- add missing displayURLs to state ([#4910](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/4910)) ([f035014](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/f0350141271dde34f3f54bf330198ec9992bd577))

## [2.36.14](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.36.13...decap-cms-core@2.36.14) (2021-02-01)

### Bug Fixes

- **deps:** update dependency copy-text-to-clipboard to v3 ([#4902](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/4902)) ([e7000b4](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/e7000b4b20243682ea98d2aa1cadb6524e87d63e))

## [2.36.13](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.36.12...decap-cms-core@2.36.13) (2021-01-19)

### Bug Fixes

- **list-entries-integration:** don't show commit date & author default sort ([#4849](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/4849)) ([529186a](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/529186a7cf94abcd663ad78b7788bd2dbad6ff79))

## [2.36.12](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.36.11...decap-cms-core@2.36.12) (2021-01-19)

### Bug Fixes

- **integration-asset-store:** fix react-waypoint import ([#4848](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/4848)) ([6611cb5](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/6611cb5253dbb12c944d178a761fcbe51011fc97))
- remove redundant ajv option ([#4840](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/4840)) ([10fb767](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/10fb7677c1618754499af6c8e4a081c73b08197d))

## [2.36.11](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.36.10...decap-cms-core@2.36.11) (2021-01-14)

**Note:** Version bump only for package decap-cms-core

## [2.36.10](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.36.9...decap-cms-core@2.36.10) (2021-01-12)

**Note:** Version bump only for package decap-cms-core

## [2.36.9](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.36.8...decap-cms-core@2.36.9) (2021-01-05)

### Bug Fixes

- **typing:** add `registerEventListener` to CMS interface ([#4804](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/4804)) ([5c265c1](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/5c265c1352e11f44faf52093d4bec0d6676bfc58))

## [2.36.8](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.36.7...decap-cms-core@2.36.8) (2021-01-04)

### Bug Fixes

- **deps:** update dependency ajv to v7 ([#4748](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/4748)) ([a3f95b0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/a3f95b0d241544c512a68c04e2202de84d47ab4b))

## [2.36.7](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.36.6...decap-cms-core@2.36.7) (2020-12-23)

**Note:** Version bump only for package decap-cms-core

## [2.36.6](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.36.5...decap-cms-core@2.36.6) (2020-12-20)

**Note:** Version bump only for package decap-cms-core

## [2.36.5](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.36.4...decap-cms-core@2.36.5) (2020-12-15)

### Bug Fixes

- **i18n:** enable filtering when i18n is enabled ([#4708](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/4708)) ([a843c16](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/a843c169a10a1f73e00755a917f127975708a685))
- **typings:** make 'status' state slice more typesafe ([#4709](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/4709)) ([df97aec](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/df97aec9aab0d19fe06c8b8545e4bc660e25119a))

## [2.36.4](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.36.3...decap-cms-core@2.36.4) (2020-12-13)

**Note:** Version bump only for package decap-cms-core

## [2.36.3](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.36.2...decap-cms-core@2.36.3) (2020-11-30)

### Bug Fixes

- **typings:** add types for boolean and color widgets ([#4663](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/4663)) ([8772664](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/8772664952dc6cc4b3e340f65bfb61215e1ebaef))

## [2.36.2](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.36.1...decap-cms-core@2.36.2) (2020-11-30)

### Bug Fixes

- **typings:** discriminated types for widgets ([#4640](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/4640)) ([63ea63d](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/63ea63defe6e3b593e3ef299f2181a0d01a25e63))
- added a TS type definition for local_backend schema field ([#4662](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/4662)) ([f28038d](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/f28038d63692045639669530d40d1382762730f0))
- **typings:** add i18n & squash_merges to typings ([#4639](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/4639)) ([bbf6475](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/bbf64751fb7d65b571048aebef8fc47897a764ef))

## [2.36.1](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.36.0...decap-cms-core@2.36.1) (2020-11-26)

### Bug Fixes

- **editor:** add referrer param for the workflow page ([#4600](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/4600)) ([562a8e0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/562a8e06b46244544bd3ecab9e5ee2237adb2108))
- **events:** allow multiple event handlers to execute ([#4612](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/4612)) ([70cd0ee](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/70cd0eef8c98dfb286bc49e82ced9f6395135e7d))

# [2.36.0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.35.0...decap-cms-core@2.36.0) (2020-11-26)

### Features

- add azure devops backend ([#4427](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/4427)) ([4e6dc88](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/4e6dc88efb1dae4cf6137730c3b4fb6d0f75a8cc))

# [2.35.0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.34.0...decap-cms-core@2.35.0) (2020-11-26)

### Bug Fixes

- **deps:** update dependency immer to v8 ([#4626](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/4626)) ([5b4574e](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/5b4574efb1b1fa09a7e328d602b1e8becd02f5c3))

### Features

- i18n support for file collections - closes [#4483](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/4483) ([#4634](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/4634)) ([5306171](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/53061710a9e3b338781e34f11491eeb65d23b8d5))

# [2.34.0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.33.2...decap-cms-core@2.34.0) (2020-11-08)

### Features

- Add `group by` to collection view (Issue 3614) ([#4486](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/4486)) ([e52e290](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/e52e29034ec508e1b371e4a2a733418f0c813e60))

## [2.33.2](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.33.1...decap-cms-core@2.33.2) (2020-11-02)

### Bug Fixes

- **i18n:** data is not duplicated for default value setting ([#4463](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/4463)) ([1777665](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/177766594366ba202b953368e49de0b29a5ea9be))

## [2.33.1](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.33.0...decap-cms-core@2.33.1) (2020-10-25)

**Note:** Version bump only for package decap-cms-core

# [2.33.0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.32.0...decap-cms-core@2.33.0) (2020-10-20)

### Features

- allow per-file preview_path in file collection ([#4413](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/4413)) ([9e0b8ac](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/9e0b8ac4b88908d953a9714732b906c8c349fa7e))

# [2.32.0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.31.0...decap-cms-core@2.32.0) (2020-10-12)

### Bug Fixes

- allow setting per-file editor preview ([#4414](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/4414)) ([ecb4fd6](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/ecb4fd6165677e61b1c60c6ef5204f575bbfcca8))
- **deps:** update dependency jwt-decode to v3 ([#4408](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/4408)) ([03492e4](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/03492e4e684ffce3a541ef15edb591d1fd5b5854))

### Features

- **editor-preview:** allow to disable editor preview for all collections ([#4423](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/4423)) ([1639971](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/16399719a01c3959a5e4d6a5c3e6017eaf822300))

# [2.31.0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.30.7...decap-cms-core@2.31.0) (2020-09-28)

### Features

- **core:** Add {{dirname}} to summary and preview_path ([#4279](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/4279)) ([576e4f0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/576e4f0f1a158d6b587587c52fb288d8f6eea89f))

## [2.30.7](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.30.6...decap-cms-core@2.30.7) (2020-09-20)

**Note:** Version bump only for package decap-cms-core

## [2.30.6](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.30.5...decap-cms-core@2.30.6) (2020-09-15)

### Bug Fixes

- **deps:** update dependency react-topbar-progress-indicator to v4 ([#4313](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/4313)) ([9898f5e](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/9898f5e3286d3faa768759042ce5fe5918d84ec9))

## 2.30.5 (2020-09-08)

### Reverts

- Revert "chore(release): publish" ([828bb16](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/828bb16415b8c22a34caa19c50c38b24ffe9ceae))

## 2.30.4 (2020-08-20)

### Reverts

- Revert "chore(release): publish" ([8262487](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/82624879ccbcb16610090041db28f00714d924c8))

## 2.30.3 (2020-07-27)

### Reverts

- Revert "chore(release): publish" ([118d50a](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/118d50a7a70295f25073e564b5161aa2b9883056))

## [2.30.2](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.30.1...decap-cms-core@2.30.2) (2020-07-16)

### Bug Fixes

- **entries-pagination:** keep loading pages until entries are available ([#4021](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/4021)) ([9119011](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/9119011c8fd304742db7490027de7faf9cec5ee0))
- **prop-types:** check for react components via PropTypes.elementType ([#4025](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/4025)) ([d3831b1](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/d3831b1ed44fcff51a63f6645a5aa68332467dab))

## [2.30.1](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.30.0...decap-cms-core@2.30.1) (2020-07-14)

### Bug Fixes

- **deps:** update dependency react-scroll-sync to ^0.8.0 ([#4011](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/4011)) ([e046a41](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/e046a414f8e2c4596f440a1742b671d84b283bd5))
- **editor:** pass back link to editor toolbar ([#4000](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/4000)) ([c3a680f](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/c3a680ff52ec8ff4fff31ca5d6074bfe07b5859c))
- relation widget performance ([#3975](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3975)) ([c7e0fe8](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/c7e0fe8492d09a3d151c608f50da844f421362ed))

# [2.30.0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.29.0...decap-cms-core@2.30.0) (2020-07-01)

### Bug Fixes

- **config-schema:** allow field pattern to be a regex ([#3971](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3971)) ([652045c](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/652045c9de72d9fe0230c88b3916de8c02856bfa))
- **editor:** proper length check for history when going back in editor ([#3960](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3960)) ([7ee9f2f](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/7ee9f2f1888fe93bd197c205fff63b90ad54b6aa))
- only ISO date strings are parsed to Date objects ([#3923](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3923)) ([c43858d](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/c43858d8735d11595161f24c67891333e851e0dc))
- search file collections using top level file fields ([#3948](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3948)) ([5d710db](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/5d710dbd69c6490eef9278aa929a1d6ac677ae6c))
- **backup:** synchronize calls to localForage ([#3932](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3932)) ([86562ad](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/86562ad47a81629b84ee5c805ae6ec6a8c92a122))
- **editor-media-lib:** handle duplicate media folders ([#3921](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3921)) ([822819f](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/822819f42a30db3b3be611852554f96a000b4795))

### Features

- validate plain fields on blur ([#3922](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3922)) ([8d2d5d5](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/8d2d5d5f2c31360cb2b58870475abb553a290bdb))

# [2.29.0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.28.0...decap-cms-core@2.29.0) (2020-06-18)

### Bug Fixes

- **schema:** enforce files and collections names uniqueness ([#3913](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3913)) ([0dc62ea](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/0dc62eabec1857d4d88ba056c16b3808eeabfad9))
- don't rely on browser builtin css for CardsGrid margins ([#3892](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3892)) ([1045ca7](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/1045ca753fa1a191e0bab6a177cf6daf51ec1e51))
- **deps:** update dependency react-is to v16.13.1 ([#3870](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3870)) ([98c5434](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/98c5434a6d70d9beb8ff035dfcb20bc630dc128e))
- **deps:** update dependency react-polyglot to ^0.7.0 ([#3872](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3872)) ([89f4181](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/89f418135a2d8f9862e7939c53c4bd1179f8d51e))
- handle token expiry ([#3847](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3847)) ([285c940](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/285c940562548d7bc88de244123ba87ff66fba65))
- **types:** add missing List import to index.d.ts ([#3843](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3843)) ([43ef28b](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/43ef28b5dce32542e9c2d44cc9b2fc031232a13b))

### Features

- add backend status down indicator ([#3889](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3889)) ([a50edc7](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/a50edc70553ad6afa1acee6a51996ad226443f8c))
- add widgets schema validation ([#3841](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3841)) ([2b46608](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/2b46608f86d22c8ad34f75e396be7c34462d9e99))

# [2.28.0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.27.0...decap-cms-core@2.28.0) (2020-06-01)

### Bug Fixes

- add missing type definitions ([#3832](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3832)) ([8754639](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/87546393dec814f198dec913fb072a49038e15c6))
- **config:** validate unique fields names under the same level ([#3804](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3804)) ([8047d06](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/8047d06afd84fb3645f577708c0a42aa2c2c0de0))
- **media-library:** prevent buttons from overlapping [#3639](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3639) ([#3784](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3784)) ([6056424](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/6056424a2d34a80b71ad955a39a6288d0e224407))
- Error UI improvements for nested lists/objects ([#3726](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3726)) ([3978578](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/397857855b2c8514c2f7ce83756af6b6698abc3d))

### Features

- add allowed_hosts support in local_backend ([#3805](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3805)) ([624b7ff](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/624b7ff14b9b84a7b7b3ee8c9f2bf601e38b2bc2))
- add filter to collection view ([#3741](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3741)) ([c28cc0c](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/c28cc0c9e7c7bc4bed07c02dfb869b2dedab9aab))
- add pre save/ post save hooks ([#3812](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3812)) ([812716e](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/812716e18b09a716547f128b783c8e6f3d54cc5b))
- allow author login/name to work in commit message templates [#3793](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3793) ([#3794](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3794)) ([2ecafd3](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/2ecafd3354e1d626fffb4c210143c54e2d584d86))

# [2.27.0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.26.0...decap-cms-core@2.27.0) (2020-05-19)

### Bug Fixes

- allow setting an empty array as default for complex lists ([#3746](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3746)) ([6042383](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/6042383b9db696902f34636f12f44cbfea30562e))
- delete new entry backup ([#3645](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3645)) ([334304e](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/334304ed5262bfa10fec56fda1381bd27f096a49))
- **deps:** update dependency @iarna/toml to v2.2.5 ([#3736](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3736)) ([6bead5c](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/6bead5c6b20c7413b2fd66336b309283555e56f1))

### Features

- improve search to target single collections ([#3760](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3760)) ([588622a](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/588622adb23df53f9a26914446b0982eddf8f15c))

# [2.26.0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.25.0...decap-cms-core@2.26.0) (2020-05-04)

### Bug Fixes

- sidebar icon shrinking when label wraps ([#3653](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3653)) ([a9d0699](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/a9d0699a82a25d79dd99af4f1ed9643ce7bba220))
- support common backend configuration options from docs in ts types ([#3674](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3674)) ([2580251](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/25802512087854e23333837d48a284832d9d50b2))
- **sort:** don't clear sort data on entries request ([#3648](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3648)) ([cf57284](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/cf57284f40141712e3265992bdf6966a5c81f838))

### Features

- **widget-relation:** string templates support ([#3659](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3659)) ([213ae86](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/213ae86b54d02f5fc79fe11113507587ed062ff2))
- add entry, collection and config prop to control widget ([#3672](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3672)) ([3e5ff71](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/3e5ff7184604fd1f18a01c7223d0dc5d199f0eac))
- add hide property to collections ([#3618](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3618)) ([#3643](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3643)) ([88b6c63](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/88b6c633afb4ba50fe46c0fef753bd209f832e67))

# [2.25.0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.24.4...decap-cms-core@2.25.0) (2020-04-20)

### Bug Fixes

- **types:** instead of the inferred {}, allow any kind of props ([#3638](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3638)) ([3f72f43](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/3f72f438a1e2ad1111780208af69bf172becd277))

### Features

- add-download-button closes [#3429](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3429) ([#3609](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3609)) ([cf25260](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/cf252605ad8fee6f3d307302dc50759813ee765c))

## [2.24.4](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.24.3...decap-cms-core@2.24.4) (2020-04-16)

### Bug Fixes

- redirect to default path after login success if url has prev error ([#3599](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3599)) ([bb0a7e9](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/bb0a7e96d82d950735eafce3017460caf0fd6d0c))

## [2.24.3](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.24.2...decap-cms-core@2.24.3) (2020-04-14)

### Bug Fixes

- **type-defs:** add string type to EditorComponentData id property ([#3602](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3602)) ([1a60e6d](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/1a60e6d7fde3c282df23487cd1f7479b0b848873))
- add missing generic type to registerPreviewTemplate ([#3597](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3597)) ([36ae69c](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/36ae69c96eded5f4af4a9bd63e319f64b62b0e63))
- unify the title used in entry cards and workflow cards ([#3573](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3573)) ([#3575](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3575)) ([625a998](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/625a9980f1c113cb8e5159e42bfddfe94a0d6188))

## [2.24.2](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.24.1...decap-cms-core@2.24.2) (2020-04-10)

### Bug Fixes

- enable merge option for yaml parser ([#3577](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3577)) ([b8eeab2](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/b8eeab2e35a51cb8128d2a0df23d8ecd489208cd))

## [2.24.1](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.24.0...decap-cms-core@2.24.1) (2020-04-09)

### Bug Fixes

- allow unlimited alias count ([#3570](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3570)) ([bfb2e2b](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/bfb2e2bc574d9b356aa14ffb3b6eb7eca285c73a))
- duplicate entry ([#3563](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3563)) ([1d88b15](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/1d88b15de54d62d1d8d40a0391e9fc640af2ca97))
- pass prettyErrors to yaml when parsing config ([#3571](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3571)) ([0d59642](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/0d59642e64e9341b3ac73ede4cfb0e4ba2980faa))
- use v1.1 schema only when parsing ([#3569](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3569)) ([0761ffa](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/0761ffa3f29c29a7b0c7cf56fdb38342bf25ff0e))

# [2.24.0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.23.4...decap-cms-core@2.24.0) (2020-04-07)

### Features

- **yaml:** support comments ([#3529](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3529)) ([4afbbdd](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/4afbbdd8a99241d239f28c5be544bb0ca77e345b))

## [2.23.4](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.23.3...decap-cms-core@2.23.4) (2020-04-06)

### Bug Fixes

- missing widgets ([#3541](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3541)) ([6933bf6](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/6933bf6ee1acbbefb2cc7840a8aef6accc2d455b))

## [2.23.3](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.23.2...decap-cms-core@2.23.3) (2020-04-01)

### Bug Fixes

- sanitize dots in path collection config ([#3518](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3518)) ([601175c](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/601175c6a146139718b3aba430deafe899896cae))
- set default public_folder on files and fields ([#3519](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3519)) ([1a577b8](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/1a577b8e2740a5e12a4c7cb543ed4e78312fc4b3))
- stop collection view controls from overflowing ([#3521](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3521)) ([c2425b4](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/c2425b44e86b5addaa4876ecee0e33dfa387c6f5))

## [2.23.2](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.23.1...decap-cms-core@2.23.2) (2020-04-01)

### Bug Fixes

- don't override empty public folder ([#3513](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3513)) ([a1bf86e](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/a1bf86e8566dfad123926339b16d9a16a4bfd77a))
- use resolveBackend instead of currentBackend ([#3514](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3514)) ([ea41b98](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/ea41b98324c61891d639df93cbf26148d6a93db6))

## [2.23.1](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.23.0...decap-cms-core@2.23.1) (2020-04-01)

### Bug Fixes

- media files when duplicating entry ([#3507](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3507)) ([9705295](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/970529570b11bbcf3fb65e91f2be09b699b20be7))

# [2.23.0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.22.2...decap-cms-core@2.23.0) (2020-03-30)

### Bug Fixes

- allow widgets to control value to be validated ([#3448](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3448)) ([ae1917c](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/ae1917c8181892a439d0828d98992788fb48d65c))
- don't use getAsset for draft entries ([#3403](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3403)) ([45a1654](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/45a1654404ef7bd24dd2f04a4b3f896d1eef0b7d))
- update error boundary about GitHub issue data ([#3471](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3471)) ([42d60a6](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/42d60a644c58e01da72eb16c1cc20d93e0d70e13))

### Features

- add publish configuration option to collections ([#3467](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3467)) ([df33bc6](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/df33bc64a996eedcb10835064a7cab8e7862e94d))

## [2.22.2](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.22.1...decap-cms-core@2.22.2) (2020-03-20)

### Bug Fixes

- **core:** pass loadEntry to widgets as utility function and not redux action ([#3439](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3439)) ([6d87655](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/6d8765521ca2f1b679b388b88b5101206c8f64f9))

## [2.22.1](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.22.0...decap-cms-core@2.22.1) (2020-03-19)

### Bug Fixes

- **core:** custom widget validate bug in EditorControlPane ([#3435](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3435)) ([e81a35c](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/e81a35ccb8381c3132872f2d461134e1f4481080))
- call createDraftFromEntry after entry is loaded instead in Editor ([#3418](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3418)) ([2409323](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/2409323dba1abe8a670d18453369fd75c6e240fb))

# [2.22.0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.21.0...decap-cms-core@2.22.0) (2020-03-12)

### Bug Fixes

- **type-defs:** signature for CMS.registerWidget ([#3386](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3386)) ([9c0f618](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/9c0f61814859f06759798601b05d80745e4197be))
- cache assets using resolved path on error ([#3378](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3378)) ([f3fd43b](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/f3fd43b81928abaea99b50ee4223de3c0498cb71))
- ja locale labels ([#3367](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3367)) ([50837b0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/50837b0068ac8972ce16cbf5f238aa5a2c5bd6e9))
- show better error for missing widgets ([#3377](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3377)) ([ff3b62d](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/ff3b62d12fc853fb3b712b7b33bf7064a6579a04))

### Features

- add media lib virtualization ([#3381](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3381)) ([92e7601](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/92e76011e7a9e8b5370088b0a2c065df66b5f7fb))
- support filename and extension vars in summary ([#3375](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3375)) ([12444ca](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/12444ca761d5cd40d766847f117e55b0e0ca6e9e))

# [2.21.0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.20.1...decap-cms-core@2.21.0) (2020-03-03)

### Bug Fixes

- consider variable types when traversing collection fields ([#3347](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3347)) ([961cde4](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/961cde4ea523027a1367bbdb84adbc2843a79b57))
- ensure draft changes ([#3306](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3306)) ([cf81f58](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/cf81f587cf517b2906e261e89090de984aad3ce3))

### Features

- populate new entry from URL params ([#3343](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3343)) ([e0b1246](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/e0b124681093c6f1dff9b9ec0ffab835716e66b5))

## [2.20.1](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.20.0...decap-cms-core@2.20.1) (2020-02-27)

### Bug Fixes

- preserve unknown fields value ([#3314](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3314)) ([908c42f](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/908c42fb588ce87f4e197df65db2d238f34837f4))
- **core:** improve editor buttons for smaller screens ([#3327](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3327)) ([53365b7](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/53365b73701c872948a1e65da00a655e0718e8cb))

# [2.20.0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.19.1...decap-cms-core@2.20.0) (2020-02-25)

### Features

- sanitize media filenames according to global slug setting ([#3315](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3315)) ([8874769](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/8874769b317e6e364c881039c0c9308826f49cff))

## [2.19.1](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.19.0...decap-cms-core@2.19.1) (2020-02-25)

### Bug Fixes

- **backend-github:** improve workflow migration edge cases/messaging ([#3319](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3319)) ([684b79e](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/684b79e43bebb63ce1e844eae5c8c0e76087687b))

# [2.19.0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.18.4...decap-cms-core@2.19.0) (2020-02-22)

### Features

- Add 'hero' as inferable image field ([#3294](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3294)) ([971926c](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/971926c36941694acdc37649494f1f62f3f5f40e))

## [2.18.4](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.18.3...decap-cms-core@2.18.4) (2020-02-14)

### Bug Fixes

- **core:** report config error when external media lib is missing ([#3255](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3255)) ([1d63038](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/1d63038e78a6db1e7a061b5ba447f951d892595a))
- dispatch QUERY_FAILURE on query failure ([#3243](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3243)) ([2447f9c](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/2447f9c311db3c5db35ce6501c0380d304709d50))

## [2.18.3](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.18.2...decap-cms-core@2.18.3) (2020-02-13)

### Bug Fixes

- change getAsset to not return a promise ([#3232](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3232)) ([ab685e8](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/ab685e85943d1ac48142f157683bc2126fd6af16))

## [2.18.2](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.18.1...decap-cms-core@2.18.2) (2020-02-12)

### Bug Fixes

- handle missing inferred title field ([#3239](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3239)) ([ca8cf71](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/ca8cf71ab0d479547c649fb1fce8e72db6207c27))

## [2.18.1](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.18.0...decap-cms-core@2.18.1) (2020-02-11)

### Bug Fixes

- **core:** use correct name for edit route param ([#3236](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3236)) ([cfd2fed](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/cfd2fed494dc707e03ade086009ebfdd27578477))

# [2.18.0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.17.0...decap-cms-core@2.18.0) (2020-02-10)

### Features

- **proxy-server:** add local fs middleware and make it the default ([#3217](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3217)) ([31dbd72](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/31dbd72273b723bb6bbb551641a6e4bcc1f0314b))
- field based media/public folders ([#3208](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3208)) ([97bc0c8](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/97bc0c8dc489e736f89d748ba832d78400fe4332))

### Reverts

- Revert "chore(release): publish" ([a015d1d](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/a015d1d92a4b1c0130c44fcef1c9ecdb157a0f07))

# [2.17.0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.16.0...decap-cms-core@2.17.0) (2020-02-06)

### Bug Fixes

- **core:** strip closing separators in yaml files ([#3198](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3198)) ([60ecc72](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/60ecc72dfab660eea795fb1307df8596d65cd78b))
- **locale:** remove hard coded strings ([#3193](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3193)) ([fc91bf8](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/fc91bf8781e65ce1dc946363dbb10419a145c66b))
- load missing assets when retrieving backup ([#3192](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3192)) ([7d792f3](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/7d792f3005b1092c393c39ced90e2408fb43236b))
- media library on reload ([#3174](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3174)) ([4f55442](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/4f5544287fbd13be03794ec15bcfe992588290ed))

### Features

- **core:** auto detect proxy server on load ([#3195](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3195)) ([614f1ae](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/614f1aea63de672a89dc55d485ad0302bc1f1bf2))
- add preUnpublish, postUnpublish events ([#3196](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3196)) ([18e284e](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/18e284ece83fb6ae07a953dbdefe347bc48d4acc))

# [2.16.0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.15.5...decap-cms-core@2.16.0) (2020-02-01)

### Features

- add prePublish,postPublish events ([#3172](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3172)) ([0d7e36b](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/0d7e36ba7952b1353b5a5bc4417994d45596a9a1))

## [2.15.5](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.15.4...decap-cms-core@2.15.5) (2020-01-30)

### Bug Fixes

- media file path ([#3166](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3166)) ([d1179e3](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/d1179e3999cba5a022981042262c8e44e26c53d1))

## [2.15.4](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.15.3...decap-cms-core@2.15.4) (2020-01-29)

### Bug Fixes

- allow absolute paths for collection media folder ([#3160](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3160)) ([a215cfb](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/a215cfbe3aa875fb932878039a5efbde6d97b538))
- don't show duplicate entry when create is disabled ([#3162](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3162)) ([06c045e](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/06c045e4e610d0578619ad0c7f787e41de769980))

## [2.15.3](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.15.2...decap-cms-core@2.15.3) (2020-01-22)

**Note:** Version bump only for package decap-cms-core

## [2.15.2](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.15.1...decap-cms-core@2.15.2) (2020-01-15)

### Reverts

- don't force multiline flag for editor component patterns ([#3089](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3089)) ([c4cbae7](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/c4cbae77255d1f422fd62258a01007956d512392))

## [2.15.1](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.15.0...decap-cms-core@2.15.1) (2020-01-14)

**Note:** Version bump only for package decap-cms-core

# [2.15.0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.14.1...decap-cms-core@2.15.0) (2020-01-14)

### Bug Fixes

- **core:** force multiline flag for editor component patterns ([#3082](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3082)) ([476f450](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/476f45096efa1723936a73f2e2e04d5c7ccd293f))

### Features

- support per collection public_folder ([#3069](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3069)) ([0a50efd](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/0a50efda8e5a9e5cc99291890e3eab2307266c56))

## [2.14.1](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.14.0...decap-cms-core@2.14.1) (2020-01-09)

### Bug Fixes

- don't wait for external media library to load ([#3050](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3050)) ([5bd7240](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/5bd724026c8ebc08c56514f2c983d49c25c914ee))

# [2.14.0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.14.0-beta.1...decap-cms-core@2.14.0) (2020-01-07)

### Bug Fixes

- always ensure collection exists before routing ([#2992](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2992)) ([982fd7b](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/982fd7b0f88f851d4e9bb33c8430313c2e816f43))
- cleanup nested widget validation ([#2991](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2991)) ([e4ba4d9](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/e4ba4d9d749c864e594c10e0bb31b0b8c4e6e60b))
- duplicate and new entry action ([#3003](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3003)) ([9e7aa0c](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/9e7aa0c500f2bd394ca711846ec88c2b4fbf7ec5))
- rebase open authoring branches ([#2975](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2975)) ([8c175f6](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/8c175f6132fa18a13763cc563f7d3201c1e3580e))

### Features

- **backend-git-gateway:** handle identity disabled error message ([#3002](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/3002)) ([b5ffccd](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/b5ffccdac506db416c09aaebb38611783487c52a))

# [2.14.0-beta.1](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.14.0-beta.0...decap-cms-core@2.14.0-beta.1) (2019-12-19)

### Bug Fixes

- select widget dropdown options ([#2981](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2981)) ([9173d8c](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/9173d8c97e27a3742a25c36cc7cb11202c861385))

# [2.14.0-beta.0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.13.0...decap-cms-core@2.14.0-beta.0) (2019-12-18)

### Features

- bundle assets with content ([#2958](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2958)) ([2b41d8a](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/2b41d8a838a9c8a6b21cde2ddd16b9288334e298))

# [2.13.0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.13.0-beta.10...decap-cms-core@2.13.0) (2019-12-18)

### Bug Fixes

- don't show progress when loading preview status ([#2974](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2974)) ([af61245](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/af6124536013e95b417501ef17f1144baffada72))

# [2.13.0-beta.10](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.13.0-beta.9...decap-cms-core@2.13.0-beta.10) (2019-12-16)

### Features

- Code Widget + Markdown Widget Internal Overhaul ([#2828](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2828)) ([18c579d](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/18c579d0e9f0ff71ed8c52f5c66f2309259af054))

# [2.13.0-beta.9](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.13.0-beta.8...decap-cms-core@2.13.0-beta.9) (2019-12-11)

### Features

- duplicate entry ([#2956](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2956)) ([d180bff](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/d180bffb44432a82f2b4e5a08df5693b30268fee))

# [2.13.0-beta.8](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.13.0-beta.7...decap-cms-core@2.13.0-beta.8) (2019-12-02)

### Bug Fixes

- .d.ts definitions for core and app ([#2929](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2929)) ([7391061](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/7391061b3b8b1971b994f497a6df29b7d5c3da74))
- keep editor slug path ([#2934](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2934)) ([3c4865f](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/3c4865f2a76e6b0f156ab801081251eb620495b2))
- load unpublished entries ([#2927](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2927)) ([caaa8b6](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/caaa8b6db408623fd6001b9a8bad5d4711afbc76))
- unpublish published entry ([#2931](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2931)) ([45a6ee9](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/45a6ee92cc9322c57a3cd996b33c07d26c2d645e))
- **core:** use UTC date methods for slug formatting ([#2944](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2944)) ([d0b32a7](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/d0b32a7a0af62c08433f7d3ce0828214714ce28e))

### Features

- content in sub folders ([#2897](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2897)) ([afcfe5b](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/afcfe5b6d5f32669e9061ec596bd35ad545d61a3))

# [2.13.0-beta.7](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.13.0-beta.6...decap-cms-core@2.13.0-beta.7) (2019-11-26)

### Bug Fixes

- emotion use ref prop ([#2905](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2905)) ([9ddfa48](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/9ddfa48512e54c77fc8e9a0f2eba4f0abf7c9029))
- **backend-github:** prepend collection name ([#2878](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2878)) ([465f463](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/465f4639597f258d5aa2c1b65e9d2c16023ee7ae))
- **deps:** update dependency react-is to v16.12.0 ([#2912](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2912)) ([695b0e0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/695b0e03805e7e1610787ec5f093499681bd3568))

### Features

- workflow unpublished entry ([#2914](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2914)) ([41bb9aa](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/41bb9aac0dd6fd9f8ff157bb0b29c85aa87fe04d))

# [2.13.0-beta.6](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.13.0-beta.5...decap-cms-core@2.13.0-beta.6) (2019-11-18)

### Bug Fixes

- **media-libs:** accept string or string array for insertMedia action ([#2857](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2857)) ([f5c8ff3](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/f5c8ff31f121e550f81b2472f2e3f0c8d76aab1b))
- **workflow:** label file collection entries in Workflow ([#2566](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2566)) ([542a7ac](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/542a7acfe60719f30bbb1ec8da37f6a498194400))

### Features

- add translation support ([#2870](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2870)) ([096b067](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/096b067d4542c723630ded631fc9a4ba950732f3)), closes [#2877](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2877)
- commit media with post ([#2851](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2851)) ([6515dee](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/6515dee8715d8571ea19484a7dfab7cfd0cc40be))

# [2.13.0-beta.5](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.13.0-beta.4...decap-cms-core@2.13.0-beta.5) (2019-11-07)

### Bug Fixes

- **backend-test-repo:** show notice when test repo is in use ([#2678](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2678)) ([c1c9587](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/c1c95874f41bd2b435c39d3dea263c77eaa601eb))
- **deps:** update dependency react-polyglot to ^0.6.0 ([#2752](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2752)) ([ab5860f](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/ab5860f58ea15b69e860164986d7e24867d01954))
- change default open authoring scope, make it configurable ([#2821](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2821)) ([002cdd7](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/002cdd77a856bde3672e75dde6d3a2b246e1035f))
- hide collection item overflow on hover ([#2706](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2706)) ([c54f896](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/c54f896e3965e7d737cfca24fda283ab38d07982))

### Features

- enable specifying custom open authoring commit message ([#2810](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2810)) ([2841ff9](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/2841ff9ffe58afcf4dba45514a84a262ad370f1d))

# [2.13.0-beta.4](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.13.0-beta.3...decap-cms-core@2.13.0-beta.4) (2019-09-26)

### Bug Fixes

- **core:** list widget pattern validation ([#2599](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2599)) ([6765bbd](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/6765bbd))
- **media-library:** automatically select uploaded image ([#2569](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2569)) ([9f00310](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/9f00310))
- prevent deletion of file collection entries by default ([#2627](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2627)) ([8bdfea4](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/8bdfea4))

# [2.13.0-beta.3](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.13.0-beta.2...decap-cms-core@2.13.0-beta.3) (2019-09-04)

### Bug Fixes

- **core:** don't pass boolean value to string prop, use null instead ([#2609](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2609)) ([ce95a77](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/ce95a77))
- **core:** don't pass ref to react-polyglot 'translate' function component ([#2607](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2607)) ([5b64e25](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/5b64e25))
- **github-graphql:** use getMediaDisplayURL to load media with auth header ([#2652](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2652)) ([e674e43](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/e674e43))
- **media-library:** no render of non-viewable files ([#2546](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2546)) ([4c5fe6a](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/4c5fe6a))

### Features

- **routing:** support direct linking to entries ([#2556](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2556)) ([083a336](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/083a336))

# [2.13.0-beta.2](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.13.0-beta.1...decap-cms-core@2.13.0-beta.2) (2019-08-24)

**Note:** Version bump only for package decap-cms-core

# [2.13.0-beta.1](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.13.0-beta.0...decap-cms-core@2.13.0-beta.1) (2019-08-24)

**Note:** Version bump only for package decap-cms-core

# [2.13.0-beta.0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.12.2...decap-cms-core@2.13.0-beta.0) (2019-07-24)

### Features

- **backend-github:** Open Authoring ([#2430](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2430)) ([edf0a3a](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/edf0a3a))

## [2.12.2](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.12.1...decap-cms-core@2.12.2) (2019-07-24)

### Bug Fixes

- **core:** fix broken search ([#2488](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2488)) ([326ed4d](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/326ed4d))

## [2.12.1](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.12.0...decap-cms-core@2.12.1) (2019-06-28)

### Bug Fixes

- **core:** load more entries until viewport is filled ([#2415](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2415)) ([a02496b](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/a02496b))

# [2.12.0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.11.1...decap-cms-core@2.12.0) (2019-06-26)

### Bug Fixes

- **core:** backend file system create entry ([#2401](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2401)) ([556c102](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/556c102))
- **widget-list:** validate string values in list widget ([#2385](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2385)) ([814aa50](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/814aa50))

### Features

- **widget-relation:** support nested field references in relation widget ([#2391](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2391)) ([d6964b5](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/d6964b5))

## [2.11.1](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.11.1-beta.2...decap-cms-core@2.11.1) (2019-06-14)

**Note:** Version bump only for package decap-cms-core

## [2.11.1-beta.2](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.11.1-beta.1...decap-cms-core@2.11.1-beta.2) (2019-06-14)

### Bug Fixes

- **core:** list widget default values ([#2374](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2374)) ([1806a2f](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/1806a2f))

## [2.11.1-beta.1](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.11.1-beta.0...decap-cms-core@2.11.1-beta.1) (2019-05-15)

**Note:** Version bump only for package decap-cms-core

## [2.11.1-beta.0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.11.0...decap-cms-core@2.11.1-beta.0) (2019-04-10)

### Bug Fixes

- **core:** ensure against slug overwrite ([#2139](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2139)) ([0ce995d](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/0ce995d))

# [2.11.0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.11.0-beta.2...decap-cms-core@2.11.0) (2019-04-10)

**Note:** Version bump only for package decap-cms-core

# [2.11.0-beta.2](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.11.0-beta.1...decap-cms-core@2.11.0-beta.2) (2019-04-05)

### Bug Fixes

- **core:** correctly delete backups for new entries ([#2265](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2265)) ([a6c51fe](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/a6c51fe))

# [2.11.0-beta.1](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.11.0-beta.0...decap-cms-core@2.11.0-beta.1) (2019-04-02)

### Bug Fixes

- redirect when a collection doesn't exist ([#2208](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2208)) ([9e08b65](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/9e08b65))

# [2.11.0-beta.0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.10.1...decap-cms-core@2.11.0-beta.0) (2019-03-29)

### Features

- **core:** allow custom summary on entry cards ([#2140](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2140)) ([573ad88](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/573ad88))

## [2.10.1](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.10.1-beta.2...decap-cms-core@2.10.1) (2019-03-29)

**Note:** Version bump only for package decap-cms-core

## [2.10.1-beta.2](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.10.1-beta.1...decap-cms-core@2.10.1-beta.2) (2019-03-28)

### Bug Fixes

- broken preview ([#2245](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2245)) ([4db497b](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/4db497b))

## [2.10.1-beta.1](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.10.1-beta.0...decap-cms-core@2.10.1-beta.1) (2019-03-26)

### Bug Fixes

- export on decap-cms and maps on esm ([#2244](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2244)) ([6ffd13b](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/6ffd13b))

## [2.10.1-beta.0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.10.0...decap-cms-core@2.10.1-beta.0) (2019-03-25)

### Bug Fixes

- update peer dep versions ([#2234](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2234)) ([7987091](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/7987091))
- **deps:** update dependency react-is to v16.8.5 ([#2232](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2232)) ([6e2d18f](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/6e2d18f))

# [2.10.0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.9.1-beta.0...decap-cms-core@2.10.0) (2019-03-22)

### Features

- add ES module builds ([#2215](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2215)) ([d142b32](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/d142b32))

## [2.9.1-beta.0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.9.0...decap-cms-core@2.9.1-beta.0) (2019-03-22)

### Bug Fixes

- **editorial-workflow:** fix LM pointers changing to binary files ([#2228](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2228)) ([d39a361](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/d39a361))

# [2.9.0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.9.0-beta.0...decap-cms-core@2.9.0) (2019-03-22)

**Note:** Version bump only for package decap-cms-core

# [2.9.0-beta.0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.8.1-beta.0...decap-cms-core@2.9.0-beta.0) (2019-03-21)

### Bug Fixes

- **deps:** update dependency react-polyglot to ^0.4.0 ([#2170](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2170)) ([d5248c8](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/d5248c8))
- fix umd builds ([#2214](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2214)) ([e04f6be](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/e04f6be))

### Features

- provide usable UMD builds for all packages ([#2141](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2141)) ([82cc794](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/82cc794))

## [2.8.1-beta.0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.8.1-alpha.0...decap-cms-core@2.8.1-beta.0) (2019-03-15)

### Bug Fixes

- **deps:** update dependency react-scroll-sync to ^0.7.0 ([#2171](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2171)) ([12cc5a9](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/12cc5a9))
- **deps:** update dependency react-sortable-hoc to v1 ([#2198](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2198)) ([b5180e9](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/b5180e9))

### Features

- upgrade to Emotion 10 ([#2166](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2166)) ([ccef446](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/ccef446))

## [2.8.1-alpha.0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.8.0...decap-cms-core@2.8.1-alpha.0) (2019-03-14)

**Note:** Version bump only for package decap-cms-core

# [2.8.0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.7.0...decap-cms-core@2.8.0) (2019-03-08)

### Bug Fixes

- **config:** strip leading slashes from collection location config ([#2131](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2131)) ([efa650c](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/efa650c))
- **core:** allow updates through error boundary ([#2136](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2136)) ([3d98b72](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/3d98b72))
- **core:** number type slug template ([#2119](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2119)) ([7577443](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/7577443))

### Features

- **core:** recover entry after unexpected quit ([#2129](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2129)) ([686504a](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/686504a))

# [2.7.0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.6.0...decap-cms-core@2.7.0) (2019-02-26)

### Bug Fixes

- **widget-relation:** fix initial relation widget preview ([#2090](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2090)) ([aff9c1a](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/aff9c1a))

### Features

- **decap-cms-widget-relation:** use react-select and add support for multiple entries ([#1936](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/1936)) ([518f6fb](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/518f6fb))

# [2.6.0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.5.1...decap-cms-core@2.6.0) (2019-02-12)

### Features

- **core:** allow field name to override slug placeholders ([#2087](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2087)) ([ff8dfac](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/ff8dfac))

## [2.5.1](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.5.0...decap-cms-core@2.5.1) (2019-02-09)

**Note:** Version bump only for package decap-cms-core

# [2.5.0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.4.1...decap-cms-core@2.5.0) (2019-02-08)

### Bug Fixes

- **decap-cms-core:** allow arrays for frontmatter_delimiter in config ([#1997](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/1997)) ([ebba686](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/ebba686))
- **decap-cms-core:** fix fields metadata for objects and lists ([#2011](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2011)) ([2d1d1c1](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/2d1d1c1))
- **decap-cms-core:** relation widget value swap ([#2018](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2018)) ([11305d3](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/11305d3))
- **decap-cms-core:** validate nested fields ([#1873](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/1873)) ([627e600](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/627e600))

### Features

- **config:** allow config.yml file load to be skipped ([#2053](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2053)) ([14f94a0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/14f94a0))
- **decap-cms-core:** expose loadEntry action to Widgets ([#2010](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2010)) ([5d8aef1](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/5d8aef1))
- **decap-cms-widget-map:** add map widget ([#2051](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2051)) ([18f34d2](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/18f34d2))
- **widget-number:** add range validation ([#2049](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2049)) ([dc44cac](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/dc44cac))
- **workflow:** add deploy preview links ([#2028](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/2028)) ([15d221d](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/15d221d))

### Performance Improvements

- **decap-cms-core:** add basic route code-splitting ([#1889](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/1889)) ([9aa5645](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/9aa5645))

## [2.4.1](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.4.0...decap-cms-core@2.4.1) (2019-01-10)

### Bug Fixes

- **decap-cms-core:** files collection blank label ([#1987](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/1987)) ([f2e4800](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/f2e4800))

# [2.4.0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.3.1...decap-cms-core@2.4.0) (2018-12-27)

### Bug Fixes

- **decap-cms-core:** avoid leading replacement char in slug ([#1965](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/1965)) ([79c0445](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/79c0445))
- **decap-cms-core:** avoid partially loaded collection list ([#1964](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/1964)) ([cedcbf8](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/cedcbf8))
- **decap-cms-core:** fix collection entries loaded check ([#1881](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/1881)) ([b374ffe](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/b374ffe))
- **decap-cms-core:** workflow hide delete publish entry button ([#1971](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/1971)) ([44fb2fb](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/44fb2fb))

### Features

- **editor:** display optional status in widget labels ([#1955](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/1955)) ([44b7cdf](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/44b7cdf))

## [2.3.1](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.3.0...decap-cms-core@2.3.1) (2018-12-11)

### Bug Fixes

- **decap-cms-core:** support translation in error message ([#1935](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/1935)) ([0f1ebd1](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/0f1ebd1))

# [2.3.0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.2.1...decap-cms-core@2.3.0) (2018-12-04)

### Bug Fixes

- **decap-cms-core:** duplicate key warning ([#1930](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/1930)) ([9662eb2](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/9662eb2))

### Features

- **decap-cms-widget-select:** add support for multiple selection ([#1901](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/1901)) ([88bf287](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/88bf287))
- add cloudinary support ([#1932](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/1932)) ([1fc2f50](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/1fc2f50))

## [2.2.1](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.2.0...decap-cms-core@2.2.1) (2018-11-29)

### Bug Fixes

- correct validation pattern error message ([#1879](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/1879)) ([2a63940](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/2a63940))
- fix entry saved message ([#1887](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/1887)) ([c4e474b](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/c4e474b))
- MediaLibraryHeader CloseButton style ([#1883](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/1883)) ([034c29a](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/034c29a))
- **a11y:** correct label "for" references to fields ([#1904](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/1904)) ([955f94f](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/955f94f))
- **backend:** use singular label in custom commit message ([#1917](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/1917)) ([2c5827b](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/2c5827b))
- **config:** remove identifier field validation ([#1882](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/1882)) ([fe6af19](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/fe6af19))
- **decap-cms-core:** fix identifier field validation ([#1907](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/1907)) ([d5f4c99](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/d5f4c99))
- **decap-cms-core:** fix prop-types warnings ([#1906](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/1906)) ([751ec09](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/751ec09))
- **decap-cms-core:** remove double focusable elements on profile menu button ([#1900](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/1900)) ([888ae6b](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/888ae6b))

# [2.2.0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.1.1...decap-cms-core@2.2.0) (2018-11-12)

### Bug Fixes

- **config:** allow setting publish_mode to 'simple' ([#1827](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/1827)) ([288359d](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/288359d))
- **i18n:** fix missing widget placeholder ([#1861](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/1861)) ([b1a7e00](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/b1a7e00))
- **widget-date:** fix default value for nested date widget ([#1859](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/1859)) ([d8f8887](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/d8f8887))
- **widgets:** fix list object field default values ([#1826](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/1826)) ([c765793](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/c765793))
- fix App configError method ([#1864](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/1864)) ([79205f7](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/79205f7))

### Features

- **config:** add support for setting custom identifier field ([#1543](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/1543)) ([12418dd](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/12418dd))
- allow custom logo on auth page ([#1818](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/1818)) ([c6ae1e8](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/c6ae1e8))

<a name="2.1.1"></a>

## [2.1.1](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.1.0...decap-cms-core@2.1.1) (2018-10-09)

### Bug Fixes

- **config:** stop throwing on config.yml 404, fix manual init ([#1801](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/1801)) ([d06c663](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/d06c663))

<a name="2.1.0"></a>

# [2.1.0](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.0.9...decap-cms-core@2.1.0) (2018-09-06)

### Features

- **media:** add external media library support, Uploadcare integration ([#1602](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/1602)) ([0596904](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/0596904))

<a name="2.0.9"></a>

## [2.0.9](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.0.8...decap-cms-core@2.0.9) (2018-08-27)

**Note:** Version bump only for package decap-cms-core

<a name="2.0.8"></a>

## [2.0.8](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.0.7...decap-cms-core@2.0.8) (2018-08-24)

### Bug Fixes

- make media button consistent with links ([#1621](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/1621)) ([412d1e6](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/412d1e6))
- **gitlab:** fetch media library images through API ([#1433](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/1433)) ([83d2adc](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/83d2adc))
- **list-widget:** fix single field usage in list widget ([#1395](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/1395)) ([06d3650](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/06d3650))

<a name="2.0.7"></a>

## [2.0.7](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.0.6...decap-cms-core@2.0.7) (2018-08-07)

### Bug Fixes

- **relation:** fix relation widget selection bug ([#1572](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/1572)) ([77fbc04](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/77fbc04))

<a name="2.0.6"></a>

## [2.0.6](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.0.5...decap-cms-core@2.0.6) (2018-08-01)

### Bug Fixes

- **workflow:** enable workflow per method ([#1569](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/1569)) ([90b8156](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/90b8156))

<a name="2.0.5"></a>

## [2.0.5](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.0.4...decap-cms-core@2.0.5) (2018-08-01)

### Bug Fixes

- **workflow:** fix status not set on new workflow entries ([#1558](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/1558)) ([0aa085f](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/0aa085f))
- only trim periods from file extensions ([#1554](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/issues/1554)) ([95c744e](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/commit/95c744e))

<a name="2.0.4"></a>

## [2.0.4](https://github.com/decaporg/decap-cms/tree/main/packages/decap-cms-core/compare/decap-cms-core@2.0.3...decap-cms-core@2.0.4) (2018-07-28)

**Note:** Version bump only for package decap-cms-core

<a name="2.0.3"></a>

## [2.0.3](https://github.com/decaporg/decap-cms/compare/decap-cms-core@2.0.2...decap-cms-core@2.0.3) (2018-07-27)

### Bug Fixes

- log accurate version by distribution ([#1531](https://github.com/decaporg/decap-cms/issues/1531)) ([95a76ad](https://github.com/decaporg/decap-cms/commit/95a76ad))

<a name="2.0.2"></a>

## 2.0.2 (2018-07-27)

### Bug Fixes

- bug fixes from linters ([#1524](https://github.com/decaporg/decap-cms/issues/1524)) ([6632e5d](https://github.com/decaporg/decap-cms/commit/6632e5d))
- fix version console log ([#1528](https://github.com/decaporg/decap-cms/issues/1528)) ([e82289b](https://github.com/decaporg/decap-cms/commit/e82289b))

<a name="2.0.1"></a>

## 2.0.1 (2018-07-26)

<a name="2.0.0"></a>

# 2.0.0 (2018-07-26)

**Note:** Version bump only for package decap-cms-core
