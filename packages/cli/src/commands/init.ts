/**
 * Init Command
 * Interactive setup for ability-control
 */

import { join } from 'path'
import { box, success, info, warn, header, section, code } from '../utils/logger.js'
import { confirm, multiselect, select } from '../utils/prompts.js'
import { writeFileWithDir, fileExists, getSetupLocation } from '../utils/fs.js'
import { generateConfig, generateReadme, generateExampleAbility, generateGitignore } from '../templates/config.js'

export interface InitOptions {
  force?: boolean
  global?: boolean
  local?: boolean
}

export async function init(options: InitOptions = {}) {
  header('⚡ Ability Control Setup')
  
  box('Welcome to Ability Control!', [
    '',
    'This wizard will help you set up custom abilities that',
    'automatically detect user intent and guide Claude\'s behavior.',
    ''
  ])
  
  console.log('')
  
  // Determine setup location
  const locations = getSetupLocation()
  let setupDir: string
  let locationType: 'local' | 'global'
  
  if (options.global) {
    setupDir = locations.global
    locationType = 'global'
    info(`Setting up global abilities: ${setupDir}`)
  } else if (options.local) {
    setupDir = locations.local
    locationType = 'local'
    info(`Setting up local abilities: ${setupDir}`)
  } else {
    // Ask user
    const choice = await select('Where would you like to set up abilities?', [
      {
        title: 'Local (.opencode/ability-control/)',
        value: 'local' as const,
        description: 'Project-specific abilities (recommended for teams)'
      },
      {
        title: 'Global (~/.config/opencode/ability-control/)',
        value: 'global' as const,
        description: 'Personal abilities across all projects'
      }
    ])
    
    if (!choice) {
      warn('Setup cancelled')
      return
    }
    
    setupDir = choice === 'local' ? locations.local : locations.global
    locationType = choice
  }
  
  console.log('')
  
  // Check if already exists
  const configPath = join(setupDir, 'config.json')
  const alreadyExists = await fileExists(configPath)
  
  if (alreadyExists && !options.force) {
    warn('Ability Control is already set up!')
    info(`Location: ${setupDir}`)
    console.log('')
    
    const shouldReconfigure = await confirm('Reconfigure?', false)
    
    if (!shouldReconfigure) {
      info('Setup cancelled')
      return
    }
  }
  
  // Ask about built-in abilities
  section('Built-in Abilities')
  info('Select which built-in abilities you want enabled:')
  console.log('')
  
  const enabledAbilities = await multiselect('Built-in abilities:', [
    {
      title: 'Cookie Helper',
      value: 'cookie-helper',
      selected: true,
      description: 'Detects cookie/baking mentions and provides tips'
    },
    {
      title: 'Explore Codebase',
      value: 'explore-codebase',
      selected: true,
      description: 'Helps navigate and understand code structure'
    }
  ])
  
  const builtInAbilities: Record<string, boolean> = {
    'cookie-helper': enabledAbilities.includes('cookie-helper'),
    'explore-codebase': enabledAbilities.includes('explore-codebase')
  }
  
  // Ask about example ability
  console.log('')
  const createExample = await confirm('Create example custom ability?', true)
  
  // Ask about advanced features
  console.log('')
  section('Advanced Features (Coming Soon)')
  const handlersEnabled = await confirm('Enable handlers? (Execute custom code)', false)
  const validationEnabled = await confirm('Enable validation? (Validate inputs with Zod)', false)
  
  // Ask about log level
  console.log('')
  const logLevel = await select('Log level:', [
    { title: 'Info (recommended)', value: 'info' as const },
    { title: 'Debug (verbose)', value: 'debug' as const },
    { title: 'Warn (quiet)', value: 'warn' as const },
    { title: 'Error (silent)', value: 'error' as const }
  ]) ?? 'info'
  
  // Create structure
  console.log('')
  section('Creating structure...')
  
  try {
    // Create directories
    await writeFileWithDir(join(setupDir, 'abilities', '.gitkeep'), '')
    await writeFileWithDir(join(setupDir, 'handlers', '.gitkeep'), '')
    await writeFileWithDir(join(setupDir, 'schemas', '.gitkeep'), '')
    
    // Create config.json
    const config = generateConfig({
      builtInAbilities,
      abilityDirectories: ['abilities'],
      handlersEnabled,
      validationEnabled,
      logLevel
    })
    await writeFileWithDir(configPath, config)
    success('Created config.json')
    
    // Create README.md
    const readme = generateReadme(locationType)
    await writeFileWithDir(join(setupDir, 'README.md'), readme)
    success('Created README.md')
    
    // Create example ability
    if (createExample) {
      const exampleAbility = generateExampleAbility()
      await writeFileWithDir(
        join(setupDir, 'abilities', 'example-custom.ability.yaml'),
        exampleAbility
      )
      success('Created example-custom.ability.yaml')
    }
    
    // Create .gitignore
    const gitignore = generateGitignore()
    await writeFileWithDir(join(setupDir, '.gitignore'), gitignore)
    success('Created .gitignore')
    
    console.log('')
    success('Setup complete!')
    console.log('')
    
    // Show next steps
    section('Next Steps:')
    console.log('')
    
    if (locationType === 'local') {
      info('1. Add to .opencode/opencode.json:')
      code('   { "plugin": ["ability-control"] }')
      console.log('')
    }
    
    info('2. Edit config.json to customize abilities')
    code(`   ${configPath}`)
    console.log('')
    
    info('3. Create custom abilities in abilities/*.ability.yaml')
    code(`   ${join(setupDir, 'abilities')}`)
    console.log('')
    
    info('4. Restart OpenCode to load your abilities')
    console.log('')
    
    section('Documentation:')
    code('   https://github.com/darrenhinde/ability-control')
    console.log('')
    
  } catch (error) {
    console.log('')
    warn('Setup failed:')
    console.error(error)
    console.log('')
    info('You can try again by running:')
    code('   npx ability-control init')
    console.log('')
  }
}
