import { Ajv } from 'ajv/dist/jtd.js'
import { branchSchema } from './productVersionRange.js'
import { createVersOverlapChecker, isValidVers } from './versRangesOverlap.js'
import { isValidVls } from './vls.js'
import { createVlsOverlapChecker } from './vlsRangesOverlap.js'

const ajv = new Ajv()
const validateBranch = ajv.compile(branchSchema)

/**
 * @typedef {import('ajv/dist/core.js').JTDDataType<typeof branchSchema>} Branch
 */

/**
 * Finds overlapping `PVRSS+b` siblings: product version ranges in the VERS
 * or the legacy "vls" syntax that only have `branches` and are on the same
 * level. Ranges of different syntaxes are not compared. Requires that
 * `initVers` and `initVls` have been awaited before.
 *
 * Each overlapping pair is returned once, with the `/name` of the later
 * sibling as `instancePath`.
 *
 * @param {unknown[] | undefined} branches the `/product_tree/branches` of a document
 * @returns {Array<{ instancePath: string; range: string; other: string }>}
 */
export function findBranchSiblingOverlaps(branches) {
  const overlapCheckers = {
    vers: createVersOverlapChecker(),
    vls: createVlsOverlapChecker(),
  }
  /** @type {Array<{ instancePath: string; range: string; other: string }>} */
  const found = []

  /**
   * @param {unknown[] | undefined} level
   * @param {string} basePath
   */
  const walk = (level, basePath) => {
    if (!Array.isArray(level)) return

    /** @type {Array<{ index: number; name: string; syntax: 'vers' | 'vls' }>} */
    const ranges = []
    level.forEach((branch, index) => {
      if (!validateBranch(branch)) return
      if (
        branch.category === 'product_version_range' &&
        branch.branches !== undefined &&
        branch.name !== undefined
      ) {
        if (isValidVers(branch.name)) {
          ranges.push({ index, name: branch.name, syntax: 'vers' })
        } else if (isValidVls(branch.name)) {
          ranges.push({ index, name: branch.name, syntax: 'vls' })
        }
      }
      walk(branch.branches, `${basePath}/${index}/branches`)
    })

    ranges.forEach((later, position) => {
      for (const earlier of ranges.slice(0, position)) {
        if (
          earlier.syntax === later.syntax &&
          overlapCheckers[later.syntax](earlier.name, later.name)
        ) {
          found.push({
            instancePath: `${basePath}/${later.index}/name`,
            range: earlier.name,
            other: later.name,
          })
        }
      }
    })
  }

  walk(branches, '/product_tree/branches')
  return found
}
