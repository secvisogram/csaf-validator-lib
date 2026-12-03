import { jtdAjv as ajv } from '#lib/jtdAjv.js'
import {
  branchSchema,
  collectCtpvrsByProductId,
  collectProductStatusGroupsByProductId,
  isLeaf,
  isPvss,
} from '../shared/productVersionRangeHelper/productVersionRange.js'
import {
  createVersMatcher,
  initVers,
  isValidVers,
} from '../shared/productVersionRangeHelper/versRangesOverlap.js'
import { initVls, isValidVls } from '../shared/productVersionRangeHelper/vls.js'
import { vlsRangesOverlap } from '../shared/productVersionRangeHelper/vlsRangesOverlap.js'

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
    vulnerabilities: {
      elements: {
        additionalProperties: true,
        optionalProperties: {
          product_status: {
            additionalProperties: true,
            optionalProperties: {
              first_affected: { elements: { type: 'string' } },
              first_fixed: { elements: { type: 'string' } },
              fixed: { elements: { type: 'string' } },
              known_affected: { elements: { type: 'string' } },
              known_not_affected: { elements: { type: 'string' } },
              last_affected: { elements: { type: 'string' } },
              recommended: { elements: { type: 'string' } },
              under_investigation: { elements: { type: 'string' } },
              unknown: { elements: { type: 'string' } },
            },
          },
        },
      },
    },
  },
})
const validateInput = ajv.compile(inputSchema)

/**
 * This implements the informative test 6.3.19.3 of the CSAF 2.1 standard.
 *
 * For each item in `/vulnerabilities` all `EPVRPID` (Product IDs of elements with
 * a product version range, "EPVR") in the product status groups are identified.
 * For each `EPVR` it is checked whether sibling elements of `PVSS` (product
 * version siblings that are product leaves) are part of the range and members
 * of the same product status group.
 *
 * Every pair is reported once.
 *
 * @param {unknown} doc
 */
export async function informativeTest_6_3_19_3(doc) {
  const ctx = {
    infos: /** @type {Array<{ instancePath: string; message: string }>} */ ([]),
  }

  if (!validateInput(doc)) {
    return ctx
  }

  const ctpvrsByProductId = collectCtpvrsByProductId(doc.product_tree?.branches)
  if (ctpvrsByProductId.size === 0 || !doc.vulnerabilities?.length) {
    return ctx
  }

  await Promise.all([initVers(), initVls()])

  const versMatcher = createVersMatcher(
    [...ctpvrsByProductId.values()].flatMap((entries) =>
      entries.flatMap(({ siblings }) =>
        siblings.flatMap((sibling) =>
          isPvss(sibling) && isLeaf(sibling) && sibling.name !== undefined
            ? [sibling.name]
            : []
        )
      )
    )
  )

  /** @type {Map<string, Map<string, boolean>>} */
  const containsCache = new Map()
  /**
   * @param {string} range vers or vls
   * @param {string} version
   */
  const contains = (range, version) => {
    let byVersion = containsCache.get(range)
    if (!byVersion) {
      byVersion = new Map()
      containsCache.set(range, byVersion)
    }
    let result = byVersion.get(version)
    if (result === undefined) {
      result = isValidVers(range)
        ? versMatcher(range, version)
        : vlsRangesOverlap(range, `=${version}`)
      byVersion.set(version, result)
    }
    return result
  }

  doc.vulnerabilities.forEach((vulnerability, vulnerabilityIndex) => {
    const productStatus = vulnerability.product_status
    if (!productStatus) return

    const productStatusGroupsByProductId =
      collectProductStatusGroupsByProductId(productStatus)

    /** @type {Set<string>} */
    const reportedPairs = new Set()

    for (const [productId, groups] of productStatusGroupsByProductId) {
      for (const productCtpvr of ctpvrsByProductId.get(productId) ?? []) {
        const rangeName = productCtpvr.ctpvr.name
        if (
          rangeName === undefined ||
          !(isValidVers(rangeName) || isValidVls(rangeName))
        ) {
          continue
        }

        // PVSS (leaves)
        const pvssSiblings = productCtpvr.siblings.filter(
          (sibling) => isPvss(sibling) && isLeaf(sibling)
        )

        for (const sibling of pvssSiblings) {
          const siblingProductId = /** @type {string} */ (sibling.productId)
          const siblingGroups =
            productStatusGroupsByProductId.get(siblingProductId)
          // Siblings that are not referenced in the product status groups are
          // irrelevant.
          if (
            siblingGroups === undefined ||
            sibling.name === undefined ||
            siblingProductId === productId
          ) {
            continue
          }
          const sharesGroup = [...groups].some((group) =>
            siblingGroups.has(group)
          )
          if (!sharesGroup || !contains(rangeName, sibling.name)) {
            continue
          }

          const pair = JSON.stringify([productId, siblingProductId].sort())
          if (reportedPairs.has(pair)) continue
          reportedPairs.add(pair)

          ctx.infos.push({
            instancePath: `/vulnerabilities/${vulnerabilityIndex}/product_status`,
            message:
              `Product version "${sibling.name}" of ${siblingProductId} is ` +
              `part of the product version range "${rangeName}" of ` +
              `${productId} and both belong to the same product status group.`,
          })
        }
      }
    }
  })

  return ctx
}
