import { jtdAjv as ajv } from '#lib/jtdAjv.js'
import { cwecIndex } from '../../lib/cwec.js'
import {
  compareZonedDateTimes,
  localDateToTimeZonedDate,
} from '../dateHelper.js'

import { recommendedMessages } from '../messages/recommendedMessages.js'
/*
  This is the jtd schema that needs to match the input document so that the
  test is activated. If this schema doesn't match it normally means that the input
  document does not validate against the csaf json schema or optional fields that
  the test checks are not present.
 */
const inputSchema = /** @type {const} */ ({
  additionalProperties: true,
  properties: {
    document: {
      additionalProperties: true,
      properties: {
        tracking: {
          additionalProperties: true,
          properties: {
            current_release_date: { type: 'string' },
          },
        },
      },
    },
    vulnerabilities: {
      elements: {
        additionalProperties: true,
        optionalProperties: {
          cwes: {
            elements: {
              additionalProperties: true,
              properties: {},
            },
          },
        },
      },
    },
  },
})

const validateInput = ajv.compile(inputSchema)

const cweSchema = /** @type {const} */ ({
  additionalProperties: true,
  properties: {
    id: { type: 'string' },
    version: { type: 'string' },
    name: { type: 'string' },
  },
})

const validateCWE = ajv.compile(cweSchema)

/** @type {Array<[string, string]> | undefined} */
let sortedCwecReleases

/**
 * Loads the release dates of all known CWE versions once (loading all catalogues is expensive)
 * and returns them sorted descending by date (newest first). Versions with the same date
 * keep the order of the `cwecMap`, which lists newer versions first.
 *
 * @returns {Array<[string, string]>}
 */
function getSortedCwecReleases() {
  sortedCwecReleases ??= (() => {
    /** @type {Array<[string, string]>} */
    const releases = []
    for (const { date, version } of cwecIndex) {
      // Catalogue dates are day-granular; they are interpreted as the start of that day (UTC)
      releases.push([version, localDateToTimeZonedDate(date)])
    }
    return releases.sort((a, b) => compareZonedDateTimes(b[1], a[1]))
  })()
  return sortedCwecReleases
}

/**
 * This implements the recommended test 6.2.24 of the CSAF 2.1 standard.
 *
 * @param {any} doc
 */
export async function recommendedTest_6_2_24(doc) {
  /** @type {Array<{ message: string; instancePath: string }>} */
  const warnings = []
  const context = { warnings }

  if (!validateInput(doc)) {
    return context
  }

  const currentReleaseDate = doc.document.tracking.current_release_date
  const cwecArray = getSortedCwecReleases()

  for (let i = 0; i < doc.vulnerabilities.length; ++i) {
    const vulnerability = doc.vulnerabilities[i]
    if (vulnerability.cwes) {
      for (let j = 0; j < vulnerability.cwes.length; ++j) {
        const cwe = vulnerability.cwes.at(j)
        if (validateCWE(cwe)) {
          const idx = cwecArray.findIndex((row) => row[0] === cwe.version)
          if (idx === -1) continue
          const zonedCweReleaseDate = cwecArray[idx][1]
          // Case 1: Check if the used cwe version was already published
          // at the current release date of the CSAF document
          if (
            compareZonedDateTimes(currentReleaseDate, zonedCweReleaseDate) < 0
          ) {
            context.warnings.push({
              instancePath: `/vulnerabilities/${i}/cwes/${j}/version`,
              message: recommendedMessages['6.2.24'].atReleaseDateThe(
                currentReleaseDate,
                cwe.version
              ),
            })
            // Case 2: Check if a newer cwe version than the used one had already been published
            // at the current release date of the CSAF document
          } else {
            for (let k = idx - 1; k >= 0; k--) {
              const zonedCweReleaseDateNewer = cwecArray[k][1]

              if (
                compareZonedDateTimes(
                  currentReleaseDate,
                  zonedCweReleaseDateNewer
                ) >= 0
              ) {
                context.warnings.push({
                  instancePath: `/vulnerabilities/${i}/cwes/${j}/version`,
                  message: recommendedMessages['6.2.24'].theUsedCweVersion(
                    cwe.version,
                    currentReleaseDate
                  ),
                })
                break
              }
            }
          }
        }
      }
    }
  }
  return context
}
