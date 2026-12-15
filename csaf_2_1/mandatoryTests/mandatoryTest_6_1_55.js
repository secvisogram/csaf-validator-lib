import { jtdAjv as ajv } from '#lib/jtdAjv.js'
import { collectFromLicenseExpression } from '#lib/license/collectFromLicenseExpression.js'
import {
  findAboutCodeException,
  findAboutCodeLicense,
  findSpdxException,
  findSpdxLicense,
} from '#lib/license/allNonExistingLicenses.js'
import { isLangEnglishOrUnspecified } from '../shared/langHelper.js'
import { checkNoteWithTitleAndCategory } from '../../lib/shared/languageSpecificTranslation.js'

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
        license_expression: {
          type: 'string',
        },
      },
      optionalProperties: {
        lang: {
          type: 'string',
        },
        notes: {
          elements: {
            additionalProperties: true,
            optionalProperties: {
              category: {
                type: 'string',
              },
              title: {
                type: 'string',
              },
            },
          },
        },
      },
    },
  },
})

const validateSchema = ajv.compile(inputSchema)

const ABOUT_CODE_EXCEPTION_REF_PREFIX = 'AdditionRef-scancode-'

/**
 * Checks if a simple expression contains not listed licenses or exceptions.
 *
 * @param {import('#lib/license/collectFromLicenseExpression.js').SimpleExpression} simpleExpression
 * @returns {Array<string>} all not listed licenses and exceptions
 */
function notListedInSimpleExpression(simpleExpression) {
  /** @type {Array<string>} */
  const notListed = []
  // Check the license identifier (LicenseRef-* that is not in AboutCode)
  if (
    simpleExpression.value?.type === 'LICENSE_REF' &&
    simpleExpression.value.keyword === 'LicenseRef' &&
    !findAboutCodeLicense('LicenseRef-' + simpleExpression.value.value, false)
  ) {
    notListed.push('LicenseRef-' + simpleExpression.value.value)
  }

  if (
    simpleExpression.value?.type === 'LICENSE' &&
    !findSpdxLicense(simpleExpression.value.value, false)
  ) {
    notListed.push(simpleExpression.value.value)
  }

  // Check the WITH clause exception identifier.
  const withClause = simpleExpression.with
  if (withClause) {
    if (
      withClause.type === 'EXCEPTION' &&
      !findSpdxException(withClause.value, false)
    ) {
      // Plain exception id (e.g. "Classpath-exception-2.0") not in SPDX list
      notListed.push(withClause.value)
    } else if (withClause.type === 'ADDITION_REF') {
      // Full identifier: e.g. "AdditionRef-scancode-autoconf-exception-2.0"
      const fullAdditionRef = withClause.keyword + '-' + withClause.value
      // Only check AdditionRef-scancode-* identifiers against AboutCode
      if (
        fullAdditionRef.startsWith(ABOUT_CODE_EXCEPTION_REF_PREFIX) &&
        !findAboutCodeException(fullAdditionRef, false)
      ) {
        // AdditionRef-scancode-* not listed in AboutCode's ScanCode LicenseDB
        notListed.push(fullAdditionRef)
      }
    }
  }

  return notListed
}

/**
 * Check if the license_expression contains license identifiers or exceptions
 * that are not listed in the SPDX license list or Aboutcode's "ScanCode LicenseDB"
 * When the license expression is not valid SPDX the check is skipped
 * (this is checked in 6.1.54)
 * @param {string} licenseToCheck - The license expression to check
 * @returns {Array<string>} all not listed licenses
 *                          empty array when the SPDX expression in not a valid
 */
export function getNotListedLicenses(licenseToCheck) {
  return collectFromLicenseExpression(
    licenseToCheck,
    notListedInSimpleExpression
  )
}

/**
 * It MUST be tested that the license expression is valid.
 *
 * @param {unknown} doc
 */
export function mandatoryTest_6_1_55(doc) {
  /*
      The `ctx` variable holds the state that is accumulated during the test run and is
      finally returned by the function.
     */
  const ctx = {
    errors:
      /** @type {Array<{ instancePath: string; message: string }>} */ ([]),
    isValid: true,
  }

  if (!validateSchema(doc)) {
    return ctx
  }

  const licenseToCheck = doc.document.license_expression
  if (isLangEnglishOrUnspecified(doc.document.lang)) {
    const notListedLicenses = getNotListedLicenses(licenseToCheck)
    if (notListedLicenses.length > 0) {
      const notListedMessage =
        `The license_expression contains the following license identifiers that ` +
        `are not listed in Aboutcode's or SPDX license list: ` +
        `"${notListedLicenses.join(', ')}". `
      const result = checkNoteWithTitleAndCategory(
        doc.document.notes ?? [],
        'License',
        'legal_disclaimer'
      )
      if (result.status === 'notExactlyOne') {
        ctx.isValid = false
        ctx.errors.push({
          instancePath: '/document/notes',
          message:
            notListedMessage +
            `Therefore exactly one note with ` +
            `title "License" and category "legal_disclaimer" must exist`,
        })
      } else if (result.status === 'wrongCategory') {
        ctx.isValid = false
        for (const index of result.wrongCategoryIndexes) {
          ctx.errors.push({
            instancePath: `/document/notes/${index}/category`,
            message:
              notListedMessage +
              `Therefore the note with title "License" ` +
              `must have the category "legal_disclaimer"`,
          })
        }
      }
    }
  }

  return ctx
}
