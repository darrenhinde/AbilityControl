# Ability Control Examples

This directory contains example abilities to help you get started with Ability Control.

## Available Examples

### 1. Create Component
**Path:** `create-component/`

A complete example showing how to create a React component ability with:
- Pattern matching for component creation requests
- Context injection with hints and tools
- Handler execution (TypeScript function)
- Input validation
- Permissions and safety

**Try it:**
```
User: "create component Button"
Result: Creates Button.tsx with TypeScript and tests
```

## How to Use Examples

### Option 1: Copy to Your Project

```bash
cp -r examples/create-component .opencode/ability-control/abilities/
```

### Option 2: Reference in Config

Add to `.opencode/ability-control/config.json`:

```json
{
  "abilityDirectories": [
    "abilities",
    "../../examples/create-component"
  ]
}
```

### Option 3: Learn and Adapt

Study the examples and create your own abilities based on the patterns.

## Example Structure

Each example includes:

```
example-name/
├── example-name.ability.yaml    # Ability definition
├── handlers/                    # TypeScript handlers
│   └── example-handler.ts
├── context/                     # Context files (optional)
│   └── example-context.md
└── README.md                    # Example documentation
```

## Creating Your Own Abilities

1. **Start with a template** - Copy an example and modify it
2. **Define triggers** - What patterns should activate this ability?
3. **Add context** - What should Claude know when this ability activates?
4. **Add handlers** (optional) - What code should execute?
5. **Test it** - Try different user messages to verify pattern matching

## Need Help?

- [Creating Abilities Guide](../docs/guides/CREATING-ABILITIES.md) *(coming soon)*
- [YAML Schema Reference](../docs/design/YAML-SCHEMA.md) *(coming soon)*
- [Architecture](../docs/design/ARCHITECTURE.md)

---

**More examples coming soon!**
