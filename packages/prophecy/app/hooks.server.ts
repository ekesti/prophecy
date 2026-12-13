import type { Handle } from '@sveltejs/kit/hooks'
import { handle as prophecy_handle } from 'virtual:prophecy/server'

export const handle: Handle = prophecy_handle
