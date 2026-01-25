/**
 * Configuration Templates
 * Default templates for config files
 */

export interface ConfigOptions {
  builtInAbilities: Record<string, boolean>
  abilityDirectories: string[]
  handlersEnabled: boolean
  validationEnabled: boolean
  logLevel: 'debug' | 'info' | 'warn' | 'error'
}

export function generateConfig(options: ConfigOptions): string {
  const config = {
    "$schema": "https://ability-control.dev/config.schema.json",
    "version": "1.0.0",
    
    "builtInAbilities": options.builtInAbilities,
    
    "abilityDirectories": options.abilityDirectories,
    
    "handlers": {
      "enabled": options.handlersEnabled,
      "timeout": 30000,
      "allowedTools": ["bash", "read", "write", "glob", "grep"]
    },
    
    "validation": {
      "enabled": options.validationEnabled,
      "strictMode": false
    },
    
    "logging": {
      "level": options.logLevel,
      "directory": ".tmp/ability-control"
    }
  }
  
  return JSON.stringify(config, null, 2)
}

export function generateReadme(location: 'local' | 'global'): string {
  const locationText = location === 'local' 
    ? '.opencode/ability-control/' 
    : '~/.config/opencode/ability-control/'
  
  return `# Ability Control Configuration

This directory contains your ${location} abilities and configuration.

## Location

\`${locationText}\`

## Quick Start

### 1. Enable/Disable Built-in Abilities

Edit \`config.json\`:

\`\`\`json
{
  "builtInAbilities": {
    "cookie-helper": false,     // Disable this
    "explore-codebase": true    // Keep this
  }
}
\`\`\`

### 2. Create Custom Abilities

Add YAML files to \`abilities/\`:

\`\`\`yaml
# abilities/my-ability.ability.yaml
name: my-ability
description: My custom ability

triggers:
  - pattern: "my trigger phrase"
    confidence: 0.85

context:
  hints:
    - What this ability does
  tools:
    - name: bash
      description: Run commands
  constraints:
    - Keep responses professional
\`\`\`

### 3. Test Your Ability

Type the trigger phrase in OpenCode and watch it activate!

## Directory Structure

\`\`\`
ability-control/
├── config.json           # Main configuration
├── abilities/            # Your custom abilities (YAML)
├── handlers/             # TypeScript handlers (future)
└── schemas/              # Validation schemas (future)
\`\`\`

## CLI Commands

\`\`\`bash
# Reconfigure
npx ability-control init

# Add new ability
npx ability-control add my-ability

# List all abilities
npx ability-control list

# Enable/disable built-in
npx ability-control enable cookie-helper
npx ability-control disable explore-codebase
\`\`\`

## Share with Your Team

${location === 'local' ? `
Commit this directory to git:

\`\`\`bash
git add .opencode/ability-control/
git commit -m "Add custom abilities"
git push
\`\`\`
` : `
Global abilities are personal to your machine.
Use local abilities (.opencode/ability-control/) to share with your team.
`}

## Documentation

- GitHub: https://github.com/darrenhinde/ability-control
- Example: See \`abilities/example-custom.ability.yaml\`

## Future Features

- ⏳ Handlers: Execute custom code
- ⏳ Validation: Validate inputs with Zod
- ⏳ Workflows: Multi-step processes
- ⏳ Permissions: Fine-grained control
`
}

export function generateExampleAbility(): string {
  return `name: example-custom
version: 1.0.0
description: Example custom ability - demonstrates user-defined abilities

triggers:
  - pattern: "(hello|hi|hey) ability"
    confidence: 0.9

context:
  hints:
    - This is a custom ability defined by you
    - It demonstrates how to create your own abilities
    - Custom abilities override built-in abilities with the same name
  
  tools:
    - name: read
      description: Read files in the project
    - name: glob
      description: Search for files
  
  constraints:
    - Keep responses friendly and helpful
    - Explain that this is a custom ability
`
}

export function generateGitignore(): string {
  return `# Logs
*.log

# Temporary files
.tmp/

# OS files
.DS_Store
Thumbs.db
`
}
