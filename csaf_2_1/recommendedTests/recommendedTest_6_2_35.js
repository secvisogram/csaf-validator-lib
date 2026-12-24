import { jtdAjv as ajv } from '#lib/jtdAjv.js'
import {
  isSpecialPurposeSsvcNamespace,
  isUnregisteredNamespace,
} from '../shared/ssvcNamespaces.js'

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
            tlp: {
              additionalProperties: true,
              properties: {
                label: { type: 'string' },
              },
            },
          },
        },
      },
    },
    vulnerabilities: {
      elements: {
        additionalProperties: true,
        optionalProperties: {
          metrics: {
            elements: {
              additionalProperties: true,
              optionalProperties: {
                content: {
                  additionalProperties: true,
                  optionalProperties: {
                    ssvc_v2: {
                      additionalProperties: true,
                      optionalProperties: {
                        selections: {
                          elements: {
                            additionalProperties: true,
                            optionalProperties: {
                              namespace: {
                                type: 'string',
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
        },
      },
    },
  },
})

const validate = ajv.compile(inputSchema)

/**
 * This implements the recommended test 6.2.35 of the CSAF 2.1 standard.
 *
 * @param {any} doc
 */
export function recommendedTest_6_2_35(doc) {
  /** @type {Array<{ message: string; instancePath: string }>} */
  const warnings = []
  const context = { warnings }

  if (!validate(doc)) {
    return context
  }

  if (doc.document.distribution.tlp.label !== 'CLEAR') {
    return context
  }
  doc.vulnerabilities?.forEach((vulnerability, vulnerabilityIndex) => {
    vulnerability.metrics?.forEach((metric, metricIndex) => {
      const selections = metric.content?.ssvc_v2?.selections || []
      selections.forEach((selection, selectionIndex) => {
        if (!selection?.namespace) return
        const instancePath = `/vulnerabilities/${vulnerabilityIndex}/metrics/${metricIndex}/content/ssvc_v2/selections/${selectionIndex}/namespace`
        if (isSpecialPurposeSsvcNamespace(selection.namespace)) {
          context.warnings.push({
            message: recommendedMessages['6.2.35'].theNamespaceIsReserved(
              selection.namespace
            ),
            instancePath,
          })
        } else if (isUnregisteredNamespace(selection.namespace)) {
          context.warnings.push({
            message: recommendedMessages['6.2.35'].theNamespaceIsAn(
              selection.namespace
            ),
            instancePath,
          })
        }
      })
    })
  })

  return context
}
