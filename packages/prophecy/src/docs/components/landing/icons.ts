/**
 * The icons a landing block can name in TOML (`icon = "layers"`): a curated
 * set of Lucide icons, imported one by one so a page ships only this set.
 * Unknown names draw no icon.
 */
import Accessibility from '@lucide/svelte/icons/accessibility'
import AppWindow from '@lucide/svelte/icons/app-window'
import Bell from '@lucide/svelte/icons/bell'
import Blocks from '@lucide/svelte/icons/blocks'
import BookOpen from '@lucide/svelte/icons/book-open'
import Bot from '@lucide/svelte/icons/bot'
import Boxes from '@lucide/svelte/icons/boxes'
import Bug from '@lucide/svelte/icons/bug'
import CodeXml from '@lucide/svelte/icons/code-xml'
import Cpu from '@lucide/svelte/icons/cpu'
import FlaskConical from '@lucide/svelte/icons/flask-conical'
import FolderOpen from '@lucide/svelte/icons/folder-open'
import Gauge from '@lucide/svelte/icons/gauge'
import Globe from '@lucide/svelte/icons/globe'
import Image from '@lucide/svelte/icons/image'
import KeyRound from '@lucide/svelte/icons/key-round'
import Keyboard from '@lucide/svelte/icons/keyboard'
import Languages from '@lucide/svelte/icons/languages'
import Layers from '@lucide/svelte/icons/layers'
import LayoutGrid from '@lucide/svelte/icons/layout-grid'
import Menu from '@lucide/svelte/icons/menu'
import Monitor from '@lucide/svelte/icons/monitor'
import MousePointerClick from '@lucide/svelte/icons/mouse-pointer-click'
import Move from '@lucide/svelte/icons/move'
import Package from '@lucide/svelte/icons/package'
import Palette from '@lucide/svelte/icons/palette'
import PanelsTopLeft from '@lucide/svelte/icons/panels-top-left'
import Puzzle from '@lucide/svelte/icons/puzzle'
import RefreshCw from '@lucide/svelte/icons/refresh-cw'
import Rocket from '@lucide/svelte/icons/rocket'
import Scroll from '@lucide/svelte/icons/scroll'
import Settings from '@lucide/svelte/icons/settings'
import ShieldCheck from '@lucide/svelte/icons/shield-check'
import Sparkles from '@lucide/svelte/icons/sparkles'
import Terminal from '@lucide/svelte/icons/terminal'
import Timer from '@lucide/svelte/icons/timer'
import Type from '@lucide/svelte/icons/type'
import WandSparkles from '@lucide/svelte/icons/wand-sparkles'
import Zap from '@lucide/svelte/icons/zap'
import type { Component } from 'svelte'

export type LandingIcon = Component<{
  'size'?: number | string
  'strokeWidth'?: number | string
  'aria-hidden'?: boolean | 'true' | 'false'
  'class'?: string
}>

const ICONS: Readonly<Record<string, LandingIcon>> = {
  'accessibility': Accessibility,
  'app-window': AppWindow,
  'bell': Bell,
  'blocks': Blocks,
  'book-open': BookOpen,
  'bot': Bot,
  'boxes': Boxes,
  'bug': Bug,
  'code': CodeXml,
  'cpu': Cpu,
  'flask': FlaskConical,
  'folder': FolderOpen,
  'gauge': Gauge,
  'globe': Globe,
  'image': Image,
  'key': KeyRound,
  'keyboard': Keyboard,
  'languages': Languages,
  'layers': Layers,
  'layout': LayoutGrid,
  'menu': Menu,
  'monitor': Monitor,
  'pointer': MousePointerClick,
  'move': Move,
  'package': Package,
  'palette': Palette,
  'panels': PanelsTopLeft,
  'puzzle': Puzzle,
  'reload': RefreshCw,
  'rocket': Rocket,
  'scroll': Scroll,
  'settings': Settings,
  'shield': ShieldCheck,
  'sparkles': Sparkles,
  'terminal': Terminal,
  'timer': Timer,
  'type': Type,
  'wand': WandSparkles,
  'zap': Zap,
}

export function landing_icon(
  name: string | undefined,
): LandingIcon | undefined {
  return name ? ICONS[name] : undefined
}
