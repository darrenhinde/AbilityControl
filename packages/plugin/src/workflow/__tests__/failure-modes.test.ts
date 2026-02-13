import { describe, it, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert'
import { HandlerExecutor } from '../handler-executor.js'
import { WorkflowOrchestrator } from '../orchestrator.js'
import { join } from 'path'
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'fs'
import type { Ability, WorkflowStep } from '@ability-control/shared'

describe('Graceful Failures: Handler Loading', () => {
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

  it('❌ FAILS GRACEFULLY: Handler file not found', async () => {
    // ARRANGE: Reference non-existent handler
    // EXPECTED: Throws clear error message with file path
    // VALIDATES: System provides helpful error for missing handlers

    await assert.rejects(
      async () => executor.loadHandler('handlers/non-existent.ts'),
      /Handler not found/,
      'Should provide clear error when handler file does not exist'
    )
  })

  it('❌ FAILS GRACEFULLY: Handler missing execute function', async () => {
    // ARRANGE: Create handler without execute function
    const handlersDir = join(testDir, 'handlers')
    mkdirSync(handlersDir, { recursive: true })
    const handlerPath = join(handlersDir, 'invalid-handler.ts')
    writeFileSync(handlerPath, 'export async function run(context) { return { success: true } }')

    // ACT & ASSERT: Loading handler should fail with clear message
    await assert.rejects(
      async () => executor.loadHandler('handlers/invalid-handler.ts'),
      /must export an 'execute' function/,
      'Should provide clear error when handler is missing execute function'
    )
  })

  it('❌ FAILS GRACEFULLY: Handler execution timeout', async () => {
    // ARRANGE: Create slow handler that takes 10 seconds
    const handlersDir = join(testDir, 'handlers')
    mkdirSync(handlersDir, { recursive: true })
    const handlerPath = join(handlersDir, 'slow-handler.ts')
    writeFileSync(
      handlerPath,
      'export async function execute(context) { await new Promise(resolve => setTimeout(resolve, 10000)); return { success: true } }'
    )

    const step: WorkflowStep = {
      name: 'slow-step',
      type: 'handler',
      handler: 'handlers/slow-handler.ts',
      timeout: 1000 // 1 second timeout
    }

    const context = {
      ability: {
        name: 'test',
        version: '1.0.0',
        description: 'Test',
        triggers: []
      },
      params: {},
      client: {},
      logger: {
        info: () => {},
        warn: () => {},
        error: () => {},
        debug: () => {}
      },
      workflow: null as any,
      progress: {
        update: async () => {}
      },
      step
    }

    // ACT: Execute handler with short timeout
    const result = await executor.execute(step, context)

    // ASSERT: Handler times out gracefully
    assert.strictEqual(result.success, false, 'Handler should fail due to timeout')
    assert.ok(result.error?.includes('timed out'), 'Error should mention timeout')
  })
})

describe('Graceful Failures: Workflow Execution', () => {
  let orchestrator: WorkflowOrchestrator
  let testDir: string

  beforeEach(() => {
    testDir = join(process.cwd(), '.tmp', 'test-workflows')
    if (!existsSync(testDir)) {
      mkdirSync(testDir, { recursive: true })
    }
    orchestrator = new WorkflowOrchestrator()
  })

  afterEach(() => {
    if (existsSync(testDir)) {
      rmSync(testDir, { recursive: true, force: true })
    }
  })

  it('❌ FAILS GRACEFULLY: Step failure with stop action', async () => {
    // ARRANGE: Create workflow with failing step that stops on failure
    const handlersDir = join(testDir, 'handlers')
    mkdirSync(handlersDir, { recursive: true })
    
    const failingHandlerPath = join(handlersDir, 'failing-handler.ts')
    writeFileSync(
      failingHandlerPath,
      'export async function execute(context) { throw new Error("Intentional failure") }'
    )

    const ability: Ability = {
      name: 'test-workflow',
      version: '1.0.0',
      description: 'Test workflow with failing step',
      triggers: [],
      workflow: {
        steps: [
          {
            name: 'failing-step',
            type: 'handler',
            handler: 'handlers/failing-handler.ts',
            on_failure: {
              action: 'stop'
            }
          },
          {
            name: 'should-not-execute',
            type: 'handler',
            handler: 'handlers/valid-handler.ts'
          }
        ]
      }
    }

    const logger = {
      info: () => {},
      warn: () => {},
      error: () => {}
    }

    // ACT: Execute workflow
    const result = await orchestrator.startWorkflow(ability, 'test-session', {}, {}, logger)

    // ASSERT: Workflow stops gracefully
    assert.strictEqual(result.status, 'failed', 'Workflow should be marked as failed')
    assert.strictEqual(result.failedSteps.length, 1, 'Should have one failed step')
    assert.strictEqual(result.completedSteps.length, 0, 'Should have no completed steps')
    assert.ok(result.error, 'Should have error message')
  })

  it('❌ FAILS GRACEFULLY: Step failure with rollback action', async () => {
    // ARRANGE: Create workflow with rollback on failure
    const handlersDir = join(testDir, 'handlers')
    mkdirSync(handlersDir, { recursive: true })
    
    const successHandlerPath = join(handlersDir, 'success-handler.ts')
    writeFileSync(
      successHandlerPath,
      'export async function execute(context) { return { success: true, data: "completed" } }'
    )

    const failingHandlerPath = join(handlersDir, 'failing-handler.ts')
    writeFileSync(
      failingHandlerPath,
      'export async function execute(context) { throw new Error("Intentional failure") }'
    )

    const rollbackHandlerPath = join(handlersDir, 'rollback-handler.ts')
    writeFileSync(
      rollbackHandlerPath,
      'export async function execute(context) { return { success: true, rolledBack: true } }'
    )

    const ability: Ability = {
      name: 'test-workflow',
      version: '1.0.0',
      description: 'Test workflow with rollback',
      triggers: [],
      workflow: {
        steps: [
          {
            name: 'step1',
            type: 'handler',
            handler: 'handlers/success-handler.ts',
            on_failure: {
              action: 'rollback',
              rollbackHandler: 'handlers/rollback-handler.ts'
            }
          },
          {
            name: 'step2',
            type: 'handler',
            handler: 'handlers/failing-handler.ts',
            on_failure: {
              action: 'rollback',
              rollbackHandler: 'handlers/rollback-handler.ts'
            }
          }
        ]
      }
    }

    const logger = {
      info: () => {},
      warn: () => {},
      error: () => {}
    }

    // ACT: Execute workflow
    const result = await orchestrator.startWorkflow(ability, 'test-session', {}, {}, logger)

    // ASSERT: Workflow fails gracefully with rollback
    assert.strictEqual(result.status, 'failed', 'Workflow should be marked as failed')
    assert.strictEqual(result.failedSteps.length, 1, 'Should have one failed step')
    assert.ok(result.error, 'Should have error message')
  })

  it('❌ FAILS GRACEFULLY: Workflow global timeout', async () => {
    // ARRANGE: Create workflow with short global timeout
    const handlersDir = join(testDir, 'handlers')
    mkdirSync(handlersDir, { recursive: true })
    
    const slowHandlerPath = join(handlersDir, 'slow-handler.ts')
    writeFileSync(
      slowHandlerPath,
      'export async function execute(context) { await new Promise(resolve => setTimeout(resolve, 10000)); return { success: true } }'
    )

    const ability: Ability = {
      name: 'test-workflow',
      version: '1.0.0',
      description: 'Test workflow with timeout',
      triggers: [],
      workflow: {
        timeout: 1000, // 1 second global timeout
        steps: [
          {
            name: 'slow-step',
            type: 'handler',
            handler: 'handlers/slow-handler.ts'
          }
        ]
      }
    }

    const logger = {
      info: () => {},
      warn: () => {},
      error: () => {}
    }

    // ACT: Execute workflow
    const result = await orchestrator.startWorkflow(ability, 'test-session', {}, {}, logger)

    // ASSERT: Workflow times out gracefully
    assert.strictEqual(result.status, 'failed', 'Workflow should be marked as failed')
    assert.ok(result.error?.includes('timed out'), 'Error should mention timeout')
  })

  it('❌ FAILS GRACEFULLY: Invalid workflow ID format', () => {
    // ARRANGE: Get state machine from orchestrator
    const stateMachine = orchestrator.getStateMachine()

    // ACT & ASSERT: Attempt to get state with invalid ID
    assert.throws(
      () => {
        // Try to save state with invalid ID
        const invalidId = '../../../etc/passwd'
        stateMachine.getState(invalidId)
      },
      'Should handle invalid workflow ID gracefully'
    )
  })
})
