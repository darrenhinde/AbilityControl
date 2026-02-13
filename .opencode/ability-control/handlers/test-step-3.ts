import type { HandlerContext } from '@ability-control/shared'

/**
 * Test handler for step 3
 */
export async function execute(context: HandlerContext) {
  const { logger, progress, step } = context
  
  logger.info('Executing test step 3...')
  
  await progress.update({ 
    step: step?.name || 'step-3',
    status: 'in_progress',
    message: 'Step 3 in progress...', 
    percentage: 50 
  })
  
  // Simulate work
  await new Promise(resolve => setTimeout(resolve, 1000))
  
  await progress.update({ 
    step: step?.name || 'step-3',
    status: 'completed',
    message: 'Step 3 complete', 
    percentage: 100 
  })
  
  logger.info('Test step 3 completed successfully')
  
  return { 
    success: true,
    message: 'Step 3 executed - workflow complete!',
    timestamp: Date.now()
  }
}
