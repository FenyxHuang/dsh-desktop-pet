/** Package-owned invariant companion. @module dsh-desktop-pet/invariant */

import type { Context } from '@deepseek-ai/cordis'

/** Minimal shape of a package-owned invariant installer. */
interface InvariantInstaller {
  (ctx: Context): void
  readonly inject: readonly string[]
}

/** Minimal invariant registry face used by the companion. */
interface InvariantContext extends Context {
  invariants: { register(packageName: string, install: InvariantInstaller): () => void }
}

const PACKAGE_NAME = 'dsh-desktop-pet'

/** Cordis companion plugin name. */
export const name = 'pet-status-invariant'
/** Services required before the companion can reserve and check package ownership. */
export const inject = ['invariants']

/**
 * No runtime invariant: the fold is event-driven per-session state, and the
 * balance cache is refreshed on demand with no second authority.
 */
const install: InvariantInstaller = Object.assign(() => {}, { inject: ['petStatus'] })

/**
 * Register this package's invariant companion.
 * @param ctx - Cordis context carrying the invariant service.
 * @returns the installed registration's disposer after setup succeeds.
 */
export const apply = (ctx: Context): Promise<() => void> =>
  Promise.resolve((ctx as InvariantContext).invariants.register(PACKAGE_NAME, install))
