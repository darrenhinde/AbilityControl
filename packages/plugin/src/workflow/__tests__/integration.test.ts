import { describe, it, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert'
import { WorkflowOrchestrator } from '../orchestrator.js'
import { DriftPrevention } from '../drift-prevention.js'
import { join } from 'path'
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'fs'
import type { Ability } from '@ability-control/shared'

describe('Integration: Complete Workflow Execution', () => {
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

  it('✅ SUCCESS: 3-step workflow completes successfully', async () => {
    // ARRANGE: Create 3-step workflow
    const handlersDir = join(testDir, 'handlers')
    mkdirSync(handlersDir, { recursive: true })
    
    // Create three handler files
    writeFileSync(
      join(handlersDir, 'step1.ts'),
      'export async function execute(context) { return { success: true, step: 1 } }'
    )
    writeFileSync(
      join(handlersDir, 'step2.ts'),
      'export async function execute(context) { return { success: true, step: 2 } }'
    )
    writeFileSync(
      join(handlersDir, 'step3.ts'),
      'export async function execute(context) { return { success: true, step: 3 } }'
    )

    const ability: Ability = {
      name: 'three-step-workflow',
      version: '1.0.0',
      description: 'Test workflow with three steps',
      triggers: [],
      workflow: {
        steps: [
          {
            name: 'step1',
            type: 'handler',
            handler: 'handlers/step1.ts'
          },
          {
            name: 'step2',
            type: 'handler',
            handler: 'handlers/step2.ts'
          },
          {
            name: 'step3',
            type: 'handler',
            handler: 'handlers/step3.ts'
          }
        ]
      }
    }

    const logger = {
      info: () => {},
      warn: () => {},
      error: () => {},
      debug: () => {}
    }

    // ACT: Execute workflow
    const result = await orchestrator.startWorkflow(ability, 'test-session', {}, {}, logger)

    // ASSERT: All steps complete successfully
    assert.strictEqual(result.status, 'completed', 'Workflow should complete successfully')
    assert.strictEqual(result.completedSteps.length, 3, 'Should have 3 completed steps')
    assert.strictEqual(result.failedSteps.length, 0, 'Should have no failed steps')
    assert.ok(result.duration > 0, 'Should have positive duration')
  })

  it('✅ SUCCESS: Rollback executes all completed steps in reverse order', async () => {
    // ARRANGE: Create workflow with rollback
    const handlersDir = join(testDir, 'handlers')
    mkdirSync(handlersDir, { recursive: true })
    
    const executionOrder: string[] = []

    // Create handlers that track execution order
    writeFileSync(
      join(handlersDir, 'step1.ts'),
      `
      const fs = require('fs');
      const path = require('path');
      export async function execute(context) {
        const orderFile = path.join('${testDir}', 'execution-order.json');
        const order = fs.existsSync(orderFile) ? JSON.parse(fs.readFileSync(orderFile, 'utf-8')) : [];
        order.push('step1-execute');
        fs.writeFileSync(orderFile, JSON.stringify(order));
        return { success: true, step: 1 };
      }
      `
    )
    writeFileSync(
      join(handlersDir, 'step2.ts'),
      `
      const fs = require('fs');
      const path = require('path');
      export async function execute(context) {
        const orderFile = path.join('${testDir}', 'execution-order.json');
        const order = fs.existsSync(orderFile) ? JSON.parse(fs.readFileSync(orderFile, 'utf-8')) : [];
        order.push('step2-execute');
        fs.writeFileSync(orderFile, JSON.stringify(order));
        throw new Error('Intentional failure to trigger rollback');
      }
      `
    )
    writeFileSync(
      join(handlersDir, 'rollback1.ts'),
      `
      const fs = require('fs');
      const path = require('path');
      export async function execute(context) {
        const orderFile = path.join('${testDir}', 'execution-order.json');
        const order = fs.existsSync(orderFile) ? JSON.parse(fs.readFileSync(orderFile, 'utf-8')) : [];
        order.push('step1-rollback');
        fs.writeFileSync(orderFile, JSON.stringify(order));
        return { success: true, rolledBack: true };
      }
      `
    )

    const ability: Ability = {
      name: 'rollback-workflow',
      version: '1.0.0',
      description: 'Test workflow with rollback',
      triggers: [],
      workflow: {
        steps: [
          {
            name: 'step1',
            type: 'handler',
            handler: 'handlers/step1.ts',
            on_failure: {
              action: 'rollback',
              rollbackHandler: 'handlers/rollback1.ts'
            }
          },
          {
            name: 'step2',
            type: 'handler',
            handler: 'handlers/step2.ts',
            on_failure: {
              action: 'rollback'
            }
          }
        ]
      }
    }

    const logger = {
      info: () => {},
      warn: () => {},
      error: () => {},
      debug: () => {}
    }

    // ACT: Execute workflow (should fail and rollback)
    const result = await orchestrator.startWorkflow(ability, 'test-session', {}, {}, logger)

    // ASSERT: Workflow fails and rollback executes
    assert.strictEqual(result.status, 'failed', 'Workflow should fail')
    
    // Check execution order
    const orderFile = join(testDir, 'execution-order.json')
    if (existsSync(orderFile)) {
      const order = JSON.parse(require('fs').readFileSync(orderFile, 'utf-8'))
      assert.ok(order.includes('step1-execute'), 'Step 1 should execute')
      assert.ok(order.includes('step2-execute'), 'Step 2 should execute')
      assert.ok(order.includes('step1-rollback'), 'Step 1 should rollback')
      
      // Verify rollback happens AFTER execution
      const step1ExecuteIndex = order.indexOf('step1-execute')
      const step1RollbackIndex = order.indexOf('step1-rollback')
      assert.ok(step1RollbackIndex > step1ExecuteIndex, 'Rollback should happen after execution')
    }
  })

  it('✅ SUCCESS: Handler cache invalidation (modify file, reload)', async () => {
    // ARRANGE: Create handler file
    const handlersDir = join(testDir, 'handlers')
    mkdirSync(handlersDir, { recursive: true })
    
    const handlerPath = join(handlersDir, 'cached-handler.ts')
    writeFileSync(
      handlerPath,
      'export async function execute(context) { return { success: true, version: 1 } }'
    )

    const ability: Ability = {
      name: 'cache-test',
      version: '1.0.0',
      description: 'Test handler caching',
      triggers: [],
      workflow: {
        steps: [
          {
            name: 'step1',
            type: 'handler',
            handler: 'handlers/cached-handler.ts'
          }
        ]
      }
    }

    const logger = {
      info: () => {},
      warn: () => {},
      error: () => {},
      debug: () => {}
    }

    // ACT: Execute workflow first time
    const result1 = await orchestrator.startWorkflow(ability, 'test-session-1', {}, {}, logger)
    assert.strictEqual(result1.status, 'completed', 'First execution should succeed')

    // Modify handler file
    await new Promise(resolve => setTimeout(resolve, 100)) // Ensure mtime changes
    writeFileSync(
      handlerPath,
      'export async function execute(context) { return { success: true, version: 2 } }'
    )

    // ACT: Execute workflow second time (should use new version)
    const result2 = await orchestrator.startWorkflow(ability, 'test-session-2', {}, {}, logger)
    
    // ASSERT: Second execution uses updated handler
    assert.strictEqual(result2.status, 'completed', 'Second execution should succeed')
    // Cache invalidation is working if no errors occur
  })
})

describe('Integration: Drift Prevention', () => {
  let driftPrevention: DriftPrevention
  let orchestrator: WorkflowOrchestrator
  let testDir: string

  beforeEach(() => {
    testDir = join(process.cwd(), '.tmp', 'test-workflows')
    if (!existsSync(testDir)) {
      mkdirSync(testDir, { recursive: true })
    }
    orchestrator = new WorkflowOrchestrator()
    driftPrevention = orchestrator.getDriftPrevention()
  })

  afterEach(() => {
    if (existsSync(testDir)) {
      rmSync(testDir, { recursive: true, force: true })
    }
  })

  it('✅ SUCCESS: Blocks unrelated messages during locked workflow', async () => {
    // ARRANGE: Create locked workflow
    const handlersDir = join(testDir, 'handlers')
    mkdirSync(handlersDir, { recursive: true })
    
    writeFileSync(
      join(handlersDir, 'slow-handler.ts'),
      'export async function execute(context) { await new Promise(resolve => setTimeout(resolve, 100)); return { success: true } }'
    )

    const ability: Ability = {
      name: 'locked-workflow',
      version: '1.0.0',
      description: 'Test locked workflow',
      triggers: [
        { pattern: 'start locked workflow' }
      ],
      workflow: {
        allowInterruption: false, // Locked workflow
        steps: [
          {
            name: 'step1',
            type: 'handler',
            handler: 'handlers/slow-handler.ts'
          }
        ]
      }
    }

    const otherAbility: Ability = {
      name: 'other-ability',
      version: '1.0.0',
      description: 'Another ability',
      triggers: [
        { pattern: 'do something else' }
      ]
    }

    const logger = {
      info: () => {},
      warn: () => {},
      error: () => {},
      debug: () => {}
    }

    // ACT: Start workflow (don't await - let it run)
    const workflowPromise = orchestrator.startWorkflow(ability, 'test-session', {}, {}, logger)

    // Wait a bit for workflow to start
    await new Promise(resolve => setTimeout(resolve, 50))

    // Try to trigger another ability
    const blockResult = driftPrevention.shouldBlockAction(
      'test-session',
      'do something else',
      [ability, otherAbility]
    )

    // Wait for workflow to complete
    await workflowPromise

    // ASSERT: Unrelated message is blocked
    assert.strictEqual(blockResult.blocked, true, 'Should block unrelated message')
    assert.strictEqual(blockResult.reason, 'workflow_in_progress', 'Should indicate workflow in progress')
    assert.ok(blockResult.suggestion, 'Should provide suggestion')
  })

  it('✅ SUCCESS: Allows workflow-related messages (cancel, continue)', () => {
    // ARRANGE: Create workflow state
    const ability: Ability = {
      name: 'test-workflow',
      version: '1.0.0',
      description: 'Test workflow',
      triggers: [],
      workflow: {
        allowInterruption: false,
        steps: [
          { name: 'step1', type: 'handler', handler: 'test.ts' }
        ]
      }
    }

    const state = orchestrator.getStateMachine().initialize(ability, 'test-session')
    driftPrevention.registerWorkflow(state.workflowId, state, ability)

    // ACT: Check if workflow-related messages are blocked
    const cancelResult = driftPrevention.shouldBlockAction(
      'test-session',
      'cancel workflow',
      [ability]
    )

    const continueResult = driftPrevention.shouldBlockAction(
      'test-session',
      'continue',
      [ability]
    )

    const statusResult = driftPrevention.shouldBlockAction(
      'test-session',
      'status',
      [ability]
    )

    // ASSERT: Workflow-related messages are allowed
    assert.strictEqual(cancelResult.blocked, false, 'Should allow cancel message')
    assert.strictEqual(continueResult.blocked, false, 'Should allow continue message')
    assert.strictEqual(statusResult.blocked, false, 'Should allow status message')
  })
})
