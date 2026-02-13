# Common File Organization Patterns

## Node.js/TypeScript Projects

### Monorepo (Workspaces)
```
packages/
├── core/
│   ├── src/
│   ├── tests/
│   └── package.json
├── cli/
│   ├── src/
│   └── package.json
└── shared/
    └── src/
```

### Single Package
```
src/
├── index.ts          # Entry point
├── types.ts          # Type definitions
├── utils/            # Utilities
├── services/         # Business logic
└── tests/            # Tests
```

## Python Projects

### Package Structure
```
src/
├── __init__.py
├── main.py
├── models/
├── services/
└── utils/
```

## Go Projects

### Standard Layout
```
cmd/              # Main applications
pkg/              # Library code
internal/         # Private code
api/              # API definitions
```

## Configuration Files

- **package.json** - Node.js dependencies
- **tsconfig.json** - TypeScript config
- **.eslintrc** - Linting rules
- **.prettierrc** - Formatting rules
- **jest.config.js** - Test config
