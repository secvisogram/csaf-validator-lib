import { collectFromLicenseExpression } from '#lib/license/collectFromLicenseExpression.js'
import { exceptions, licenses } from '@secvisogram/license-deprecation-list'

/** @typedef {import('@secvisogram/license-deprecation-list').LicenseEntry} LicenseEntry */

/**
 * @typedef {object} NotListedOptions
 * @property {boolean} allowDeprecated treat deprecated identifiers as listed
 * @property {boolean} flagUnknownAdditionRefs report AdditionRefs that are not AdditionRef-scancode-*
 * @property {boolean} [prefixLicenseRef] report not listed license references as "LicenseRef-<id>" instead of "<id>"
 */

const ABOUT_CODE_LICENSE_REF_PREFIX = 'LicenseRef-scancode-'
const ABOUT_CODE_EXCEPTION_REF_PREFIX = 'AdditionRef-scancode-'

/**
 * Find a license identifier in Aboutcode's "ScanCode LicenseDB"
 * @param {string} licenseRefToCheck
 * @param {boolean} allowDeprecated
 * @return {LicenseEntry | undefined}
 */
export function findAboutCodeLicense(licenseRefToCheck, allowDeprecated) {
  if (!licenseRefToCheck.startsWith(ABOUT_CODE_LICENSE_REF_PREFIX)) {
    return undefined
  } else {
    const licenseKey = licenseRefToCheck.substring(
      ABOUT_CODE_LICENSE_REF_PREFIX.length
    )
    /** @type {LicenseEntry | undefined} */
    const license = licenses.get(licenseKey)
    return (allowDeprecated || !license?.is_deprecated) &&
      license?.source === 'aboutCode'
      ? license
      : undefined
  }
}

/**
 * Find a license identifier in the SPDX license list.
 * @param {string} licenseToCheck
 * @param {boolean} allowDeprecated
 * @return {LicenseEntry | undefined}
 */
export function findSpdxLicense(licenseToCheck, allowDeprecated) {
  // remove trailing unary "+" operator if the identifier itself is not listed
  /** @type {LicenseEntry | undefined} */
  const license =
    licenses.get(licenseToCheck) ??
    licenses.get(licenseToCheck.replace(/\+$/, ''))
  return (allowDeprecated || !license?.is_deprecated) &&
    license?.source === 'spdx'
    ? license
    : undefined
}

/**
 * Find an exception identifier in the SPDX exception list
 * @param {string} exceptionId
 * @param {boolean} allowDeprecated
 * @return {LicenseEntry | undefined}
 */
export function findSpdxException(exceptionId, allowDeprecated) {
  /** @type {LicenseEntry | undefined} */
  const exception = exceptions.get(exceptionId)
  return (allowDeprecated || !exception?.is_deprecated) &&
    exception?.source === 'spdx'
    ? exception
    : undefined
}

/**
 * Find an AdditionRef-scancode-* identifier in AboutCode's
 * "ScanCode LicenseDB" exceptions
 * @param {string} additionRefToCheck - full identifier, e.g. "AdditionRef-scancode-autoconf-exception-2.0"
 * @param {boolean} allowDeprecated
 * @return {LicenseEntry | undefined}
 */
export function findAboutCodeException(additionRefToCheck, allowDeprecated) {
  if (!additionRefToCheck.startsWith(ABOUT_CODE_EXCEPTION_REF_PREFIX)) {
    return undefined
  } else {
    const exceptionKey = additionRefToCheck.substring(
      ABOUT_CODE_EXCEPTION_REF_PREFIX.length
    )
    /** @type {LicenseEntry | undefined} */
    const exception = exceptions.get(exceptionKey)
    return (allowDeprecated || !exception?.is_deprecated) &&
      exception?.source === 'aboutCode'
      ? exception
      : undefined
  }
}

/**
 * @param {import('#lib/license/collectFromLicenseExpression.js').SimpleExpression} simpleExpression
 * @param {NotListedOptions} options
 * @returns {Array<string>} all unlisted licenses and exceptions found
 */
function notListedInSimpleExpression(simpleExpression, options) {
  const { allowDeprecated, flagUnknownAdditionRefs, prefixLicenseRef } = options
  /** @type {Array<string>} */
  const notListed = []

  if (
    simpleExpression.value?.type === 'LICENSE_REF' &&
    simpleExpression.value.keyword === 'LicenseRef' &&
    !findAboutCodeLicense(
      'LicenseRef-' + simpleExpression.value.value,
      allowDeprecated
    )
  ) {
    notListed.push(
      (prefixLicenseRef ? 'LicenseRef-' : '') + simpleExpression.value.value
    )
  }

  if (
    simpleExpression.value?.type === 'LICENSE' &&
    !findSpdxLicense(simpleExpression.value.value, allowDeprecated)
  ) {
    notListed.push(simpleExpression.value.value)
  }

  const withClause = simpleExpression.with
  if (withClause) {
    if (
      withClause.type === 'EXCEPTION' &&
      !findSpdxException(withClause.value, allowDeprecated)
    ) {
      notListed.push(withClause.value)
    } else if (withClause.type === 'ADDITION_REF') {
      // Full identifier: e.g. "AdditionRef-scancode-autoconf-exception-2.0"
      const fullAdditionRef = withClause.keyword + '-' + withClause.value
      const isAboutCodeRef = fullAdditionRef.startsWith(
        ABOUT_CODE_EXCEPTION_REF_PREFIX
      )
      if (
        (isAboutCodeRef || flagUnknownAdditionRefs) &&
        !findAboutCodeException(fullAdditionRef, allowDeprecated)
      ) {
        notListed.push(fullAdditionRef)
      }
    }
  }

  return notListed
}

/**
 * Returns the license identifiers and exceptions that are neither in the SPDX
 * license list nor in AboutCode's "ScanCode LicenseDB".
 * Returns an empty array if the expression is missing or not valid SPDX.
 *
 * @param {string | null | undefined} licenseToCheck
 * @param {NotListedOptions} options
 * @returns {Array<string>}
 */
export function collectNotListedLicenses(licenseToCheck, options) {
  return collectFromLicenseExpression(licenseToCheck, (simpleExpression) =>
    notListedInSimpleExpression(simpleExpression, options)
  )
}

/**
 * Check if the license_expression contains license identifiers or exceptions
 * that do NOT exist in the SPDX license list or Aboutcode's "ScanCode LicenseDB"
 * When the license expression is not valid SPDX the check is skipped
 * @param {string | null | undefined} licenseToCheck - The license expression to check
 * @param {boolean} [allowDeprecated] - treat deprecated identifiers as listed
 * @returns {Array<string>} all unlisted licenses and exceptions found,
 *                                empty array when the SPDX expression is not valid
 */
export function allNonExistingLicenses(
  licenseToCheck,
  allowDeprecated = false
) {
  return collectNotListedLicenses(licenseToCheck, {
    allowDeprecated,
    flagUnknownAdditionRefs: true,
  })
}
