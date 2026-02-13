import { describe, it, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert'
import { WorkflowOrchestrator } from '../orchestrator.js'
import { join } from 'path'
import { existsSync, mkdirSync, rmSync, writeFileSync, readFileSync } from 'fs'
import type { Ability } from '@ability-control/shared'

describe('Rollback Execution', () => {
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

  it('✅ SUCCESS: Rollback executes steps in reverse order', async () => {
    // ARRANGE: Create workflow with 3 steps, step 3 fails
    const handlersDir = join(testDir, 'handlers')
    mkdirSync(handlersDir, { recursive: true })
    
    // Track rollback order
    const orderFile = join(testDir, 'rollback-order.json')
    
    // Step 1: Success
    writeFileSync(
      join(handlersDir, 'step1.ts'),
      'export async function execute(context) { return { success: true, data: "step1" } }'
    )
    
    // Step 2: Success
    writeFileSync(
      join(handlersDir, 'step2.ts'),
      'export async function execute(context) { return { success: true, data: "step2" } }'
    )
    
    // Step 3: Fails
    writeFileSync(
      join(handlersDir, 'step3.ts'),
      'export async function execute(context) { throw new Error("Step 3 failed") }'
    )
    
    // Rollback handlers that track order
    writeFileSync(
      join(handlersDir, 'rollback1.ts'),
      `
      const fs = require('fs');
      export async function execute(context) {
        const orderFile = '${orderFile}';
        const order = fs.existsSync(orderFile) ? JSON.parse(fs.readFileSync(orderFile, 'utf-8')) : [];
        order.push('rollback-step1');
        fs.writeFileSync(orderFile, JSON.stringify(order));
        return { success: true, rolledBack: true };
      }
      `
    )
    
    writeFileSync(
      join(handlersDir, 'rollback2.ts'),
      `
      const fs = require('fs');
      export async function execute(context) {
        const orderFile = '${orderFile}';
        const order = fs.existsSync(orderFile) ? JSON.parse(fs.readFileSync(orderFile, 'utf-8')) : [];
        order.push('rollback-step2');
        fs.writeFileSync(orderFile, JSON.stringify(order));
        return { success: true, rolledBack: true };
      }
      `
    )

    const ability: Ability = {
      name: 'rollback-order-test',
      version: '1.0.0',
      description: 'Test rollback order',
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
              action: 'rollback',
              rollbackHandler: 'handlers/rollback2.ts'
            }
          },
          {
            name: 'step3',
            type: 'handler',
            handler: 'handlers/step3.ts',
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

    // ASSERT: Workflow fails
    assert.strictEqual(result.status, 'failed', 'Workflow should fail')
    
    // ASSERT: Rollback executes in reverse order (step2 before step1)
    if (existsSync(orderFile)) {
      const order = JSON.parse(readFileSync(orderFile, 'utf-8'))
      assert.strictEqual(order.length, 2, 'Should have 2 rollback executions')
      assert.strictEqual(order[0], 'rollback-step2', 'Step 2 should rollback first')
      assert.strictEqual(order[1], 'rollback-step1', 'Step 1 should rollback second')
    } else {
      assert.fail('Rollback order file should exist')
    }
  })

  it('✅ SUCCESS: Rollback continues even if one step fails', async () => {
    // ARRANGE: Create workflow where rollback handler fails
    const handlersDir = join(testDir, 'handlers')
    mkdirSync(handlersDir, { recursive: true })
    
    const orderFile = join(testDir, 'rollback-order.json')
    
    // Step 1: Success
    writeFileSync(
      join(handlersDir, 'step1.ts'),
      'export async function execute(context) { return { success: true, data: "step1" } }'
    )
    
    // Step 2: Success
    writeFileSync(
      join(handlersDir, 'step2.ts'),
      'export async function execute(context) { return { success: true, data: "step2" } }'
    )
    
    // Step 3: Fails
    writeFileSync(
      join(handlersDir, 'step3.ts'),
      'export async function execute(context) { throw new Error("Step 3 failed") }'
    )
    
    // Rollback 1: Success
    writeFileSync(
      join(handlersDir, 'rollback1.ts'),
      `
      const fs = require('fs');
      export async function execute(context) {
        const orderFile = '${orderFile}';
        const order = fs.existsSync(orderFile) ? JSON.parse(fs.readFileSync(orderFile, 'utf-8')) : [];
        order.push('rollback-step1-success');
        fs.writeFileSync(orderFile, JSON.stringify(order));
        return { success: true, rolledBack: true };
      }
      `
    )
    
    // Rollback 2: Fails
    writeFileSync(
      join(handlersDir, 'rollback2.ts'),
      `
      const fs = require('fs');
      export async function execute(context) {
        const orderFile = '${orderFile}';
        const order = fs.existsSync(orderFile) ? JSON.parse(fs.readFileSync(orderFile, 'utf-8')) : [];
        order.push('rollback-step2-failed');
        fs.writeFileSync(orderFile, JSON.stringify(order));
        throw new Error('Rollback failed');
      }
      `
    )

    const ability: Ability = {
      name: 'rollback-failure-test',
      version: '1.0.0',
      description: 'Test rollback continues on failure',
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
              action: 'rollback',
              rollbackHandler: 'handlers/rollback2.ts'
            }
          },
          {
            name: 'step3',
            type: 'handler',
            handler: 'handlers/step3.ts',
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

    // ASSERT: Workflow fails
    assert.strictEqual(result.status, 'failed', 'Workflow should fail')
    
    // ASSERT: Both rollback handlers execute (even though step2 rollback fails)
    if (existsSync(orderFile)) {
      const order = JSON.parse(readFileSync(orderFile, 'utf-8'))
      assert.ok(order.includes('rollback-step2-failed'), 'Step 2 rollback should execute')
      assert.ok(order.includes('rollback-step1-success'), 'Step 1 rollback should execute even after step 2 rollback fails')
    } else {
      assert.fail('Rollback order file should exist')
    }
  })

  it('✅ SUCCESS: Rollback receives step output as params', async () => {
    // ARRANGE: Create workflow where rollback receives step output
    const handlersDir = join(testDir, 'handlers')
    mkdirSync(handlersDir, { recursive: true })
    
    const paramsFile = join(testDir, 'rollback-params.json')
    
    // Step 1: Returns data
    writeFileSync(
      join(handlersDir, 'step1.ts'),
      'export async function execute(context) { return { success: true, userId: 123, userName: "test" } }'
    )
    
    // Step 2: Fails
    writeFileSync(
      join(handlersDir, 'step2.ts'),
      'export async function execute(context) { throw new Error("Step 2 failed") }'
    )
    
    // Rollback 1: Receives step output as params
    writeFileSync(
      join(handlersDir, 'rollback1.ts'),
      `
      const fs = require('fs');
      export async function execute(context) {
        const paramsFile = '${paramsFile}';
        // Save params received by rollback handler
        fs.writeFileSync(paramsFile, JSON.stringify(context.params));
        return { success: true, rolledBack: true };
      }
      `
    )

    const ability: Ability = {
      name: 'rollback-params-test',
      version: '1.0.0',
      description: 'Test rollback receives params',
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

    // ASSERT: Workflow fails
    assert.strictEqual(result.status, 'failed', 'Workflow should fail')
    
    // ASSERT: Rollback handler receives step output as params
    if (existsSync(paramsFile)) {
      const params = JSON.parse(readFileSync(paramsFile, 'utf-8'))
      assert.ok(params.userId !== undefined || params.userName !== undefined, 
        'Rollback should receive step output as params')
    } else {
      assert.fail('Rollback params file should exist')
    }
  })
})
