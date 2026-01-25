import { writeFile, mkdir } from "fs/promises"
import { existsSync } from "fs"
import { join } from "path"

/**
 * Initializes the .abilities directory structure on first run
 */
export class AbilityInitializer {
  /**
   * Initialize .abilities directory if it doesn't exist
   * This runs automatically when the plugin loads
   */
  async initialize(projectDir: string): Promise<{ created: boolean; path: string }> {
    const abilitiesDir = join(projectDir, ".abilities")
    const configPath = join(abilitiesDir, "config.json")
    
    // Check if already initialized
    if (existsSync(configPath)) {
      return { created: false, path: abilitiesDir }
    }
    
    // Create directory structure
    await mkdir(join(abilitiesDir, "definitions"), { recursive: true })
    await mkdir(join(abilitiesDir, "handlers"), { recursive: true })
    await mkdir(join(abilitiesDir, "schemas"), { recursive: true })
    
    // Create default config.json
    const defaultConfig = {
      "$schema": "https://ability-control.dev/config.schema.json",
      "version": "1.0.0",
      
      "builtInAbilities": {
        "cookie-helper": true,
        "explore-codebase": true
      },
      
      "abilityDirectories": [
        ".abilities/definitions"
      ],
      
      "handlers": {
        "enabled": false,
        "timeout": 30000,
        "allowedTools": ["bash", "read", "write", "glob", "grep"]
      },
      
      "validation": {
        "enabled": false,
        "strictMode": false
      },
      
      "logging": {
        "level": "info",
        "directory": ".tmp/ability-control"
      }
    }
    
    await writeFile(configPath, JSON.stringify(defaultConfig, null, 2), "utf-8")
    
    // Create example ability
    const exampleAbility = `name: example-custom
version: 1.0.0
description: Example custom ability - demonstrates user-defined abilities

triggers:
  - pattern: "(hello|hi|hey) ability"
    confidence: 0.9

context:
  hints:
    - This is a custom ability defined by the user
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
    
    await writeFile(
      join(abilitiesDir, "definitions", "example-custom.ability.yaml"),
      exampleAbility,
      "utf-8"
    )
    
    // Create README
    const readme = `# Ability Control Configuration

This directory was automatically created by the Ability Control plugin.

## Quick Start

1. **Enable/Disable Built-in Abilities**
   Edit \`config.json\` to control which built-in abilities are active:
   \`\`\`json
   {
     "builtInAbilities": {
       "cookie-helper": false,     // Disable this
       "explore-codebase": true    // Keep this
     }
   }
   \`\`\`

2. **Create Custom Abilities**
   Add YAML files to \`definitions/\`:
   \`\`\`yaml
   # definitions/my-ability.ability.yaml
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

3. **Test Your Ability**
   Type the trigger phrase in OpenCode and watch it activate!

## Directory Structure

\`\`\`
.abilities/
├── config.json           # Main configuration
├── definitions/          # Your custom abilities (YAML)
├── handlers/             # TypeScript handlers (future)
└── schemas/              # Validation schemas (future)
\`\`\`

## Share with Your Team

Commit this directory to git and your team gets your abilities automatically:
\`\`\`bash
git add .abilities/
git commit -m "Add custom abilities"
git push
\`\`\`

## Documentation

- GitHub: https://github.com/darrenhinde/ability-control
- Examples: See \`definitions/example-custom.ability.yaml\`

## Future Features

- ⏳ **Handlers**: Execute custom code when abilities trigger
- ⏳ **Validation**: Validate inputs with Zod schemas
- ⏳ **Workflows**: Multi-step processes
- ⏳ **Permissions**: Fine-grained control
`
    
    await writeFile(join(abilitiesDir, "README.md"), readme, "utf-8")
    
    // Create .gitignore
    const gitignore = `# Logs
*.log

# Temporary files
.tmp/
`
    
    await writeFile(join(abilitiesDir, ".gitignore"), gitignore, "utf-8")
    
    return { created: true, path: abilitiesDir }
  }
}
