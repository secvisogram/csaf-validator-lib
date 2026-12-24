import { jtdAjv as ajv } from '#lib/jtdAjv.js'
import { informativeMessages } from '../messages/informativeMessages.js'
import {
  branchSchema,
  collectCtpvrsByProductId,
  hasOnlyBranches,
  isPvss,
} from '../shared/productVersionRangeHelper/productVersionRange.js'
import {
  createVersMatcher,
  initVers,
  isValidVers,
} from '../shared/productVersionRangeHelper/versRangesOverlap.js'
import { initVls, isValidVls } from '../shared/productVersionRangeHelper/vls.js'
import { createVlsContainsChecker } from '../shared/productVersionRangeHelper/vlsRangesOverlap.js'

const inputSchema = /** @type {const} */ ({
  additionalProperties: true,
  optionalProperties: {
    product_tree: {
      additionalProperties: true,
      optionalProperties: {
        branches: {
          elements: branchSchema,
        },
      },
    },
  },
})
const validateInput = ajv.compile(inputSchema)

/**
 * This implements the informative test 6.3.19.5 of the CSAF 2.1 standard.
 *
 * For each element with a product version range (`EPVR`) in `/product_tree/branches`
 * it is checked that the product versions of sibling elements of the range
 * that only have `branches` (`PVSS+b`) are not part of the product version range (`CTPVR`).
 *
 * Every product version is reported once per range.
 *
 * @param {unknown} doc
 */
export async function informativeTest_6_3_19_5(doc) {
  const ctx = {
    infos: /** @type {Array<{ instancePath: string; message: string }>} */ ([]),
  }

  if (!validateInput(doc)) {
    return ctx
  }

  const ctpvrsByProductId = collectCtpvrsByProductId(doc.product_tree?.branches)
  if (ctpvrsByProductId.size === 0) {
    return ctx
  }

  await Promise.all([initVers(), initVls()])

  const versMatcher = createVersMatcher(
    [...ctpvrsByProductId.values()].flatMap((entries) =>
      entries.flatMap(({ siblings }) =>
        siblings.flatMap((sibling) =>
          isPvss(sibling) &&
          hasOnlyBranches(sibling) &&
          sibling.name !== undefined
            ? [sibling.name]
            : []
        )
      )
    )
  )

  const vlsContains = createVlsContainsChecker()
  /**
   * @param {string} range vers or vls
   * @param {string} version
   */
  const contains = (range, version) =>
    isValidVers(range)
      ? versMatcher(range, version)
      : vlsContains(range, version)

  // A range is shared by all products below it, so each finding is reported once.
  /** @type {Set<string>} */
  const reported = new Set()

  for (const entries of ctpvrsByProductId.values()) {
    for (const { ctpvr, siblings } of entries) {
      const rangeName = ctpvr.name
      if (
        rangeName === undefined ||
        !(isValidVers(rangeName) || isValidVls(rangeName))
      ) {
        continue
      }

      for (const sibling of siblings) {
        if (
          !isPvss(sibling) ||
          !hasOnlyBranches(sibling) ||
          sibling.name === undefined ||
          !contains(rangeName, sibling.name)
        ) {
          continue
        }

        const key = `${sibling.namePath}\n${ctpvr.namePath}`
        if (reported.has(key)) continue
        reported.add(key)

        ctx.infos.push({
          instancePath: sibling.namePath,
          message: informativeMessages['6.3.19.5'].versionInSiblingRange(
            sibling.name,
            rangeName
          ),
        })
      }
    }
  }

  return ctx
}
