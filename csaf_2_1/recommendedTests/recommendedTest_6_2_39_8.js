import { jtdAjv as ajv } from '#lib/jtdAjv.js'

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
    },
  },
})

const validate = ajv.compile(inputSchema)

/**
 * This implements the recommended test 6.2.39.8 of the CSAF 2.1 standard.
 *
 * It SHALL be tested that the document contains the element "aggregate_severity"
 * when the document category is `csaf_vulnerability_report`.
 *
 * @param {unknown} doc
 */
export function recommendedTest_6_2_39_8(doc) {
  /** @type {Array<{ message: string; instancePath: string }>} */
  const warnings = []
  const context = { warnings }

  const docCategoryCsafVulnerabilityReport = 'csaf_vulnerability_report'

  if (
    !validate(doc) ||
    doc.document.category !== docCategoryCsafVulnerabilityReport
  ) {
    return context
  }

  if (doc.document.aggregate_severity === undefined) {
    context.warnings.push({
      instancePath: '/document/aggregate_severity',
      message: recommendedMessages['6.2.39.8'].forDocumentCategoryThe(
        docCategoryCsafVulnerabilityReport
      ),
    })
  }

  return context
}
