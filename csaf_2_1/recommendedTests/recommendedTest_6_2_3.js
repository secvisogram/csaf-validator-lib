import { jtdAjv as ajv } from '#lib/jtdAjv.js'

import { recommendedMessages } from '../messages/recommendedMessages.js'

const inputSchema = /** @type {const} */ ({
  additionalProperties: true,

  properties: {
    vulnerabilities: {
      elements: {
        additionalProperties: true,

        properties: {
          product_status: {
            additionalProperties: true,
            optionalProperties: {
              first_affected: { elements: { type: 'string' } },
              known_affected: { elements: { type: 'string' } },
              last_affected: { elements: { type: 'string' } },
            },
          },
        },

        optionalProperties: {
          metrics: {
            elements: {
              additionalProperties: true,
              optionalProperties: {
                products: { elements: { type: 'string' } },
              },
            },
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
export function recommendedTest_6_2_3(doc) {
  /** @type {Array<{ message: string; instancePath: string }>} */
  const warnings = []
  const context = { warnings }

  if (!validate(doc)) {
    return context
  }

  doc.vulnerabilities?.forEach((vulnerability, vulnerabilityIndex) => {
    const productStatus = vulnerability.product_status
    /** @type {Set<string> | undefined} */
    let productIdsWithMetric
    const lists = /** @type {const} */ ([
      'first_affected',
      'known_affected',
      'last_affected',
    ])
    lists.forEach((listID) => {
      const listOfProductIDs = productStatus[listID]
      listOfProductIDs?.forEach((productID, productIDIndex) => {
        productIdsWithMetric ??= new Set(
          vulnerability.metrics?.flatMap((metric) => metric.products ?? [])
        )
        const hasMatchingMetric = productIdsWithMetric.has(productID)
        if (!hasMatchingMetric) {
          context.warnings.push({
            message: recommendedMessages['6.2.3'].missingMetric,
            instancePath: `/vulnerabilities/${vulnerabilityIndex}/product_status/${listID}/${productIDIndex}`,
          })
        }
      })
    })
  })

  return context
}
