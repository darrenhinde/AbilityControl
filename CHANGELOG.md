# Changelog

All notable changes to Ability Control will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Monorepo structure with `packages/plugin`, `packages/cli`, `packages/shared`
- Comprehensive documentation in `docs/` directory
- Shared types and schemas in `@ability-control/shared`
- Testing framework separated to root level
- Examples directory for sample abilities

### Changed
- Restructured repository for better organization
- Moved documentation to `docs/` directory
- Split CLI into separate package `@ability-control/cli`
- Updated context files to reflect new structure

## [0.1.0] - 2026-01-25

### Added
- Initial release
- Pattern detection for intent recognition
- Context injection into Claude's system prompt
- Configuration system with Zod validation
- Interactive CLI setup wizard (`npx ability-control init`)
- Built-in example abilities (cookie-helper, explore-codebase)
- File-based logging
- Toast notifications
- Plugin hooks (chat.message, event)

### Documentation
- README.md with installation and usage guide
- VISION.md with original vision from Issue #33
- DESIGN.md with architecture and design philosophy
- SAFETY.md with comprehensive safety mechanisms
- CHECKLIST.md with implementation roadmap
- DEBUG.md with debugging guide

## [0.0.1] - 2026-01-24

### Added
- Initial project setup
- Basic plugin structure
- Proof of concept

---

[Unreleased]: https://github.com/darrenhinde/ability-control/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/darrenhinde/ability-control/releases/tag/v0.1.0
[0.0.1]: https://github.com/darrenhinde/ability-control/releases/tag/v0.0.1
