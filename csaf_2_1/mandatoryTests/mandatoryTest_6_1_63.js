import { walkHashes } from '../shared/csafHelpers/walkHashes.js'
import {
  ALGORITHMS_IN_SPEC,
  HASH_ALGORITHM_LENGTHS,
  VARIABLE_LENGTH_ALGORITHMS,
} from '../shared/csafHelpers/hashAlgorithms.js'
import { mandatoryMessages } from '../messages/mandatoryMessages.js'

/**
 * This implements the mandatory test 6.1.63 of the CSAF 2.1 standard.
 *
 * @param {unknown} doc
 * @returns
 */
export function mandatoryTest_6_1_63(doc) {
  const ctx = {
    errors:
      /** @type {Array<{ instancePath: string; message: string }>} */ ([]),
    warnings:
      /** @type {Array<{ instancePath: string; message: string }>} */ ([]),
    isValid: true,
  }

  walkHashes(doc, ({ path, hash }) => {
    hash.file_hashes.forEach((fileHash, fileHashIndex) => {
      const { algorithm, value } = fileHash
      if (typeof algorithm !== 'string' || typeof value !== 'string') return

      if (VARIABLE_LENGTH_ALGORITHMS.has(algorithm)) {
        // Algorithms with variable length output can't be checked for a
        // fixed expected length.
        return
      }

      const expectedLength = Object.hasOwn(HASH_ALGORITHM_LENGTHS, algorithm)
        ? HASH_ALGORITHM_LENGTHS[algorithm]
        : undefined
      if (expectedLength === undefined) {
        ctx.warnings.push({
          instancePath: `${path}/${fileHashIndex}/algorithm`,
          message: ALGORITHMS_IN_SPEC.has(algorithm)
            ? mandatoryMessages['6.1.63'].algorithmInSpecNotSupported(algorithm)
            : mandatoryMessages['6.1.63'].algorithmNotInSpecNotSupported(
                algorithm
              ),
        })
        return
      }

      if (value.length !== expectedLength) {
        ctx.isValid = false
        ctx.errors.push({
          instancePath: `${path}/${fileHashIndex}/value`,
          message: mandatoryMessages['6.1.63'].wrongHashLength(
            value.length,
            algorithm,
            expectedLength
          ),
        })
      }
    })
  })

  return ctx
}
