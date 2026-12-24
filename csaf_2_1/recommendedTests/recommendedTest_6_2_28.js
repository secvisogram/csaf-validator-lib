import { jtdAjv as ajv } from '#lib/jtdAjv.js'
import { MAX_UUID } from '../sharingGroup.js'

import { recommendedMessages } from '../messages/recommendedMessages.js'

const inputSchema = /** @type {const} */ ({
  additionalProperties: true,
  properties: {
    document: {
      additionalProperties: true,
      properties: {
        distribution: {
          additionalProperties: true,
          properties: {
            sharing_group: {
              additionalProperties: true,
              properties: {
                id: { type: 'string' },
              },
            },
          },
        },
      },
    },
  },
})
const validateInput = ajv.compile(inputSchema)

/**
 * Test for the optional test 6.2.28
 * The Max UUID should not be used for the sharing group id.
 * @param {any} doc
 */
export function recommendedTest_6_2_28(doc) {
  const ctx = {
    warnings:
      /** @type {Array<{ instancePath: string; message: string }>} */ ([]),
  }

  if (!validateInput(doc)) {
    return ctx
  }
  const sharingGroup = doc.document.distribution.sharing_group
  if (sharingGroup.id === MAX_UUID) {
    ctx.warnings.push({
      message: recommendedMessages['6.2.28'].theMaxUuidShould,
      instancePath: '/document/distribution/sharing_group/id',
    })
  }

  return ctx
}
