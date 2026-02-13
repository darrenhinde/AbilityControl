# Packaging, Installation, and Versioning

## Product naming

User-facing product/plugin name remains: `ability-control`.

Because npm package names must be unique, publish target-specific package IDs while keeping shared branding.

Recommended package IDs:
- `@ability-control/opencode-plugin`
- `@ability-control/claude-plugin`
- `@ability-control/mcp-server`

## Installation model

### OpenCode
- install and configure `@ability-control/opencode-plugin`
- no MCP server required for in-process execution

### Claude
- install `@ability-control/claude-plugin`
- install and run `@ability-control/mcp-server`
- Claude plugin must be configured to use this MCP server for strict enforcement

## Version compatibility policy

Claude plugin and MCP server must satisfy a compatibility contract.

Define in plugin metadata:
- `requiredMcpVersionRange` (semver range)
- `protocolVersion`

Define in MCP server metadata:
- `serverVersion`
- `protocolVersion`

At startup, Claude plugin performs compatibility check:
1. query MCP server version/protocol
2. compare against required ranges
3. fail fast with actionable error if incompatible

## "Newest version" policy

- Keep a compatibility matrix in repo and CI.
- Every Claude plugin release must be tested against newest MCP release candidate and latest stable.
- If a breaking protocol change exists, bump major version and document migration.

## CI version checks

Mandatory checks:
- verify `requiredMcpVersionRange` matches published MCP artifacts
- verify protocol compatibility test passes
- verify lockfile consistency across package workspace

## Release sequencing

1. release `ability-core` and `ability-state`
2. release `mcp-server`
3. release `claude-plugin` with updated required MCP range
4. release `opencode-plugin`
5. update docs with tested compatibility matrix

## Backward compatibility approach

- support one previous minor protocol where feasible
- deprecate with warnings before removal
- provide migration notes in release docs

## Platform plugin references

- Claude Code plugin guide: `https://code.claude.com/docs/en/plugins`
- OpenCode plugin guide: `https://opencode.ai/docs/plugins/`
