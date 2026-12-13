import type { Reroute } from '@sveltejs/kit/hooks'
import { reroute as prophecy_reroute } from 'virtual:prophecy/runtime'

export const reroute: Reroute = prophecy_reroute
