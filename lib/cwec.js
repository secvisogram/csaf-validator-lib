import { cwecIndex } from './cwecIndex.js'

/**
 * @typedef {'Allowed' | 'Allowed-with-Review' | 'Discouraged' | 'Prohibited'} CweUsage
 */

/**
 * @typedef {object} CweWeakness
 * @property {string} id
 * @property {string} name
 * @property {string} status
 * @property {CweUsage} [usage]
 */

/**
 * @typedef {object} CweCatalogue
 * @property {CweWeakness[]} weaknesses
 */

/**
 * @typedef {object} CweIndexEntry
 * @property {string} version The CWE version.
 * @property {string} date The catalogue release date as YYYY-MM-DD.
 * @property {() => Promise<{ default: CweCatalogue }>} load Lazily loads the CWE catalogue.
 */

export { cwecIndex }

/** @type {Map<string, CweIndexEntry['load']>} */
export const cwecMap = new Map(
  cwecIndex.map(({ version, load }) => [version, load])
)
