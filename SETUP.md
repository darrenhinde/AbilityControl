# Ability Control - Setup Guide

## Zero-Config Installation

Ability Control automatically sets up everything you need on first run. No manual configuration required!

---

## Installation

### 1. Install the Plugin

```bash
cd .opencode
npm install ability-control
```

### 2. Enable in OpenCode

Add to `.opencode/opencode.json`:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "plugin": ["ability-control"]
}
```

### 3. Start OpenCode

```bash
opencode
```

**That's it!** On first run, Ability Control will:
- ✅ Create `.abilities/` directory in your project root
- ✅ Generate default `config.json`
- ✅ Add example custom ability
- ✅ Create helpful README
- ✅ Show welcome toast notification

---

## What Gets Created

When you first start OpenCode with Ability Control installed, it creates:

```
your-project/
├── .abilities/                     # Auto-created on first run
│   ├── config.json                 # Configuration file
│   ├── definitions/                # Your custom abilities
│   │   └── example-custom.ability.yaml
│   ├── handlers/                   # TypeScript handlers (future)
│   ├── schemas/                    # Validation schemas (future)
│   ├── README.md                   # Getting started guide
│   └── .gitignore                  # Ignore logs
│
└── .opencode/
    ├── opencode.json               # Plugin enabled here
    └── node_modules/
        └── ability-control/        # Installed plugin
```

---

## First Run Experience

### 1. Welcome Toast

When OpenCode starts, you'll see:

```
⚡ Ability Control Initialized
Created .abilities/ directory. Check .abilities/README.md to get started!
```

### 2. Built-in Abilities Active

Two built-in abilities are enabled by default:
- **cookie-helper** - Triggers on "cookies", "baking", etc.
- **explore-codebase** - Triggers on "explore the codebase"

Try it:
```
cookies
```

You'll see:
- Toast: "⚡ Ability Activated: cookie-helper"
- Claude responds with baking tips and recipe suggestions

### 3. Example Custom Ability

An example ability is created at `.abilities/definitions/example-custom.ability.yaml`

Try it:
```
hello ability
```

Claude will respond acknowledging it's a custom ability!

---

## Customization

### Disable Built-in Abilities

Edit `.abilities/config.json`:

```json
{
  "builtInAbilities": {
    "cookie-helper": false,        // Disable this
    "explore-codebase": true       // Keep this
  }
}
```

Restart OpenCode to apply changes.

### Create Your Own Ability

1. Create a YAML file in `.abilities/definitions/`:

```yaml
# .abilities/definitions/my-ability.ability.yaml
name: my-ability
version: 1.0.0
description: My custom ability

triggers:
  - pattern: "my trigger phrase"
    confidence: 0.85

context:
  hints:
    - What this ability does
    - Helpful context for Claude
  
  tools:
    - name: bash
      description: Run shell commands
  
  constraints:
    - Keep responses professional
    - Follow team standards
```

2. Restart OpenCode

3. Test it:
```
my trigger phrase
```

### Share with Your Team

Commit `.abilities/` to git:

```bash
git add .abilities/
git commit -m "Add custom abilities"
git push
```

Teammates pull and get your abilities automatically:

```bash
git pull
# Abilities now work for everyone!
```

---

## Configuration Reference

### `config.json` Structure

```json
{
  "version": "1.0.0",
  
  // Control built-in abilities
  "builtInAbilities": {
    "cookie-helper": true,
    "explore-codebase": true
  },
  
  // Where to load custom abilities
  "abilityDirectories": [
    ".abilities/definitions",      // Project-level
    "~/.abilities/definitions"     // Global (optional)
  ],
  
  // Handler execution (future)
  "handlers": {
    "enabled": false,
    "timeout": 30000,
    "allowedTools": ["bash", "read", "write", "glob", "grep"]
  },
  
  // Input validation (future)
  "validation": {
    "enabled": false,
    "strictMode": false
  },
  
  // Logging
  "logging": {
    "level": "info",               // debug, info, warn, error
    "directory": ".tmp/ability-control"
  }
}
```

---

## Troubleshooting

### Plugin Not Loading

Check `.opencode/opencode.json`:
```json
{
  "plugin": ["ability-control"]  // Must be here
}
```

### Abilities Not Triggering

1. Check logs: `.tmp/ability-control/*.log`
2. Verify pattern in YAML file
3. Restart OpenCode

### Config Changes Not Applied

Restart OpenCode after editing `config.json`

---

## Next Steps

1. ✅ **Read** `.abilities/README.md` for detailed guide
2. ✅ **Try** built-in abilities (type "cookies")
3. ✅ **Create** your first custom ability
4. ✅ **Share** with your team via git

---

## Documentation

- **GitHub**: https://github.com/darrenhinde/ability-control
- **Examples**: `.abilities/definitions/example-custom.ability.yaml`
- **Logs**: `.tmp/ability-control/*.log`

---

## Future Features

- ⏳ **Handlers**: Execute custom TypeScript code
- ⏳ **Validation**: Validate inputs with Zod schemas
- ⏳ **Workflows**: Multi-step processes
- ⏳ **Permissions**: Fine-grained control

---

**Questions?** Open an issue: https://github.com/darrenhinde/ability-control/issues
