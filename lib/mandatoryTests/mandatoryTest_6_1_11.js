import { selectCwecEntry } from '../shared/cwecSelection.js'

/**
 * @typedef {Object} FullProductName
 * @property {string} name
 * @property {string} product_id
 */

/**
 * @typedef {Object} Branch
 * @property {Array<Branch>} branches
 * @property {FullProductName} product
 */

/**
 * This implements the mandatory test 6.1.11 of the CSAF 2.0 standard.
 *
 * CSAF 2.0 has no CWE version, so the CWE is checked against the CWE catalogue
 * that was current at the `current_release_date` of the document.
 *
 * @param {any} doc
 */
export default async function mandatoryTest_6_1_11(doc) {
  /** @type {Array<{ message: string; instancePath: string }>} */
  const errors = []
  let isValid = true

  if (hasVulnerabilities(doc)) {
    /** @type {{ version: string; weaknesses: import('../cwec.js').CweWeakness[] } | undefined} */
    let catalogue

    for (let i = 0; i < doc.vulnerabilities.length; ++i) {
      const vulnerability = doc.vulnerabilities[i]
      if (vulnerabilityHasCWEFields(vulnerability)) {
        if (!catalogue) {
          const { version, load } = selectCwecEntry(doc)
          catalogue = { version, weaknesses: (await load()).default.weaknesses }
        }
        const entry = catalogue.weaknesses.find(
          (w) => w.id === vulnerability.cwe.id
        )
        if (!entry) {
          isValid = false
          errors.push({
            instancePath: `/vulnerabilities/${i}/cwe/id`,
            message: `no weakness with this id is recognized in CWE ${catalogue.version}`,
          })
          continue
        }
        if (entry.name !== vulnerability.cwe.name) {
          isValid = false
          errors.push({
            instancePath: `/vulnerabilities/${i}/cwe/name`,
            message: `the name does not match the weakness with the given id in CWE ${catalogue.version}`,
          })
          continue
        }
      }
    }
  }

  return { isValid, errors }
}

/**
 * @param {any} doc
 * @returns {doc is { vulnerabilities: Array<unknown> }}
 */
const hasVulnerabilities = (doc) =>
  doc && Array.isArray(doc.vulnerabilities) ? true : false

/**
 * @param {any} vulnerability
 * @returns {vulnerability is { cwe: { id: string; name: string } }}
 */
const vulnerabilityHasCWEFields = (vulnerability) =>
  vulnerability &&
  vulnerability.cwe &&
  typeof vulnerability.cwe.id === 'string' &&
  typeof vulnerability.cwe.name === 'string'
    ? true
    : false
