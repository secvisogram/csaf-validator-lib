import { jtdAjv as ajv } from '#lib/jtdAjv.js'
import { branchSchema } from './productVersionRange.js'
import { createVersOverlapChecker, isValidVers } from './versRangesOverlap.js'
import { isValidVls } from './vls.js'
import {
  compareNumericVersions,
  createVlsOverlapChecker,
  vlsBounds,
} from './vlsRangesOverlap.js'

const validateBranch = ajv.compile(branchSchema)

/**
 * @typedef {{
 *   index: number
 *   name: string
 *   syntax: 'vers' | 'vls'
 *   hasBranches: boolean
 * }} SiblingRange
 */

/** @type {(compare: (a: any, b: any) => number) => (a: any, b: any) => number} */
const withOpenEnds = (compare) => (a, b) => {
  if (a === b) return 0
  if (a === -Infinity || b === Infinity) return -1
  if (a === Infinity || b === -Infinity) return 1
  return compare(a, b)
}

/**
 * Pairs of positions in `ranges` whose hulls (lowest to highest boundary)
 * intersect. Ranges without a hull are paired with all others.
 *
 * @param {SiblingRange[]} ranges
 * @param {ReturnType<typeof createVersOverlapChecker>} versChecker
 * @returns {Array<[number, number]>}
 */
function candidatePairs(ranges, versChecker) {
  /** @type {Map<string, Array<{ position: number, lo: any, hi: any }>>} */
  const groups = new Map()
  /** @type {number[]} */
  const withoutHull = []
  const addHull = (/** @type {string} */ group, /** @type {any} */ hull) => {
    const hulls = groups.get(group) ?? []
    hulls.push(hull)
    groups.set(group, hulls)
  }

  ranges.forEach(({ name, syntax }, position) => {
    if (syntax === 'vers') {
      const bounds = versChecker.bounds(name)
      if (bounds === undefined) withoutHull.push(position)
      else if (bounds !== null) {
        addHull(`vers:${bounds.scheme}`, {
          position,
          lo: bounds.start,
          hi: bounds.end,
        })
      }
    } else {
      const bounds = vlsBounds(name)
      if (bounds === undefined) withoutHull.push(position)
      else {
        addHull('vls', {
          position,
          lo: bounds.lo ?? -Infinity,
          hi: bounds.hi ?? Infinity,
        })
      }
    }
  })

  const earlierByLater = ranges.map(() => new Set())
  const addPair = (/** @type {number} */ a, /** @type {number} */ b) =>
    earlierByLater[Math.max(a, b)].add(Math.min(a, b))

  for (const [group, hulls] of groups) {
    const isVls = group === 'vls'
    const compare = withOpenEnds(
      isVls ? compareNumericVersions : (/** @type {number} */ a, b) => a - b
    )
    hulls.sort((a, b) => compare(a.lo, b.lo))

    let open = /** @type {typeof hulls} */ ([])
    for (const hull of hulls) {
      // vers hulls are half-open, vls hulls are closed
      open = open.filter((other) => {
        const order = compare(other.hi, hull.lo)
        return isVls ? order >= 0 : order > 0
      })
      open.forEach((other) => addPair(other.position, hull.position))
      open.push(hull)
    }
  }

  for (const position of withoutHull) {
    ranges.forEach((_, other) => {
      if (other !== position) addPair(position, other)
    })
  }

  return earlierByLater.flatMap((earlier, later) =>
    [...earlier]
      .sort((a, b) => a - b)
      .map((e) => /** @type {[number, number]} */ ([e, later]))
  )
}

/**
 * Finds overlapping sibling product version ranges in the VERS or the legacy "vls" syntax on the same level
 * where at least one of the two only has `branches` (`PVRSS+b`). Pairs of two leaf ranges are not reported.
 * Ranges of different syntaxes are not compared. Requires that `initVers` and `initVls` have been awaited before.
 *
 * Each overlapping pair is returned once, with the `/name` of the later sibling as `instancePath`.
 *
 * @param {unknown[] | undefined} branches the `/product_tree/branches` of a document
 * @returns {Array<{ instancePath: string; range: string; other: string }>}
 */
export function findBranchSiblingOverlaps(branches) {
  const vlsOverlaps = createVlsOverlapChecker()
  /** @type {Array<{ instancePath: string; range: string; other: string }>} */
  const found = []

  /**
   * @param {unknown[] | undefined} level
   * @param {string} basePath
   */
  const walk = (level, basePath) => {
    if (!Array.isArray(level)) return

    /** @type {SiblingRange[]} */
    const ranges = []
    level.forEach((branch, index) => {
      if (!validateBranch(branch)) return
      if (
        branch.category === 'product_version_range' &&
        branch.name !== undefined
      ) {
        const hasBranches = branch.branches !== undefined
        if (isValidVers(branch.name)) {
          ranges.push({
            index,
            name: branch.name,
            syntax: 'vers',
            hasBranches,
          })
        } else if (isValidVls(branch.name)) {
          ranges.push({
            index,
            name: branch.name,
            syntax: 'vls',
            hasBranches,
          })
        }
      }
      walk(branch.branches, `${basePath}/${index}/branches`)
    })

    const versOverlaps = createVersOverlapChecker(
      ranges.filter((r) => r.syntax === 'vers').map((r) => r.name)
    )
    const overlaps = { vers: versOverlaps, vls: vlsOverlaps }

    for (const [earlier, later] of candidatePairs(ranges, versOverlaps)) {
      const [a, b] = [ranges[earlier], ranges[later]]
      if (!a.hasBranches && !b.hasBranches) continue
      if (a.syntax === b.syntax && overlaps[b.syntax](a.name, b.name)) {
        found.push({
          instancePath: `${basePath}/${b.index}/name`,
          range: a.name,
          other: b.name,
        })
      }
    }
  }

  walk(branches, '/product_tree/branches')
  return found
}
