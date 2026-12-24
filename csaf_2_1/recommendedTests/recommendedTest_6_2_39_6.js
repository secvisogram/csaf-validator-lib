import { jtdAjv as ajv } from '#lib/jtdAjv.js'
import {
  containsAtLeastOneNoteWithTitle,
  getTranslationInDocumentLang,
  isLangEnglishOrUnspecified,
} from '../../lib/shared/languageSpecificTranslation.js'

import { recommendedMessages } from '../messages/recommendedMessages.js'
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
        category: { type: 'string' },
      },
      optionalProperties: {
        lang: {
          type: 'string',
        },
      },
    },
  },
  optionalProperties: {
    vulnerabilities: {
      elements: {
        additionalProperties: true,
        optionalProperties: {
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
  },
})

const validateSchema = ajv.compile(inputSchema)

/**
 * This implements the recommended test 6.2.39.6 of the CSAF 2.1 standard.
 *
 * @param {unknown} doc
 */
export function recommendedTest_6_2_39_6(doc) {
  /** @type { {warnings: Array<{ message: string; instancePath: string }>;
   * infos: Array<{ message: string; instancePath: string }>}} */
  const ctx = {
    warnings: [],
    infos: [],
  }

  const docCategoryCsafVulnerabilityReport = `csaf_vulnerability_report`

  if (
    !validateSchema(doc) ||
    doc.document.category !== docCategoryCsafVulnerabilityReport
  ) {
    return ctx
  }

  if (isLangEnglishOrUnspecified(doc.document.lang)) {
    return ctx
  }

  const cveDescriptionInDocLang = getTranslationInDocumentLang(
    doc,
    'cve_description'
  )
  const vulnerabilitySummaryInDocLang = getTranslationInDocumentLang(
    doc,
    'vulnerability_summary'
  )

  if (!cveDescriptionInDocLang && !vulnerabilitySummaryInDocLang) {
    ctx.infos.push({
      instancePath: '/vulnerabilities',
      message: recommendedMessages['6.2.39.6'].noLanguageSpecificTranslation,
    })
    return ctx
  }

  /** @type {Array<{ titleKey: string; category: string }>} */
  const knownTranslations = []

  if (cveDescriptionInDocLang) {
    knownTranslations.push({
      titleKey: cveDescriptionInDocLang,
      category: 'description',
    })
  }

  if (vulnerabilitySummaryInDocLang) {
    knownTranslations.push({
      titleKey: vulnerabilitySummaryInDocLang,
      category: 'summary',
    })
  }

  const vulnerabilities = doc.vulnerabilities ?? []
  vulnerabilities.forEach((vulnerability, index) => {
    const notes = vulnerability.notes ?? []
    const hasMatchingNote = knownTranslations.some(({ titleKey }) =>
      containsAtLeastOneNoteWithTitle(notes, titleKey)
    )

    if (!hasMatchingNote) {
      ctx.warnings.push({
        instancePath: `/vulnerabilities/${index}/notes`,
        message: recommendedMessages['6.2.39.6'].forDocumentCategoryAt(
          docCategoryCsafVulnerabilityReport,
          knownTranslations.map(({ titleKey }) => `"${titleKey}"`).join(' or ')
        ),
      })
    } else {
      notes.forEach((note, noteIndex) => {
        knownTranslations.forEach(({ titleKey, category }) => {
          if (note.title === titleKey && note.category !== category) {
            ctx.warnings.push({
              instancePath: `/vulnerabilities/${index}/notes/${noteIndex}`,
              message: recommendedMessages['6.2.39.6'].noteWithTitleShould(
                titleKey,
                category,
                note.category
              ),
            })
          }
        })
      })
    }
  })

  return ctx
}
