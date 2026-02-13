import type { HandlerContext } from '@ability-control/shared'

/**
 * Test handler for step 2
 */
export async function execute(context: HandlerContext) {
  const { logger, progress, step } = context
  
  logger.info('Executing test step 2...')
  
  await progress.update({ 
    step: step?.name || 'step-2',
    status: 'in_progress',
    message: 'Step 2 in progress...', 
    percentage: 50 
  })
  
  // Simulate work
  await new Promise(resolve => setTimeout(resolve, 1000))
  
  await progress.update({ 
    step: step?.name || 'step-2',
    status: 'completed',
    message: 'Step 2 complete', 
    percentage: 100 
  })
  
  logger.info('Test step 2 completed successfully')
  
  return { 
    success: true,
    message: 'Step 2 executed',
    timestamp: Date.now()
  }
}
