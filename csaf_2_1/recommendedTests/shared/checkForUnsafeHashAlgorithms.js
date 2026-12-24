import { jtdAjv as ajv } from '#lib/jtdAjv.js'
import { walkHashes } from '../../shared/csafHelpers/walkHashes.js'

const hashSchema = /** @type {const} */ ({
  additionalProperties: true,
  properties: {
    file_hashes: {
      elements: {
        additionalProperties: true,
        properties: {},
      },
    },
  },
})

const validateHash = ajv.compile(hashSchema)

/**
 * @param {unknown} doc
 * @param {string} hashName
 * @param {(hashName: string) => string} buildMessage
 */
export default function checkForUnsafeHashAlgorithms(
  doc,
  hashName,
  buildMessage
) {
  const ctx = {
    warnings:
      /** @type {Array<{ instancePath: string; message: string }>} */ ([]),
  }

  walkHashes(doc, ({ path, hash }) => {
    if (!validateHash(hash)) return
    const hashSet = getHashAlgorithmSet(hash)
    if (hashSet.has(hashName) && hashSet.size === 1) {
      ctx.warnings.push({
        instancePath: path,
        message: buildMessage(hashName),
      })
    }
  })

  return ctx
}

/**
 *
 * @param {{ file_hashes: Array<{ algorithm?: unknown }> }} hash
 * @returns
 */
function getHashAlgorithmSet(hash) {
  return new Set(
    hash.file_hashes
      .map((h) => h.algorithm)
      .filter(
        /** @returns {v is string} */
        (v) => typeof v === 'string'
      )
  )
}
