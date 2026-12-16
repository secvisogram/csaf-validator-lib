import bcp47 from 'bcp47'
import translations from '../../lib/language_specific_translation/translations.js'

const csafTranslationMaps = new Map(
  Object.entries(translations.translation).map(([key, value]) => [
    key,
    new Map(Object.entries(value)),
  ])
)

/**
 * Checks if the document language is English or not specified. The negation
 * is "the language is specified but not English".
 *
 * @param {string | undefined} language - The language expression to check
 * @returns {boolean} True if no language is given or it is English, false otherwise
 */
export function isLangEnglishOrUnspecified(language) {
  return (
    !language ||
    bcp47.parse(language)?.langtag.language.language?.toLowerCase() === 'en'
  )
}

/**
 *  test whether exactly one item in document notes exists that has the given title.
 *  and the given category.
 * @param {Array<{ category?: string | undefined; title?: string | undefined; }>} notes
 * @param {string} titleToFind
 * @param {string} category
 * @returns {boolean} True if the language is valid, false otherwise
 */
export function containsOneNoteWithTitleAndCategory(
  notes,
  titleToFind,
  category
) {
  return (
    notes.filter(
      (note) => note.category === category && note.title === titleToFind
    ).length === 1
  )
}

/**
 * Checks whether exactly one note with the given title and category exists and
 * distinguishes a note with the right title but the wrong category from a
 * note that is missing (or occurs more than once).
 *
 * - `ok`: exactly one note has the title and the category.
 * - `wrongCategory`: no note has title and category, but at least one note
 *   has the title with another category. `wrongCategoryIndexes` holds the
 *   indexes of these notes.
 * - `notExactlyOne`: no note with the title exists or the title and category
 *   combination occurs more than once.
 *
 * @param {Array<{ category?: string | undefined; title?: string | undefined; }>} notes
 * @param {string} titleToFind
 * @param {string} category
 * @returns {{ status: 'ok' | 'notExactlyOne' } | { status: 'wrongCategory', wrongCategoryIndexes: number[] }}
 */
export function checkNoteWithTitleAndCategory(notes, titleToFind, category) {
  let matches = 0
  /** @type {number[]} */
  const wrongCategoryIndexes = []
  for (const [index, note] of notes.entries()) {
    if (note.title === titleToFind) {
      if (note.category === category) {
        matches++
      } else {
        wrongCategoryIndexes.push(index)
      }
    }
  }

  if (matches === 1) {
    return { status: 'ok' }
  }
  if (matches === 0 && wrongCategoryIndexes.length > 0) {
    return { status: 'wrongCategory', wrongCategoryIndexes }
  }
  return { status: 'notExactlyOne' }
}

/**
 *  test whether at least one item in document notes exists that has the given title
 * @param {Array<{ category?: string | undefined; title?: string | undefined; }>} notes
 * @param {string} titleToFind
 * @returns {boolean} True if at least one matching note was found, false otherwise
 */
export function containsAtLeastOneNoteWithTitle(notes, titleToFind) {
  return notes.some((note) => note.title === titleToFind)
}

/**
 *  test whether at least one item in document references exists that starts with the given summary
 *  and has the given category.
 * @param {({} & { category?: string | undefined; summary?: string | undefined; } & Record<string, unknown>)[]} references
 * @param {string} summaryStartsWith
 * @param {string} category
 * @returns {boolean} True if the reference was found, false otherwise
 */
export function existsReferenceWithSummaryAndCategory(
  references,
  summaryStartsWith,
  category
) {
  return (
    references.filter(
      (reference) =>
        reference.category === category &&
        reference.summary &&
        reference.summary.startsWith(summaryStartsWith)
    ).length > 0
  )
}

/**
 * Get the language specific translation of the given i18nKey
 * @param {{ document: { lang?: string; }; }} doc
 * @param {string} i18nKey
 */
export function getTranslationInDocumentLang(doc, i18nKey) {
  return doc.document.lang
    ? getTranslationInMap(doc.document.lang, i18nKey, csafTranslationMaps)
    : undefined
}

/**
 * Get the language specific translation of the given i18nKey in translationMaps
 * @param {string} langToTranslate
 * @param {string} i18nKey
 * @param {Map<string,Map<string,string>>} translationMaps
 */
export function getTranslationInMap(langToTranslate, i18nKey, translationMaps) {
  const langtag = bcp47.parse(langToTranslate)?.langtag
  const languageCode = langtag?.language.language
  let transMapForLanguage
  if (langtag && languageCode) {
    if (langtag.region) {
      if (langtag.script) {
        transMapForLanguage = translationMaps.get(
          `${languageCode}-${langtag.script}-${langtag.region}`
        )
      }
      transMapForLanguage =
        transMapForLanguage ??
        translationMaps.get(`${languageCode}-${langtag.region}`)
    }
    transMapForLanguage =
      transMapForLanguage ?? translationMaps.get(languageCode)
  }
  return transMapForLanguage?.get(i18nKey)
}
