export async function execute(context: any) {
  await new Promise(resolve => setTimeout(resolve, 10000))
  return { success: true }
}
