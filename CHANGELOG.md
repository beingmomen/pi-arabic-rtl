# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.2] - 2026-06-13

### Added
- Full project documentation (`README`, `CONTRIBUTING`, `SECURITY`, `CHANGELOG`).
- GitHub Actions CI and release workflows.
- `engines` and `os` fields in `package.json`.
- `funding` field.

### Changed
- `repository.url` now uses the public GitHub URL.
- `bin` entry matches the renamed `bin/pi-arabic-rtl.cjs`.

## [0.1.1] - 2026-06-13

### Fixed
- Publish warnings from `npm` regarding the `bin` field.

## [0.1.0] - 2026-06-13

### Added
- Initial release.
- Arabic / RTL rendering patch for `@earendil-works/pi-tui`.
- Pi extension entrypoint.
- Manual CLI for re-applying the patch.
