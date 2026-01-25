/**
 * Prompt Utilities
 * Wrapper around prompts library for consistent UX
 */

import prompts from 'prompts'

export async function confirm(message: string, initial = true): Promise<boolean> {
  const response = await prompts({
    type: 'confirm',
    name: 'value',
    message,
    initial
  })
  
  return response.value ?? false
}

export async function select<T extends string>(
  message: string,
  choices: Array<{ title: string; value: T; description?: string }>
): Promise<T | undefined> {
  const response = await prompts({
    type: 'select',
    name: 'value',
    message,
    choices
  })
  
  return response.value
}

export async function multiselect<T extends string>(
  message: string,
  choices: Array<{ title: string; value: T; selected?: boolean; description?: string }>
): Promise<T[]> {
  const response = await prompts({
    type: 'multiselect',
    name: 'value',
    message,
    choices,
    hint: '- Space to select. Return to submit'
  })
  
  return response.value ?? []
}

export async function text(message: string, initial?: string, validate?: (value: string) => boolean | string): Promise<string | undefined> {
  const response = await prompts({
    type: 'text',
    name: 'value',
    message,
    initial,
    validate
  })
  
  return response.value
}

export async function autocomplete<T extends string>(
  message: string,
  choices: Array<{ title: string; value: T; description?: string }>
): Promise<T | undefined> {
  const response = await prompts({
    type: 'autocomplete',
    name: 'value',
    message,
    choices
  })
  
  return response.value
}
