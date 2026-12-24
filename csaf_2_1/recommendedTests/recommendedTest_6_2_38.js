import { jtdAjv as ajv } from '#lib/jtdAjv.js'

import { recommendedMessages } from '../messages/recommendedMessages.js'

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
 * This implements the recommended test 6.2.38 of the CSAF 2.1 standard.
 *
/**
 * @param {any} doc
 */
export function recommendedTest_6_2_38(doc) {
  /** @type {Array<{ message: string; instancePath: string }>} */
  const warnings = []
  const context = { warnings }

  if (!validate(doc)) {
    return context
  }

  if (doc.document.category.match(/^csaf_deprecated_.*$/)) {
    context.warnings.push({
      message: recommendedMessages['6.2.38'].deprecatedProfileCsafDeprecated,
      instancePath: '/document/category',
    })
  }

  return context
}
