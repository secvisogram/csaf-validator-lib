import { checkNoteWithTitleAndCategory } from '#lib/shared/languageSpecificTranslation.js'

/**
 * Checks that exactly one note with the given title and category "legal_disclaimer" exists.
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
