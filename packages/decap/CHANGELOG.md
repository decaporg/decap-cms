# Change Log

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

## [0.2.1](https://github.com/decaporg/decap-cms/compare/@decap/cli@0.2.0...@decap/cli@0.2.1) (2026-12-16)


### Bug Fixes

* **deps:** clear published-package security advisories before the next release ([#8131](https://github.com/decaporg/decap-cms/issues/8131)) ([7d0fb3a](https://github.com/decaporg/decap-cms/commit/7d0fb3a5bb804817f9bc8e5490e002e7b9a69558))





# [0.2.0](https://github.com/decaporg/decap-cms/compare/@decap/cli@0.1.3...@decap/cli@0.2.0) (2026-12-03)

### Bug Fixes

- never move other entries along with a moved entry ([#8101](https://github.com/decaporg/decap-cms/issues/8101)) ([966373c](https://github.com/decaporg/decap-cms/commit/966373ce25771033bbb35c3aaaf95f09eab1be7d)), closes [#8107](https://github.com/decaporg/decap-cms/issues/8107)

## [0.1.3](https://github.com/decaporg/decap-cms/compare/@decap/cli@0.1.2...@decap/cli@0.1.3) (2026-10-26)

### Bug Fixes

- **decap:** check for .git path segments in linear time ([4b5ac29](https://github.com/decaporg/decap-cms/commit/4b5ac2955151e2f393349ab42067e57b85c3b36a))
- **decap:** keep the dev proxy local and out of .git ([9324b48](https://github.com/decaporg/decap-cms/commit/9324b482be2564ea3e4879954dff78ce21a65cff))

## [0.1.2](https://github.com/decaporg/decap-cms/compare/@decap/cli@0.1.1...@decap/cli@0.1.2) (2026-10-14)

**Note:** Version bump only for package @decap/cli

## [0.1.1](https://github.com/decaporg/decap-cms/compare/@decap/cli@0.1.1-beta.2...@decap/cli@0.1.1) (2026-10-14)

**Note:** Version bump only for package @decap/cli

## [0.1.1-beta.2](https://github.com/decaporg/decap-cms/compare/@decap/cli@0.1.1-beta.0...@decap/cli@0.1.1-beta.2) (2026-10-13)

### Bug Fixes

- **decap:** reject unknown flags, report a busy port, await file moves ([9d5c98e](https://github.com/decaporg/decap-cms/commit/9d5c98e78c4f57636d7a4c0b2171870bcb502ce9))

## [0.1.1-beta.1](https://github.com/decaporg/decap-cms/compare/@decap/cli@0.1.1-beta.0...@decap/cli@0.1.1-beta.1) (2026-10-12)

### Bug Fixes

- **decap:** reject unknown flags, report a busy port, await file moves ([9d5c98e](https://github.com/decaporg/decap-cms/commit/9d5c98e78c4f57636d7a4c0b2171870bcb502ce9))

## 0.1.1-beta.0 (2026-10-08)

### Bug Fixes

- **decap:** fail fast when the instance has no CLI API ([486c9e9](https://github.com/decaporg/decap-cms/commit/486c9e99c6fcab147ed485dbedd519518cffc641))
- **decap:** forget the stored token even when revoking it fails ([afe532e](https://github.com/decaporg/decap-cms/commit/afe532e048808de8e5782ac9846d66934849eb1f))
- **decap:** open the login link on Windows without a shell ([3defac8](https://github.com/decaporg/decap-cms/commit/3defac89319d60e86665814ee057234e305bd0a6))
- **decap:** revoke the token a new login replaces ([d85afe1](https://github.com/decaporg/decap-cms/commit/d85afe14f196c2bacc9a0518cd5a306e1bb01d6c))
- **decap:** treat boolean contract fields as switches ([13ff6a5](https://github.com/decaporg/decap-cms/commit/13ff6a51dea9e697aa6b2f065591f6464c6f9cfc))
- **turbo:** make the editor bridge opt-in ([3983a1a](https://github.com/decaporg/decap-cms/commit/3983a1a775fe469ac29313ed6bf34a0b3c1c4217))

### Features

- **core:** editor API, field actions and the Turbo editor bridge ([2884f29](https://github.com/decaporg/decap-cms/commit/2884f29fc2e72661b98b24d0f126ed5b2a6db311))
- **decap:** add the decap CLI and the Decap Turbo API contract ([d6ee259](https://github.com/decaporg/decap-cms/commit/d6ee259ce06df1af1e39a94c5c787303557ffa0d))
- **decap:** move decap-server into `decap dev` ([58f8888](https://github.com/decaporg/decap-cms/commit/58f88882d7fb71a2ce5ba17d2bd3b7839e25d8d4))
- **decap:** publish the CLI as @decap/cli ([c1927b9](https://github.com/decaporg/decap-cms/commit/c1927b9d123e6081b239fa076f08ac7ab9e73e82))
- **decap:** turbo management commands generated from the API contract ([18a6a20](https://github.com/decaporg/decap-cms/commit/18a6a20dc7b5147e22349f0943fab9cd5c84ec4a))
