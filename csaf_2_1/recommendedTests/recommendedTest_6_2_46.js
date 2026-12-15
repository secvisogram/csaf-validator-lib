import { jtdAjv as ajv } from '#lib/jtdAjv.js'
import {
  findAboutCodeException,
  findAboutCodeLicense,
  findSpdxException,
  findSpdxLicense,
} from '#lib/license/allNonExistingLicenses.js'
import { collectFromLicenseExpression } from '#lib/license/collectFromLicenseExpression.js'
import {
  checkNoteWithTitleAndCategory,
  getTranslationInDocumentLang,
  isLangSpecifiedAndNotEnglish,
} from '../../lib/shared/languageSpecificTranslation.js'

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

const SCANCODE_LICENSE_REF_PREFIX = 'scancode-'
const ABOUT_CODE_EXCEPTION_REF_PREFIX = 'AdditionRef-scancode-'

/**
 *  Check whether the ref contains a license not listed in the SPDX license list or AboutCode's "ScanCode LicenseDB"
 * @param {string} licenseRefToCheck
 * @return {boolean}
 */
function isLicenseReferenceListed(licenseRefToCheck) {
  return licenseRefToCheck.startsWith(SCANCODE_LICENSE_REF_PREFIX)
    ? !!findAboutCodeLicense('LicenseRef-' + licenseRefToCheck, true)
    : !!findSpdxLicense(licenseRefToCheck, true)
}

/**
 * Check whether an AdditionRef identifier is listed in AboutCode's
 * "ScanCode LicenseDB" exceptions (AdditionRef-scancode-*) or the SPDX exception list
 * @param {string} additionRefToCheck - full identifier, e.g. "AdditionRef-scancode-autoconf-exception-2.0"
 * @return {boolean}
 */
function isExceptionReferenceListed(additionRefToCheck) {
  return additionRefToCheck.startsWith(ABOUT_CODE_EXCEPTION_REF_PREFIX)
    ? !!findAboutCodeException(additionRefToCheck, true)
    : !!findSpdxException(additionRefToCheck, true)
}

/**
 * Checks if a simple expression contains not listed licenses or exceptions.
 *
 * @param {import('#lib/license/collectFromLicenseExpression.js').SimpleExpression} simpleExpression
 * @returns {Array<string>} all not listed licenses and exceptions found
 */
function notListedInSimpleExpression(simpleExpression) {
  /** @type {Array<string>} */
  const notListed = []
  // Check the license identifier (LicenseRef-* that is not in AboutCode)
  if (
    simpleExpression.value?.type === 'LICENSE_REF' &&
    simpleExpression.value.keyword === 'LicenseRef' &&
    !isLicenseReferenceListed(simpleExpression.value.value)
  ) {
    notListed.push('LicenseRef-' + simpleExpression.value.value)
  }

  if (
    simpleExpression.value?.type === 'LICENSE' &&
    !findSpdxLicense(simpleExpression.value.value, true)
  ) {
    notListed.push(simpleExpression.value.value)
  }

  // Check the WITH clause exception identifier.
  const withClause = simpleExpression.with
  if (withClause) {
    if (
      withClause.type === 'EXCEPTION' &&
      !findSpdxException(withClause.value, true)
    ) {
      notListed.push(withClause.value)
    } else if (withClause.type === 'ADDITION_REF') {
      // Full identifier: e.g. "AdditionRef-scancode-autoconf-exception-2.0"
      const fullAdditionRef = withClause.keyword + '-' + withClause.value
      if (!isExceptionReferenceListed(fullAdditionRef)) {
        notListed.push(fullAdditionRef)
      }
    }
  }

  return notListed
}

/**
 * Check if the license_expression contains license identifiers or exceptions
 * contains license identifiers or exceptions that are not listed in the
 * SPDX license list or AboutCode's "ScanCode LicenseDB"
 * When the license expression is not valid SPDX the check is skipped
 * @param {string | null | undefined} licenseToCheck - The license expression to check
 * @returns {Array<string>} all not listed licenses and exceptions found,
 *                                empty array when the SPDX expression is not valid
 */
export function getNotListedLicenses(licenseToCheck) {
  return collectFromLicenseExpression(
    licenseToCheck,
    notListedInSimpleExpression
  )
}

/**
 * If the document language is specified but not English, and the license_expression contains license
 * identifiers or exceptions that are not listed in the SPDX license list or Aboutcode's "ScanCode LicenseDB",
 * it MUST be tested that exactly one item in document notes exists that has the language specific translation
 * of the term License as title. The category of this item MUST be legal_disclaimer.
 * If no language-specific translation has been recorded, the test MUST be skipped
 * and output information to the user that no such translation is known.
 *
 * @param {unknown} doc
 */
export function recommendedTest_6_2_46(doc) {
  /*
      The `ctx` variable holds the state that is accumulated during the test run and is
      finally returned by the function.
     */
  /** @type { {warnings: Array<{ message: string; instancePath: string }>;
   * infos: Array<{ message: string; instancePath: string }>}} */
  const ctx = {
    warnings: [],
    infos: [],
  }

  if (!validateSchema(doc)) {
    return ctx
  }

  const licenseToCheck = doc.document.license_expression
  if (isLangSpecifiedAndNotEnglish(doc.document.lang)) {
    const licenseInDocLang = getTranslationInDocumentLang(doc, 'license')
    if (!licenseInDocLang) {
      ctx.infos.push({
        instancePath: '/document/notes',
        message:
          'no language specific translation for "license" has been recorded',
      })
      return ctx
    }

    const notListedLicenses = getNotListedLicenses(licenseToCheck)
    if (notListedLicenses.length > 0) {
      const notListedMessage =
        `The license_expression contains the following license identifiers that ` +
        `are not listed in AboutCode or SPDX license list: ` +
        `"${notListedLicenses.join(', ')}". `
      const result = checkNoteWithTitleAndCategory(
        doc.document.notes ?? [],
        licenseInDocLang,
        'legal_disclaimer'
      )
      if (result.status === 'notExactlyOne') {
        ctx.warnings.push({
          instancePath: '/document/notes',
          message:
            notListedMessage +
            `Therefore exactly one note with ` +
            `title "${licenseInDocLang}" and category "legal_disclaimer" must exist`,
        })
      } else if (result.status === 'wrongCategory') {
        for (const index of result.wrongCategoryIndexes) {
          ctx.warnings.push({
            instancePath: `/document/notes/${index}/category`,
            message:
              notListedMessage +
              `Therefore the note with title "${licenseInDocLang}" ` +
              `must have the category "legal_disclaimer"`,
          })
        }
      }
    }
  }

  return ctx
}
