# Development Context

**Purpose**: Code quality standards, security patterns, and architecture best practices for the Ability Control plugin.

**Last Updated**: 2026-01-25

---

## Quick Navigation

### Concepts
| File | Description | Priority | Lines |
|------|-------------|----------|-------|
| [ability-control.md](concepts/ability-control.md) | Plugin architecture, three-layer system, implementation status | Critical | 95 |
| [pattern-injection.md](concepts/pattern-injection.md) | Pattern detection and context injection mechanism | Critical | 85 |
| [workflow-orchestration.md](concepts/workflow-orchestration.md) | Multi-step workflows with state management and drift prevention | Critical | 90 |
| [safety-mechanisms.md](concepts/safety-mechanisms.md) | 8-layer safety stack for loop prevention and security | Critical | 95 |
| [code-quality-standards.md](concepts/code-quality-standards.md) | TypeScript conventions, error handling, security standards | Critical | 195 |

### Examples
| File | Description | Priority | Lines |
|------|-------------|----------|-------|
| [redos-protection.md](examples/redos-protection.md) | Prevent ReDoS attacks with regex timeout and validation | Critical | 180 |
| [path-validation.md](examples/path-validation.md) | Prevent path traversal attacks with boundary checking | Critical | 175 |

### Lookup
| File | Description | Priority | Lines |
|------|-------------|----------|-------|
| [project-structure.md](lookup/project-structure.md) | Directory organization and key file locations | Critical | 95 |
| [test-coverage.md](lookup/test-coverage.md) | Current test status, gaps, and testing framework | High | 85 |
| [file-organization.md](lookup/file-organization.md) | Directory structure and file organization rules | High | 145 |

### Errors
| File | Description | Priority | Lines |
|------|-------------|----------|-------|
| [architecture-antipatterns.md](errors/architecture-antipatterns.md) | Common architectural mistakes to avoid | High | 195 |

---

## Loading Strategy

### For Understanding Ability Control Plugin
**Priority**: Core architecture and how it works

1. Load `concepts/ability-control.md` - Overall architecture and three-layer system
2. Load `concepts/pattern-injection.md` - How pattern detection works
3. Load `concepts/workflow-orchestration.md` - Workflow system details
4. Load `concepts/safety-mechanisms.md` - Security features
5. Reference `lookup/project-structure.md` - File locations
6. Reference `lookup/test-coverage.md` - Testing status

### For Security Work
**Priority**: Critical security vulnerabilities (ReDoS, path traversal)

1. Load `concepts/safety-mechanisms.md` - 8-layer safety stack
2. Load `concepts/code-quality-standards.md` - Security standards overview
3. Load `examples/redos-protection.md` - ReDoS prevention implementation
4. Load `examples/path-validation.md` - Path traversal prevention
5. Reference `errors/architecture-antipatterns.md` - What to avoid

### For Code Quality Review
**Priority**: Maintainability and architecture

1. Load `concepts/ability-control.md` - Plugin architecture
2. Load `concepts/code-quality-standards.md` - Overall standards
3. Load `lookup/project-structure.md` - File locations
4. Load `lookup/file-organization.md` - File structure rules
5. Load `errors/architecture-antipatterns.md` - Anti-patterns to avoid

### For Refactoring Work
**Priority**: Improving existing code

1. Load `errors/architecture-antipatterns.md` - Identify issues
2. Load `lookup/file-organization.md` - Target structure
3. Load `concepts/code-quality-standards.md` - Standards to follow

### For New Feature Development
**Priority**: Building new components

1. Load `concepts/ability-control.md` - Plugin architecture
2. Load `concepts/code-quality-standards.md` - Standards to follow
3. Load `lookup/project-structure.md` - Where files go
4. Load `lookup/file-organization.md` - File organization rules
5. Load `examples/redos-protection.md` - Security patterns
6. Load `examples/path-validation.md` - Input validation patterns

### For Testing Work
**Priority**: Writing and fixing tests

1. Load `lookup/test-coverage.md` - Current test status and gaps
2. Load `concepts/workflow-orchestration.md` - What to test
3. Load `concepts/safety-mechanisms.md` - Security features to test
4. Load `lookup/project-structure.md` - Test file locations

---

## Context Summary

**Total Files**: 11  
**Total Lines**: ~1,340 (all under 200 lines per file)  
**Scan Time**: ~3 minutes for all files

**Coverage**:
- ✅ Ability Control plugin architecture and design
- ✅ Pattern detection and context injection
- ✅ Workflow orchestration with state management
- ✅ 8-layer safety stack and security features
- ✅ Project structure and file locations
- ✅ Test coverage status and gaps
- ✅ Code quality standards (TypeScript, error handling, testing)
- ✅ Security patterns (ReDoS, path traversal)
- ✅ File organization rules
- ✅ Architecture anti-patterns

**Missing** (future additions):
- Testing strategy guide
- Refactoring workflow guide
- TypeScript conventions lookup
- Common security errors

---

## File Size Compliance

All files follow MVI principle (<200 lines):

| File | Lines | Status |
|------|-------|--------|
| ability-control.md | 95 | ✅ |
| pattern-injection.md | 85 | ✅ |
| workflow-orchestration.md | 90 | ✅ |
| safety-mechanisms.md | 95 | ✅ |
| code-quality-standards.md | 195 | ✅ |
| redos-protection.md | 180 | ✅ |
| path-validation.md | 175 | ✅ |
| project-structure.md | 95 | ✅ |
| test-coverage.md | 85 | ✅ |
| file-organization.md | 145 | ✅ |
| architecture-antipatterns.md | 195 | ✅ |

---

## Cross-References

### Plugin Architecture Chain
```
concepts/ability-control.md (Overall Architecture)
  ↓
concepts/pattern-injection.md (Pattern Detection)
  ↓
concepts/workflow-orchestration.md (Workflow System)
  ↓
concepts/safety-mechanisms.md (Security Features)
  ↓
lookup/project-structure.md (File Locations)
```

### Security Chain
```
concepts/safety-mechanisms.md (8-Layer Safety Stack)
  ↓
concepts/code-quality-standards.md (Security Standards)
  ↓
examples/redos-protection.md (ReDoS Prevention)
  ↓
examples/path-validation.md (Path Traversal Prevention)
  ↓
errors/architecture-antipatterns.md (Security Anti-Patterns)
```

### Testing Chain
```
lookup/test-coverage.md (Test Status)
  ↓
concepts/workflow-orchestration.md (What to Test)
  ↓
concepts/safety-mechanisms.md (Security Tests)
  ↓
lookup/project-structure.md (Test Locations)
```

---

## Related Context

- `.opencode/context/core/context-system/` - Context management system
- `docs/design/ARCHITECTURE.md` - Full architecture documentation
- `docs/design/SAFETY.md` - Safety mechanisms
- `docs/development/CHECKLIST.md` - Implementation roadmap
