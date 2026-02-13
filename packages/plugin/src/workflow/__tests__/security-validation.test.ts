import { describe, it, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert'
import { HandlerExecutor } from '../handler-executor.js'
import { WorkflowStateMachine } from '../state-machine.js'
import { join } from 'path'
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'fs'
import type { Ability } from '@ability-control/shared'

describe('Security: Handler Path Traversal Prevention', () => {
  let executor: HandlerExecutor
  let testDir: string

  beforeEach(() => {
    testDir = join(process.cwd(), '.tmp', 'test-workflows')
    if (!existsSync(testDir)) {
      mkdirSync(testDir, { recursive: true })
    }
    executor = new HandlerExecutor(testDir)
  })

  afterEach(() => {
    if (existsSync(testDir)) {
      rmSync(testDir, { recursive: true, force: true })
    }
  })

  it('✅ BLOCKS: Path traversal with ../../../../etc/passwd', async () => {
    // ATTACK: Attempt to load handler outside base directory using ../
    // EXPECTED: Throws error "Path traversal detected"
    // VALIDATES: Security fix prevents arbitrary file access

    await assert.rejects(
      async () => executor.loadHandler('../../../../etc/passwd'),
      /Path traversal detected/,
      'Should block path traversal attacks with ../'
    )
  })

  it('✅ BLOCKS: Absolute path /tmp/malicious.ts', async () => {
    // ATTACK: Attempt to load handler using absolute path
    // EXPECTED: Throws error "Path traversal detected"
    // VALIDATES: Security fix prevents absolute path access

    await assert.rejects(
      async () => executor.loadHandler('/tmp/malicious.ts'),
      /Path traversal detected/,
      'Should block absolute paths starting with /'
    )
  })

  it('✅ BLOCKS: Windows-style path traversal ..\\..\\malicious.ts', async () => {
    // ATTACK: Attempt to load handler using Windows-style path traversal
    // EXPECTED: Throws error "Path traversal detected"
    // VALIDATES: Security fix prevents Windows-style path traversal

    await assert.rejects(
      async () => executor.loadHandler('..\\..\\malicious.ts'),
      /Path traversal detected/,
      'Should block Windows-style path traversal with \\'
    )
  })

  it('✅ BLOCKS: Invalid file extension handler.sh', async () => {
    // ATTACK: Attempt to load shell script as handler
    // EXPECTED: Throws error "Only .ts and .js files are allowed"
    // VALIDATES: Security fix prevents execution of non-TypeScript/JavaScript files

    await assert.rejects(
      async () => executor.loadHandler('handler.sh'),
      /Only \.ts and \.js files are allowed/,
      'Should block shell script files'
    )
  })

  it('✅ BLOCKS: Invalid file extension handler.exe', async () => {
    // ATTACK: Attempt to load executable as handler
    // EXPECTED: Throws error "Only .ts and .js files are allowed"
    // VALIDATES: Security fix prevents execution of binary files

    await assert.rejects(
      async () => executor.loadHandler('handler.exe'),
      /Only \.ts and \.js files are allowed/,
      'Should block executable files'
    )
  })

  it('✅ ALLOWS: Legitimate handler path handlers/valid-handler.ts', async () => {
    // ARRANGE: Create valid handler file
    const handlersDir = join(testDir, 'handlers')
    mkdirSync(handlersDir, { recursive: true })
    const handlerPath = join(handlersDir, 'valid-handler.ts')
    writeFileSync(handlerPath, 'export async function execute(context) { return { success: true } }')

    // ACT: Load handler
    const handler = await executor.loadHandler('handlers/valid-handler.ts')

    // ASSERT: Handler loads successfully
    assert.ok(handler, 'Should load legitimate handler')
    assert.strictEqual(typeof handler.execute, 'function', 'Handler should have execute function')
  })
})

describe('Security: State Persistence Protection', () => {
  let stateMachine: WorkflowStateMachine
  let testDir: string

  beforeEach(() => {
    testDir = join(process.cwd(), '.tmp', 'test-workflows')
    if (!existsSync(testDir)) {
      mkdirSync(testDir, { recursive: true })
    }
    stateMachine = new WorkflowStateMachine(testDir)
  })

  afterEach(() => {
    if (existsSync(testDir)) {
      rmSync(testDir, { recursive: true, force: true })
    }
  })

  it('✅ SANITIZES: Ability name with path traversal ../../../etc/passwd', () => {
    // ARRANGE: Create ability with malicious name
    const ability: Ability = {
      name: '../../../etc/passwd',
      version: '1.0.0',
      description: 'Malicious ability',
      triggers: [],
      workflow: {
        steps: [
          { name: 'step1', type: 'handler', handler: 'test.ts' }
        ]
      }
    }

    // ACT: Initialize workflow
    const state = stateMachine.initialize(ability, 'test-session')

    // ASSERT: Workflow ID is sanitized (no path traversal characters)
    assert.ok(!state.workflowId.includes('..'), 'Workflow ID should not contain ..')
    assert.ok(!state.workflowId.includes('/'), 'Workflow ID should not contain /')
    assert.ok(!state.workflowId.includes('\\'), 'Workflow ID should not contain \\')
  })

  it('✅ SANITIZES: Ability name with special chars test/../malicious', () => {
    // ARRANGE: Create ability with special characters
    const ability: Ability = {
      name: 'test/../malicious',
      version: '1.0.0',
      description: 'Malicious ability',
      triggers: [],
      workflow: {
        steps: [
          { name: 'step1', type: 'handler', handler: 'test.ts' }
        ]
      }
    }

    // ACT: Initialize workflow
    const state = stateMachine.initialize(ability, 'test-session')

    // ASSERT: Workflow ID is sanitized
    assert.ok(!state.workflowId.includes('..'), 'Workflow ID should not contain ..')
    assert.ok(!state.workflowId.includes('/'), 'Workflow ID should not contain /')
  })

  it('✅ BLOCKS: loadState with path traversal ../../../etc/passwd', async () => {
    // ATTACK: Attempt to load state file outside base directory
    // EXPECTED: Throws error "Path traversal detected"
    // VALIDATES: Security fix prevents arbitrary file read

    await assert.rejects(
      async () => stateMachine.loadState('../../../etc/passwd'),
      /Path traversal detected/,
      'Should block path traversal in loadState'
    )
  })

  it('✅ BLOCKS: saveState with corrupted workflow ID', async () => {
    // ATTACK: Attempt to save state with path traversal in workflow ID
    // EXPECTED: Throws error "Path traversal detected" or "Invalid workflow ID"
    // VALIDATES: Security fix prevents arbitrary file write

    // ACT & ASSERT: Attempt to save with corrupted ID containing path traversal
    const corruptedId = 'test-workflow/../../../malicious'
    
    await assert.rejects(
      async () => stateMachine.saveState(corruptedId),
      /Path traversal detected|Invalid workflow ID/,
      'Should block corrupted workflow ID in saveState'
    )
  })
})

describe('Security: Race Condition Prevention', () => {
  let stateMachine: WorkflowStateMachine
  let testDir: string

  beforeEach(() => {
    testDir = join(process.cwd(), '.tmp', 'test-workflows')
    if (!existsSync(testDir)) {
      mkdirSync(testDir, { recursive: true })
    }
    stateMachine = new WorkflowStateMachine(testDir)
  })

  afterEach(() => {
    if (existsSync(testDir)) {
      rmSync(testDir, { recursive: true, force: true })
    }
  })

  it('✅ HANDLES: 100 concurrent state saves', async () => {
    // ARRANGE: Create 100 workflows
    const ability: Ability = {
      name: 'test-ability',
      version: '1.0.0',
      description: 'Test',
      triggers: [],
      workflow: {
        steps: [
          { name: 'step1', type: 'handler', handler: 'test.ts' }
        ]
      }
    }

    const workflows = Array.from({ length: 100 }, (_, i) => 
      stateMachine.initialize(ability, `session-${i}`)
    )

    // ACT: Save all workflows concurrently
    const savePromises = workflows.map(w => stateMachine.saveState(w.workflowId))
    
    // ASSERT: All saves complete without errors
    await assert.doesNotReject(
      async () => Promise.all(savePromises),
      'Should handle 100 concurrent saves without race conditions'
    )

    // ASSERT: All files exist
    for (const workflow of workflows) {
      const filePath = join(testDir, `${workflow.workflowId}.json`)
      assert.ok(existsSync(filePath), `State file should exist for ${workflow.workflowId}`)
    }
  })

  it('✅ HANDLES: 10 concurrent directory creations', async () => {
    // ARRANGE: Create 10 state machines with same directory
    const stateMachines = Array.from({ length: 10 }, () => 
      new WorkflowStateMachine(testDir)
    )

    const ability: Ability = {
      name: 'test-ability',
      version: '1.0.0',
      description: 'Test',
      triggers: [],
      workflow: {
        steps: [
          { name: 'step1', type: 'handler', handler: 'test.ts' }
        ]
      }
    }

    // ACT: Initialize and save workflows concurrently
    const savePromises = stateMachines.map((sm, i) => {
      const state = sm.initialize(ability, `session-${i}`)
      return sm.saveState(state.workflowId)
    })

    // ASSERT: All saves complete without errors
    await assert.doesNotReject(
      async () => Promise.all(savePromises),
      'Should handle concurrent directory creation without race conditions'
    )
  })
})
