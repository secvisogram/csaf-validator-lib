import { jtdAjv as ajv } from '#lib/jtdAjv.js'
import { collectNotListedLicenses } from '#lib/license/allNonExistingLicenses.js'
import { checkLicenseNote } from '#lib/license/licenseNote.js'
import {
  getTranslationInDocumentLang,
  isLangEnglishOrUnspecified,
} from '#lib/shared/languageSpecificTranslation.js'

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
  return collectNotListedLicenses(licenseToCheck, {
    allowDeprecated: true,
    flagUnknownAdditionRefs: true,
    prefixLicenseRef: true,
  })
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
  if (!isLangEnglishOrUnspecified(doc.document.lang)) {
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
      ctx.warnings.push(
        ...checkLicenseNote(
          doc.document.notes ?? [],
          licenseInDocLang,
          notListedMessage
        )
      )
    }
  }

  return ctx
}
