import { jtdAjv as ajv } from '#lib/jtdAjv.js'
import {
  findAboutCodeException,
  findAboutCodeLicense,
  findSpdxException,
  findSpdxLicense,
} from '#lib/license/allNonExistingLicenses.js'
import { collectFromLicenseExpression } from '#lib/license/collectFromLicenseExpression.js'
/** @typedef {import('@secvisogram/license-deprecation-list').LicenseEntry} LicenseEntry */

/*
  This is the jtd schema that needs to match the input document so that the
  test is activated. If this schema doesn't match, it normally means that the input
  document does not validate against the csaf JSON schema or optional fields that
  the test checks are not present.
 */
const inputSchema = /** @type {const} */ ({
  additionalProperties: true,
  properties: {
    document: {
      additionalProperties: true,
      properties: {
        license_expression: {
          type: 'string',
        },
      },
    },
  },
})

const validateSchema = ajv.compile(inputSchema)

/**
 * Checks if a simple expression contains deprecated licenses or exceptions.
 *
 * @param {import('#lib/license/collectFromLicenseExpression.js').SimpleExpression} simpleExpression
 * @returns {Array<LicenseEntry>} all deprecated licenses and exceptions found
 */
function deprecatedInSimpleExpression(simpleExpression) {
  /** @type {Array<LicenseEntry>} */
  const deprecatedLicense = []
  if (
    simpleExpression.value?.type === 'LICENSE_REF' &&
    simpleExpression.value.keyword === 'LicenseRef'
  ) {
    const license = findAboutCodeLicense(
      'LicenseRef-' + simpleExpression.value.value,
      true
    )
    if (license?.is_deprecated) {
      deprecatedLicense.push(license)
    }
  }

  if (simpleExpression.value?.type === 'LICENSE') {
    const license = findSpdxLicense(simpleExpression.value.value, true)
    if (license?.is_deprecated) {
      deprecatedLicense.push(license)
    }
  }

  // Check the WITH clause exception identifier.
  const withClause = simpleExpression.with
  if (withClause) {
    if (withClause.type === 'EXCEPTION') {
      const exception = findSpdxException(withClause.value, true)
      if (exception?.is_deprecated) {
        deprecatedLicense.push(exception)
      }
    } else if (withClause.type === 'ADDITION_REF') {
      // Full identifier: e.g. "AdditionRef-scancode-autoconf-exception-2.0"
      const fullAdditionRef = withClause.keyword + '-' + withClause.value
      const exception = findAboutCodeException(fullAdditionRef, true)
      if (exception?.is_deprecated) {
        deprecatedLicense.push(exception)
      }
    }
  }

  return deprecatedLicense
}

/**
 * Check if the license_expression contains license identifiers or exceptions
 * that are deprecated in the SPDX license list or Aboutcode's "ScanCode LicenseDB"
 * When the license expression is not valid SPDX the check is skipped
 * (this is checked in 6.1.54)
 * @param {string | null | undefined} licenseToCheck - The license expression to check
 * @returns {Array<LicenseEntry>} all deprecated licenses and exceptions found,
 *                                empty array when the SPDX expression is not valid
 */
export function allDeprecatedInLicenseString(licenseToCheck) {
  return collectFromLicenseExpression(
    licenseToCheck,
    deprecatedInSimpleExpression
  )
}

/**
 * It MUST be tested that all license identifier and exceptions used are not deprecated.
 * This SHALL be tested for the SPDX license list and Aboutcode's "ScanCode LicenseDB".
 * The test MAY be skipped for other license inventorying entities.
 *
 * @param {unknown} doc
 */
export function recommendedTest_6_2_44(doc) {
  /*
        The `ctx` variable holds the state that is accumulated during the test run and is
        finally returned by the function.
       */
  const ctx = {
    warnings:
      /** @type {Array<{ instancePath: string; message: string }>} */ ([]),
  }

  if (!validateSchema(doc)) {
    return ctx
  }

  const licenseToCheck = doc.document.license_expression

  const deprecatedLicenses = allDeprecatedInLicenseString(licenseToCheck)

  deprecatedLicenses.forEach((license) => {
    ctx.warnings.push({
      instancePath: '/document/license_expression',
      message: `License Key "${license.license_key}" is deprecated since "${license.deprecated_since}"`,
    })
  })

  return ctx
}
