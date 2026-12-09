import { Temporal } from 'temporal-polyfill'
import { cwecIndex } from '../cwec.js'

/**
 * Selects the CWE catalogue a CSAF 2.0 document is checked against: the newest
 * one whose catalogue release date is on or before the UTC date of the
 * document's `current_release_date`.
 *
 * - Without a usable `current_release_date` the latest catalogue is selected.
 * - A document older than every catalogue gets the oldest catalogue.
 * - Of two catalogues released on the same day, the newer CWE version is
 *   selected, because the index lists it first.
 *
 * @param {any} doc
 * @returns {import('../cwec.js').CweIndexEntry}
 */
export function selectCwecEntry(doc) {
  const documentDate = getDocumentUtcDate(doc)
  if (documentDate === undefined) return cwecIndex[0]

  return (
    cwecIndex.find((entry) => entry.date <= documentDate) ??
    cwecIndex[cwecIndex.length - 1]
  )
}

/**
 * @param {any} doc
 * @returns {string | undefined} the UTC date as YYYY-MM-DD
 */
function getDocumentUtcDate(doc) {
  const timestamp = doc?.document?.tracking?.current_release_date
  if (typeof timestamp !== 'string') return undefined

  try {
    return Temporal.Instant.from(timestamp)
      .toZonedDateTimeISO('UTC')
      .toPlainDate()
      .toString()
  } catch {
    return undefined
  }
}
