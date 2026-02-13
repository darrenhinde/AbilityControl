# Ability Control Master Plan

This folder is the implementation blueprint for building a cross-platform Ability Control system that works with both OpenCode and Claude Code.

Use this plan if you are new to the repo and need to understand:
- what we are building
- why it exists
- how it is structured
- how to implement it safely in phases
- how to test and validate each phase

## What success looks like

- One shared orchestration core for intent detection, context handling, ordered actions, and workflow state.
- Two runtime adapters:
  - OpenCode adapter (in-process, no MCP required).
  - Claude adapter (plugin + MCP integration required).
- Same product/plugin identity for users, with platform-specific packaging and install steps.
- Strong reliability: no unbounded memory growth, deterministic state transitions, restart-safe execution.

## Document map

- `01-purpose-and-goals.md` - Product purpose, constraints, flexibility model.
- `02-architecture-and-packages.md` - Package layout and responsibilities.
- `03-context-actions-and-state.md` - How context/action/state flow works.
- `04-reliability-and-safety.md` - Memory, concurrency, safety, observability.
- `05-phased-implementation.md` - Phase-by-phase delivery plan.
- `06-testing-and-validation.md` - Unit, integration, E2E, parity, perf/security tests.
- `07-packaging-installation-and-versioning.md` - npm packaging and version compatibility model.
- `08-runbooks-and-checklists.md` - Operational runbooks and release checklists.
- `09-risk-register.md` - Known risks and mitigations.

## Working rules

- Treat this as a living plan. Update when architecture or constraints change.
- Each implementation phase must include explicit test and validation gates.
- Do not skip compatibility checks between Claude plugin and MCP server versions.

## External references

- Claude Code plugins docs: `https://code.claude.com/docs/en/plugins`
- OpenCode plugins docs: `https://opencode.ai/docs/plugins/`
