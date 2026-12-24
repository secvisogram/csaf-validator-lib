import { jtdAjv as ajv } from '#lib/jtdAjv.js'

import { recommendedMessages } from '../messages/recommendedMessages.js'

const inputSchema = /** @type {const} */ ({
  additionalProperties: true,
  properties: {
    document: {
      additionalProperties: true,
      properties: {
        title: { type: 'string' },
        tracking: {
          additionalProperties: true,
          properties: {
            id: { type: 'string' },
          },
        },
      },
    },
  },
})

const validate = ajv.compile(inputSchema)

/**
 * @param {any} doc
 */
export function recommendedTest_6_2_22(doc) {
  /** @type {Array<{ message: string; instancePath: string }>} */
  const warnings = []
  const context = { warnings }

  if (!validate(doc)) {
    return context
  }

  const trackingId = doc.document.tracking.id
  const documentTitle = doc.document.title
  if (documentTitle.includes(trackingId)) {
    context.warnings.push({
      message:
        recommendedMessages['6.2.22'].documentTitleContainsThe(trackingId),
      instancePath: `/document/title`,
    })
  }

  return context
}
