# Codebase Exploration Methodology

## Phase 1: High-Level Overview (5 minutes)

### 1. Read README and Documentation
- Look for README.md, CONTRIBUTING.md, ARCHITECTURE.md
- Understand project purpose and goals
- Note key features and technologies

### 2. Examine Package Configuration
- Check package.json (Node.js)
- Check pyproject.toml (Python)
- Check go.mod (Go)
- Identify dependencies and scripts

### 3. Identify Entry Points
- Look for main.ts, index.ts, app.ts
- Check package.json "main" field
- Find CLI entry points

## Phase 2: Directory Structure (10 minutes)

### 1. Map Top-Level Directories
```
src/          - Source code
tests/        - Test files
docs/         - Documentation
config/       - Configuration
scripts/      - Build/deploy scripts
```

### 2. Identify Module Organization
- Feature-based (users/, products/, orders/)
- Layer-based (controllers/, services/, models/)
- Hybrid approach

### 3. Note Special Directories
- .github/ - CI/CD workflows
- .vscode/ - Editor configuration
- .opencode/ - OpenCode plugins

## Phase 3: Core Modules (15 minutes)

### 1. Read Module Entry Points
- index.ts files
- Main classes/functions
- Public APIs

### 2. Map Dependencies
- What imports what?
- Circular dependencies?
- External vs internal

### 3. Identify Patterns
- Design patterns used
- Coding conventions
- Architecture style

## Phase 4: Deep Dive (30+ minutes)

### 1. Focus on Key Areas
- Authentication/authorization
- Data models
- Business logic
- API endpoints

### 2. Trace Data Flow
- Request → Response
- Input → Processing → Output

### 3. Review Tests
- What's tested?
- Test coverage?
- Test patterns?

## Tools to Use

- **glob**: Find files by pattern (`**/*.ts`)
- **read**: Read file contents
- **grep**: Search for patterns
- **bash**: Run commands (ls, tree, etc.)

## Output Format

Present findings as:

1. **Project Overview** (2-3 sentences)
2. **Technology Stack** (list)
3. **Directory Structure** (tree)
4. **Key Modules** (table)
5. **Architecture Notes** (bullet points)
6. **Next Steps** (recommendations)
