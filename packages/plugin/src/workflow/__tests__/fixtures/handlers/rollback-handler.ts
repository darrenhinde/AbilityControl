export async function execute(context: any) {
  const { logger, step } = context
  logger.info(`Rolling back step: ${step.name}`)
  return { success: true, rolledBack: true }
}
