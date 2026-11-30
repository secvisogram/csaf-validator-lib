import { Ajv } from 'ajv/dist/jtd.js'
import { branchSchema } from '../shared/productVersionRangeHelper/productVersionRange.js'
import { findBranchSiblingOverlaps } from '../shared/productVersionRangeHelper/branchSiblingOverlaps.js'
import { initVers } from '../shared/productVersionRangeHelper/versRangesOverlap.js'
import { initVls } from '../shared/productVersionRangeHelper/vls.js'

const ajv = new Ajv()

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
 * It is checked that product versions of sibling elements that only have
 * `branches` (`PVSS+b`) are not part of a product version range in the VERS
 * or "vls" syntax in `/product_tree/branches`.
 *
 * @param {unknown} doc
 */
export async function informativeTest_6_3_19_5(doc) {
  const ctx = {
    infos: /** @type {Array<{ instancePath: string; message: string }>} */ ([]),
  }

  if (!validateInput(doc) || !doc.product_tree?.branches?.length) {
    return ctx
  }

  await Promise.all([initVers(), initVls()])

  for (const { instancePath, range, version } of findBranchSiblingOverlaps(
    doc.product_tree.branches
  )) {
    ctx.infos.push({
      instancePath,
      message: `Product version range "${range}" contains the sibling product version "${version}".`,
    })
  }

  return ctx
}
