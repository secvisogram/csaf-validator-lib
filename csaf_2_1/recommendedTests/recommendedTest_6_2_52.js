import { walkHashes } from '../shared/csafHelpers/walkHashes.js'
import {
  ALGORITHMS_IN_SPEC,
  SECURE_ALGORITHMS,
} from '../shared/csafHelpers/hashAlgorithms.js'

import { recommendedMessages } from '../messages/recommendedMessages.js'

/**
 * This implements the recommended test 6.2.52 of the CSAF 2.1 standard.
 *
 * @param {unknown} doc
 */
export function recommendedTest_6_2_52(doc) {
  const ctx = {
    warnings:
      /** @type {Array<{ instancePath: string; message: string }>} */ ([]),
  }

  walkHashes(doc, ({ path, hash }) => {
    hash.file_hashes.forEach((fileHash, fileHashIndex) => {
      const { algorithm } = fileHash
      if (typeof algorithm !== 'string') return

      const instancePath = `${path}/${fileHashIndex}/algorithm`

      if (ALGORITHMS_IN_SPEC.has(algorithm)) {
        if (!SECURE_ALGORITHMS.has(algorithm)) {
          ctx.warnings.push({
            instancePath,
            message:
              recommendedMessages['6.2.52'].theHashAlgorithmIs(algorithm),
          })
        }
      } else {
        ctx.warnings.push({
          instancePath,
          message: recommendedMessages['6.2.52'].theHashAlgorithmIs2(algorithm),
        })
      }
    })
  })

  return ctx
}
