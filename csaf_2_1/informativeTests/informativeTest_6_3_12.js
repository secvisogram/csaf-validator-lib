import { jtdAjv as ajv } from '#lib/jtdAjv.js'
import { informativeMessages } from '../messages/informativeMessages.js'

const inputSchema = /** @type {const} */ ({
  additionalProperties: true,
  optionalProperties: {
    vulnerabilities: {
      elements: {
        additionalProperties: true,
        optionalProperties: {
          product_status: {
            additionalProperties: true,
            optionalProperties: {
              first_affected: { elements: { type: 'string' } },
              known_affected: { elements: { type: 'string' } },
              last_affected: { elements: { type: 'string' } },
            },
          },
          metrics: {
            elements: {
              additionalProperties: true,
              optionalProperties: {
                products: { elements: { type: 'string' } },
                content: {
                  additionalProperties: true,
                  optionalProperties: {
                    cvss_v2: {
                      additionalProperties: true,
                      optionalProperties: {
                        version: { type: 'string' },
                      },
                    },
                    cvss_v3: {
                      additionalProperties: true,
                      optionalProperties: {
                        version: { type: 'string' },
                      },
                    },
                    cvss_v4: {
                      additionalProperties: true,
                      optionalProperties: {
                        version: { type: 'string' },
                      },
                    },
                  },
                },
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
 * This implements the informative test 6.3.12 of the CSAF 2.1 standard.
 *
 * For each item in the list of metrics that contains any CVSS object, it is
 * tested that a `cvss_v4` object is present. Additionally, every Product ID in
 * the product status group Affected must be covered by a `cvss_v4` object.
 *
 * @param {unknown} doc
 */
export function informativeTest_6_3_12(doc) {
  const ctx = {
    infos: /** @type {Array<{ instancePath: string; message: string }>} */ ([]),
  }

  if (!validateInput(doc)) {
    return ctx
  }

  doc.vulnerabilities?.forEach((vulnerability, vulnerabilityIndex) => {
    /** @type {Set<string>} */
    const productIdsWithCvssV4 = new Set()

    vulnerability.metrics?.forEach((metric, metricIndex) => {
      const content = metric.content
      if (content?.cvss_v4) {
        metric.products?.forEach((productId) =>
          productIdsWithCvssV4.add(productId)
        )
      } else if (content?.cvss_v2 || content?.cvss_v3) {
        ctx.infos.push({
          instancePath: `/vulnerabilities/${vulnerabilityIndex}/metrics/${metricIndex}/content`,
          message: informativeMessages['6.3.12'].cvssV4NotPresent,
        })
      }
    })

    const productStatus = vulnerability.product_status
    /** @type {Array<[string, Array<string>]>} */
    const affectedGroups = [
      ['first_affected', productStatus?.first_affected ?? []],
      ['known_affected', productStatus?.known_affected ?? []],
      ['last_affected', productStatus?.last_affected ?? []],
    ]
    for (const [group, productIds] of affectedGroups) {
      productIds.forEach((productId, productIdIndex) => {
        if (!productIdsWithCvssV4.has(productId)) {
          ctx.infos.push({
            instancePath: `/vulnerabilities/${vulnerabilityIndex}/product_status/${group}/${productIdIndex}`,
            message: informativeMessages['6.3.12'].productNotCoveredByCvssV4,
          })
        }
      })
    }
  })

  return ctx
}
