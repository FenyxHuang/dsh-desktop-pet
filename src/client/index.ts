/**
 * Desktop-pet plugin, browser half: one official-whale widget in the shell
 * overlay. The plugin mounts its own petStatus Remote contribution, then a
 * controller polls it for the current session and publishes each snapshot
 * into a store bound to the widget through the `hooks` compartment; the
 * widget itself owns no subscription machinery.
 * @module dsh-desktop-pet/client
 */

import type { Context as ClientContext } from '@deepseek-ai/cordis'
import type { SessionId } from '@deepseek-ai/dsh-session/types'
// Type-only: pulls the Remote service Context merge (ctx.remote).
import type {} from '@deepseek-ai/dsh-api-gateway/client'
// Type-only: pulls the sessions service Context merge (ctx.sessions).
import type {} from '@deepseek-ai/dsh-api-session-controller/client'
// Type-only: pulls the slots registry Context merge (ctx.slots).
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
// Type-only: declares the `mainView` session reference source.
import type {} from '@deepseek-ai/dsh-client-ui-session/client'
// Type-only: pulls the locale plugin's Context merge (ctx.locale).
import type {} from '@deepseek-ai/dsh-client-locale/client'
// Type-only: pulls the ui-layout SlotMap merge (the shell.overlay entry).
import type {} from '@deepseek-ai/dsh-client-ui-layout/client'
// The generated petStatus Remote contribution: mounted by this plugin and
// type-merged into the Client Remote namespace below.
import petStatusRemote from 'dsh-desktop-pet/remote'
import type {} from 'dsh-desktop-pet/remote'
import { Pet, type PetInjected } from './Pet.tsx'
import { PetController } from './controller.ts'
import { en, zh, type PetKey } from './locales.ts'

export { Pet } from './Pet.tsx'
export type { PetInjected, PetProps } from './Pet.tsx'
export { PetController } from './controller.ts'
export type { PetStatusRemote } from './controller.ts'
export type { PetKey } from './locales.ts'

declare module '@deepseek-ai/dsh-client-ui-slots' {
  interface LocaleNamespaceMap {
    /** The desktop-pet widget's copy. */
    pet: PetKey
  }
}

/** Dictionary namespace owned by this plugin. */
const NS = 'pet'

/** Required services: the slot registry, the Remote service, the session list, and copy. */
export const inject = ['slots', 'remote', 'sessions', 'locale']

/** One snapshot poll per second keeps the widget near-live without host churn. */
const POLL_INTERVAL_MS = 1000

/**
 * Read the session retained by the main view; fall back to the first listed session.
 * @param ctx - client root context.
 * @returns the active session id, or undefined when the list is empty or missing.
 */
function activeSessionId(ctx: ClientContext): SessionId | undefined {
  const list = ctx.sessions.list.getSnapshot()
  const ids = list?.ids ?? []
  const active = ids.find(id => (list?.byId?.[id]?.retainedBy?.mainView ?? 0) > 0)
  return active ?? ids[0]
}

/**
 * Client plugin body: mount the petStatus Remote, register the dictionaries,
 * the snapshot poll, and the shell-overlay widget.
 * @param ctx - client root context.
 */
export async function apply(ctx: ClientContext): Promise<void> {
  ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'dsh-desktop-pet: dictionaries')

  await ctx.remote.$mount(petStatusRemote)

  const controller = new PetController(ctx.get('remote.petStatus'))
  ctx.effect(() => {
    const timer = setInterval(() => {
      const sessionId = activeSessionId(ctx)
      if (sessionId === undefined) return
      void controller.refresh(sessionId)
    }, POLL_INTERVAL_MS)
    return () => { clearInterval(timer) }
  }, 'dsh-desktop-pet: snapshot poll')

  ctx.slots.inject('shell.overlay', () => ctx.slots.register({
    name: 'shell.overlay',
    id: 'ui-pet',
    order: 60,
    locale: NS,
    inject: (): PetInjected => ({ hooks: { petSnapshot: controller.store } }),
  }, Pet))
}
