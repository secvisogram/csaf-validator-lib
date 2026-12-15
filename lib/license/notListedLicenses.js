import {
  findAboutCodeException,
  findAboutCodeLicense,
  findSpdxException,
  findSpdxLicense,
} from '#lib/license/allNonExistingLicenses.js'
import { collectFromLicenseExpression } from '#lib/license/collectFromLicenseExpression.js'
import { checkNoteWithTitleAndCategory } from '#lib/shared/languageSpecificTranslation.js'

const ABOUT_CODE_EXCEPTION_REF_PREFIX = 'AdditionRef-scancode-'

/**
 * @typedef {object} NotListedOptions
 * @property {boolean} allowDeprecated
 * @property {boolean} flagUnknownAdditionRefs report AdditionRefs that are not
 *   AdditionRef-scancode-*
 */

/**
 * @param {import('#lib/license/collectFromLicenseExpression.js').SimpleExpression} simpleExpression
 * @param {NotListedOptions} options
 * @returns {Array<string>}
 */
function notListedInSimpleExpression(simpleExpression, options) {
  const { allowDeprecated, flagUnknownAdditionRefs } = options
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
    notListed.push('LicenseRef-' + simpleExpression.value.value)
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
 * Returns an empty array if the expression is not valid SPDX.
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
 * Checks that exactly one note with the given title and category
 * "legal_disclaimer" exists.
 *
 * @param {Parameters<typeof checkNoteWithTitleAndCategory>[0]} notes
 * @param {string} title
 * @param {string} notListedMessage
 * @returns {Array<{ instancePath: string; message: string }>}
 */
export function checkLicenseNote(notes, title, notListedMessage) {
  const result = checkNoteWithTitleAndCategory(notes, title, 'legal_disclaimer')
  if (result.status === 'notExactlyOne') {
    return [
      {
        instancePath: '/document/notes',
        message:
          notListedMessage +
          `Therefore exactly one note with ` +
          `title "${title}" and category "legal_disclaimer" must exist`,
      },
    ]
  }
  if (result.status === 'wrongCategory') {
    return result.wrongCategoryIndexes.map((index) => ({
      instancePath: `/document/notes/${index}/category`,
      message:
        notListedMessage +
        `Therefore the note with title "${title}" ` +
        `must have the category "legal_disclaimer"`,
    }))
  }
  return []
}
