import { Ajv } from 'ajv/dist/jtd.js'
import { branchSchema } from './productVersionRange.js'
import { isValidVers, versContains } from './versRangesOverlap.js'
import { isValidVls } from './vls.js'
import { vlsRangesOverlap } from './vlsRangesOverlap.js'

const ajv = new Ajv()
const validateBranch = ajv.compile(branchSchema)

/**
 * Finds product versions of `PVSS+b` siblings (category `product_version`
 * with only `branches`) that are part of a sibling product version range
 * that only has `branches` (`PVRSS+b`). Ranges in the VERS and the legacy
 * "vls" syntax are supported. Requires that `initVers` and `initVls` have
 * been awaited before.
 *
 * Each containment is reported at the `/name` of the range.
 *
 * @param {unknown[] | undefined} branches the `/product_tree/branches` of a document
 * @returns {Array<{ instancePath: string; range: string; version: string }>}
 */
export function findBranchSiblingOverlaps(branches) {
  /** @type {Array<{ instancePath: string; range: string; version: string }>} */
  const found = []

  /**
   * @param {unknown[] | undefined} level
   * @param {string} basePath
   */
  const walk = (level, basePath) => {
    if (!Array.isArray(level)) return

    /** @type {Array<{ index: number; name: string; syntax: 'vers' | 'vls' }>} */
    const ranges = []
    /** @type {string[]} */
    const versions = []
    level.forEach((branch, index) => {
      if (!validateBranch(branch)) return
      if (branch.branches !== undefined && branch.name !== undefined) {
        if (branch.category === 'product_version') {
          versions.push(branch.name)
        } else if (branch.category === 'product_version_range') {
          if (isValidVers(branch.name)) {
            ranges.push({ index, name: branch.name, syntax: 'vers' })
          } else if (isValidVls(branch.name)) {
            ranges.push({ index, name: branch.name, syntax: 'vls' })
          }
        }
      }
      walk(branch.branches, `${basePath}/${index}/branches`)
    })

    for (const { index, name, syntax } of ranges) {
      for (const version of versions) {
        const contained =
          syntax === 'vers'
            ? versContains(name, version)
            : vlsRangesOverlap(name, `=${version}`)
        if (contained) {
          found.push({
            instancePath: `${basePath}/${index}/name`,
            range: name,
            version,
          })
        }
      }
    }
  }

  walk(branches, '/product_tree/branches')
  return found
}
