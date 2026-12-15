import { jtdAjv as ajv } from '#lib/jtdAjv.js'
import { collectNotListedLicenses } from '#lib/license/allNonExistingLicenses.js'
import { checkLicenseNote } from '#lib/license/licenseNote.js'
import { isLangEnglishOrUnspecified } from '#lib/shared/languageSpecificTranslation.js'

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
 * that are not listed in the SPDX license list or Aboutcode's "ScanCode LicenseDB".
 * When the license expression is not valid SPDX the check is skipped
 * (this is checked in 6.1.54)
 * @param {string} licenseToCheck - The license expression to check
 * @returns {Array<string>} all not listed licenses
 *                          empty array when the SPDX expression in not a valid
 */
export function getNotListedLicenses(licenseToCheck) {
  return collectNotListedLicenses(licenseToCheck, {
    allowDeprecated: false,
    flagUnknownAdditionRefs: false,
    prefixLicenseRef: true,
  })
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
      const errors = checkLicenseNote(
        doc.document.notes ?? [],
        'License',
        notListedMessage
      )
      if (errors.length > 0) {
        ctx.isValid = false
        ctx.errors.push(...errors)
      }
    }
  }

  return ctx
}
