# Development Context

**Purpose**: Code quality standards, security patterns, and architecture best practices for the Ability Control plugin.

**Last Updated**: 2026-01-25

---

## Quick Navigation

### Concepts
| File | Description | Priority | Lines |
|------|-------------|----------|-------|
| [code-quality-standards.md](concepts/code-quality-standards.md) | TypeScript conventions, error handling, security standards | Critical | 195 |

### Examples
| File | Description | Priority | Lines |
|------|-------------|----------|-------|
| [redos-protection.md](examples/redos-protection.md) | Prevent ReDoS attacks with regex timeout and validation | Critical | 180 |
| [path-validation.md](examples/path-validation.md) | Prevent path traversal attacks with boundary checking | Critical | 175 |

### Lookup
| File | Description | Priority | Lines |
|------|-------------|----------|-------|
| [file-organization.md](lookup/file-organization.md) | Directory structure and file organization rules | High | 145 |

### Errors
| File | Description | Priority | Lines |
|------|-------------|----------|-------|
| [architecture-antipatterns.md](errors/architecture-antipatterns.md) | Common architectural mistakes to avoid | High | 195 |

---

## Loading Strategy

### For Security Work
**Priority**: Critical security vulnerabilities (ReDoS, path traversal)

1. Load `concepts/code-quality-standards.md` - Security standards overview
2. Load `examples/redos-protection.md` - ReDoS prevention implementation
3. Load `examples/path-validation.md` - Path traversal prevention
4. Reference `errors/architecture-antipatterns.md` - What to avoid

### For Code Quality Review
**Priority**: Maintainability and architecture

1. Load `concepts/code-quality-standards.md` - Overall standards
2. Load `lookup/file-organization.md` - File structure rules
3. Load `errors/architecture-antipatterns.md` - Anti-patterns to avoid

### For Refactoring Work
**Priority**: Improving existing code

1. Load `errors/architecture-antipatterns.md` - Identify issues
2. Load `lookup/file-organization.md` - Target structure
3. Load `concepts/code-quality-standards.md` - Standards to follow

### For New Feature Development
**Priority**: Building new components

1. Load `concepts/code-quality-standards.md` - Standards to follow
2. Load `lookup/file-organization.md` - Where files go
3. Load `examples/redos-protection.md` - Security patterns
4. Load `examples/path-validation.md` - Input validation patterns

---

## Context Summary

**Total Files**: 5  
**Total Lines**: ~890 (all under 200 lines per file)  
**Scan Time**: ~2 minutes for all files

**Coverage**:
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
| code-quality-standards.md | 195 | ✅ |
| redos-protection.md | 180 | ✅ |
| path-validation.md | 175 | ✅ |
| file-organization.md | 145 | ✅ |
| architecture-antipatterns.md | 195 | ✅ |

---

## Cross-References

### Security Chain
```
concepts/code-quality-standards.md (Security Standards)
  ↓
examples/redos-protection.md (ReDoS Prevention)
  ↓
examples/path-validation.md (Path Traversal Prevention)
  ↓
errors/architecture-antipatterns.md (Security Anti-Patterns)
```

### Architecture Chain
```
concepts/code-quality-standards.md (Overall Standards)
  ↓
lookup/file-organization.md (File Structure)
  ↓
errors/architecture-antipatterns.md (What to Avoid)
```

---

## Related Context

- `.opencode/context/core/context-system/` - Context management system
- `docs/design/ARCHITECTURE.md` - Full architecture documentation
- `docs/design/SAFETY.md` - Safety mechanisms
- `docs/development/CHECKLIST.md` - Implementation roadmap
