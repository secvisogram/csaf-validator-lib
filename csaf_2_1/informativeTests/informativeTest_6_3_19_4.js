import { jtdAjv as ajv } from '#lib/jtdAjv.js'
import { informativeMessages } from '../messages/informativeMessages.js'
import { branchSchema } from '../shared/productVersionRangeHelper/productVersionRange.js'
import { findBranchSiblingOverlaps } from '../shared/productVersionRangeHelper/branchSiblingOverlaps.js'
import { initVers } from '../shared/productVersionRangeHelper/versRangesOverlap.js'
import { initVls } from '../shared/productVersionRangeHelper/vls.js'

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
 * This implements the informative test 6.3.19.4 of the CSAF 2.1 standard.
 *
 * It is checked that product version ranges in the VERS or "vls" syntax in `/product_tree/branches`
 * do not overlap with sibling product version ranges that only have `branches` (`PVRSS+b`).
 *
 * @param {unknown} doc
 */
export async function informativeTest_6_3_19_4(doc) {
  const ctx = {
    infos: /** @type {Array<{ instancePath: string; message: string }>} */ ([]),
  }

  if (!validateInput(doc) || !doc.product_tree?.branches?.length) {
    return ctx
  }

  await Promise.all([initVers(), initVls()])

  for (const { instancePath, range, other } of findBranchSiblingOverlaps(
    doc.product_tree.branches
  )) {
    ctx.infos.push({
      instancePath,
      message: informativeMessages['6.3.19.4'].rangesOverlap(other, range),
    })
  }

  return ctx
}
