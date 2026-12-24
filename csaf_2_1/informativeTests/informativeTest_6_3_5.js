import { walkHashes } from '../shared/csafHelpers/walkHashes.js'
import { informativeMessages } from '../messages/informativeMessages.js'

/**
 * This implements the informative test 6.3.5 of the CSAF 2.1 standard.
 * @param {unknown} doc
 * @returns
 */
export function informativeTest_6_3_5(doc) {
  const ctx = {
    infos: /** @type {Array<{ message: string; instancePath: string }>} */ ([]),
  }

  walkHashes(doc, ({ path, hash }) => {
    hash.file_hashes.forEach((fileHash, fileHashIndex) => {
      if (typeof fileHash.value === 'string' && fileHash.value.length < 64) {
        ctx.infos.push({
          instancePath: `${path}/${fileHashIndex}/value`,
          message: informativeMessages['6.3.5'].hashTooShort(
            fileHash.value.length
          ),
        })
      }
    })
  })

  return ctx
}
