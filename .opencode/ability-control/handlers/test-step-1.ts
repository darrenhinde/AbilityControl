import type { HandlerContext } from '@ability-control/shared'

/**
 * Test handler for step 1
 */
export async function execute(context: HandlerContext) {
  const { logger, progress, step } = context
  
  logger.info('Executing test step 1...')
  
  await progress.update({ 
    step: step?.name || 'step-1',
    status: 'in_progress',
    message: 'Step 1 in progress...', 
    percentage: 50 
  })
  
  // Simulate work
  await new Promise(resolve => setTimeout(resolve, 1000))
  
  await progress.update({ 
    step: step?.name || 'step-1',
    status: 'completed',
    message: 'Step 1 complete', 
    percentage: 100 
  })
  
  logger.info('Test step 1 completed successfully')
  
  return { 
    success: true,
    message: 'Step 1 executed',
    timestamp: Date.now()
  }
}
