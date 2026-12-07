const PRERELEASE_SUFFIX = /\d[-.+][a-z]/i
const CONSTRAINT = /^(<=|>=|!=|<|>|=)?\s*([^<>=!|*\s]+)$/

/**
 * @typedef {{ op: '<' | '<=' | '>' | '>=' | '!=' | '=', version: string }} Constraint
 */

/**
 * Parses a product version range in the legacy "vls" syntax.
 *
 * @param {string} range
 * @returns {Constraint[] | undefined} `undefined` if the range is not valid vls
 */
function parseVls(range) {
  if (/^\s*vers:/.test(range)) return undefined
  /** @type {Constraint[]} */
  const constraints = []
  for (const part of range.split('|')) {
    const match = CONSTRAINT.exec(part.trim())
    if (!match || !/[a-z0-9]/i.test(match[2])) return undefined
    constraints.push({
      op: /** @type {Constraint['op']} */ (match[1] ?? '='),
      version: match[2],
    })
  }
  return constraints
}

/** @type {Map<string, { prerelease: boolean, segments: string[] }>} */
const tokenCache = new Map()

/** @param {string} version */
function tokenize(version) {
  let tokens = tokenCache.get(version)
  if (tokens === undefined) {
    tokens = {
      prerelease: PRERELEASE_SUFFIX.test(version),
      segments: Array.from(version.matchAll(/\d+|[a-z]+/gi), (m) => m[0]),
    }
    tokenCache.set(version, tokens)
  }
  return tokens
}

/**
 * Best-effort comparison of versions of unknown scheme. Numeric segments
 * compare numerically, alphabetic ones case-insensitively. A missing segment
 * counts as `0`, or as smaller than an alphabetic one (`10.9` < `10.9a`).
 * Prerelease-like versions (`2.0.0-rc1`) are not comparable.
 *
 * @param {string} a
 * @param {string} b
 * @returns {number | undefined} `undefined` if the versions are not comparable
 */
function compareVersions(a, b) {
  const tokensA = tokenize(a)
  const tokensB = tokenize(b)
  if (tokensA.prerelease || tokensB.prerelease) return undefined
  const segmentsA = tokensA.segments
  const segmentsB = tokensB.segments
  const length = Math.max(segmentsA.length, segmentsB.length)

  for (let i = 0; i < length; i++) {
    const segmentA = segmentsA[i]
    const segmentB = segmentsB[i]
    const numericA = segmentA === undefined || /^\d/.test(segmentA)
    const numericB = segmentB === undefined || /^\d/.test(segmentB)

    if (segmentA === undefined && !numericB) return -1
    if (segmentB === undefined && !numericA) return 1
    if (numericA !== numericB) return undefined

    let result
    if (numericA) {
      const x = segmentA ?? '0'
      const y = segmentB ?? '0'
      // BigInt is only needed for numbers beyond the safe integer range
      const diff =
        x.length < 16 && y.length < 16
          ? Number(x) - Number(y)
          : BigInt(x) - BigInt(y)
      result = diff < 0 ? -1 : diff > 0 ? 1 : 0
    } else {
      const lowerA = segmentA.toLowerCase()
      const lowerB = segmentB.toLowerCase()
      result = lowerA < lowerB ? -1 : lowerA > lowerB ? 1 : 0
    }
    if (result !== 0) return result
  }
  return 0
}

/**
 * Compares purely numeric versions like `1.2.3`, which are always comparable.
 *
 * @param {string} a
 * @param {string} b
 * @returns {number}
 */
export function compareNumericVersions(a, b) {
  return compareVersions(a, b) ?? 0
}

/**
 * Closed hull of the versions a vls range can match, `undefined` means open.
 *
 * @param {string} range
 * @returns {{ lo: string | undefined, hi: string | undefined } | undefined}
 *   `undefined` if the range is invalid or has non-numeric versions
 */
export function vlsBounds(range) {
  const constraints = parseVls(range)
  if (!constraints) return undefined
  if (!constraints.every((c) => /^\d+(\.\d+)*$/.test(c.version))) {
    return undefined
  }
  if (constraints.some((c) => c.op === '!=')) {
    return { lo: undefined, hi: undefined }
  }
  const versions = constraints.map((c) => c.version)
  const min = versions.reduce((a, b) =>
    compareNumericVersions(a, b) <= 0 ? a : b
  )
  const max = versions.reduce((a, b) =>
    compareNumericVersions(a, b) >= 0 ? a : b
  )
  const at = (/** @type {string} */ v) =>
    constraints.filter((c) => compareVersions(c.version, v) === 0)
  return {
    lo: at(min).some((c) => c.op === '<' || c.op === '<=') ? undefined : min,
    hi: at(max).some((c) => c.op === '>' || c.op === '>=') ? undefined : max,
  }
}

/**
 * Sorts and deduplicates versions.
 *
 * @param {string[]} versions
 * @returns {string[] | undefined} `undefined` if any two versions are not comparable
 */
function sortVersions(versions) {
  for (let i = 0; i < versions.length; i++) {
    for (let j = i + 1; j < versions.length; j++) {
      if (compareVersions(versions[i], versions[j]) === undefined) {
        return undefined
      }
    }
  }
  const sorted = [...versions].sort(
    (a, b) => /** @type {number} */ (compareVersions(a, b))
  )
  return sorted.filter(
    (version, i) => i === 0 || compareVersions(sorted[i - 1], version) !== 0
  )
}

/**
 * Checks whether the position `position` on the version line satisfies the
 * constraint. The line consists of alternating gaps and points: the point of
 * boundary `k` is at position `2k + 1`, gaps are at even positions.
 *
 * @param {Constraint} constraint
 * @param {string[]} boundaries sorted boundary versions
 * @param {number} position
 */
function satisfies({ op, version }, boundaries, position) {
  const point =
    2 * boundaries.findIndex((b) => compareVersions(b, version) === 0) + 1
  switch (op) {
    case '<':
      return position < point
    case '<=':
      return position <= point
    case '>':
      return position > point
    case '>=':
      return position >= point
    case '=':
      return position === point
    case '!=':
      return position !== point
  }
}

/**
 * Evaluates whether a position on the version line is within the range.
 * Lower bounds (`>`, `>=`) paired with the following upper bound (`<`, `<=`)
 * form intervals; a leading lone upper bound starts at negative infinity and
 * a trailing lone lower bound ends at positive infinity.
 *
 * @param {Constraint[]} constraints
 * @param {string[]} boundaries
 * @param {number} position
 */
function inRange(constraints, boundaries, position) {
  const sat = (/** @type {Constraint} */ c) =>
    satisfies(c, boundaries, position)

  if (constraints.some((c) => c.op === '!=' && !sat(c))) return false
  if (constraints.some((c) => c.op === '=' && sat(c))) return true

  const bounds = constraints
    .filter((c) => c.op !== '=' && c.op !== '!=')
    .sort(
      (a, b) => /** @type {number} */ (compareVersions(a.version, b.version))
    )
  if (bounds.length === 0) {
    return constraints.every((c) => c.op === '!=')
  }

  /** @type {Constraint | undefined} */
  let lower
  for (const bound of bounds) {
    if (bound.op === '>' || bound.op === '>=') {
      lower = bound
    } else {
      if ((!lower || sat(lower)) && sat(bound)) return true
      lower = undefined
    }
  }
  return lower !== undefined && sat(lower)
}

/**
 * Candidate versions for a gap between two sorted boundaries. `index` is the
 * index of the boundary above the gap.
 *
 * @param {string[]} boundaries
 * @param {number} index
 * @returns {string[]}
 */
function versionsInGap(boundaries, index) {
  if (index > 0) {
    const lower = boundaries[index - 1]
    const candidates = [`${lower}a`]
    for (let zeros = 0; zeros <= 5; zeros++) {
      candidates.push(`${lower}.${'0.'.repeat(zeros)}1`)
    }
    return candidates
  }
  // below the first boundary: lower one numeric segment and cut the rest off
  const { segments } = tokenize(boundaries[0])
  /** @type {string[]} */
  const candidates = []
  segments.forEach((segment, i) => {
    if (/^\d+$/.test(segment) && BigInt(segment) > 0n) {
      const lowered = String(BigInt(segment) - 1n)
      candidates.push([...segments.slice(0, i), lowered].join('.'))
    }
  })
  return candidates
}

/**
 * Determines whether two product version ranges in the legacy "vls" syntax
 * (e.g. `>2.1.0|<4.2.0`) overlap, i.e. whether at least one version exists
 * that is in both ranges.
 *
 * This is a best-effort implementation, as the versions have no known scheme.
 * An overlap is only reported if a version exists that is in both ranges.
 * If a range is not valid vls or the versions cannot be compared, `false` is
 * returned, so no false positives are reported.
 *
 * @param {string} a
 * @param {string} b
 * @returns {boolean}
 */
export function vlsRangesOverlap(a, b) {
  const constraintsA = parseVls(a)
  const constraintsB = parseVls(b)
  if (!constraintsA || !constraintsB) return false

  const boundaries = sortVersions(
    [...constraintsA, ...constraintsB].map((c) => c.version)
  )
  const boundariesA = sortVersions(constraintsA.map((c) => c.version))
  const boundariesB = sortVersions(constraintsB.map((c) => c.version))
  if (!boundaries || !boundariesA || !boundariesB) return false
  const rangeA = { constraints: constraintsA, boundaries: boundariesA }
  const rangeB = { constraints: constraintsB, boundaries: boundariesB }

  for (let position = 0; position <= 2 * boundaries.length; position++) {
    if (
      !inRange(constraintsA, boundaries, position) ||
      !inRange(constraintsB, boundaries, position)
    ) {
      continue
    }
    // odd positions are boundary versions, even positions are gaps
    if (position % 2 === 1) return true
    const versions = versionsInGap(boundaries, position / 2)
    if (versions.some((v) => contains(rangeA, v) && contains(rangeB, v))) {
      return true
    }
  }
  return false
}

/**
 * Creates a memoized check whether a single version lies within a vls range.
 * Ranges are parsed once; each version is only compared against the boundaries
 * of the range, without building a combined boundary list.
 *
 * Returns `false` if the range is not valid vls or the versions are not
 * comparable, like {@link vlsRangesOverlap}.
 *
 * @returns {(range: string, version: string) => boolean}
 */
export function createVlsContainsChecker() {
  /** @type {Map<string, { constraints: Constraint[], boundaries: string[] } | null>} */
  const ranges = new Map()
  /** @type {Map<string, Map<string, boolean>>} */
  const results = new Map()

  /** @param {string} range */
  const prepare = (range) => {
    let prepared = ranges.get(range)
    if (prepared === undefined) {
      const constraints = parseVls(range)
      const boundaries =
        constraints && sortVersions(constraints.map((c) => c.version))
      prepared = constraints && boundaries ? { constraints, boundaries } : null
      ranges.set(range, prepared)
    }
    return prepared
  }

  return (range, version) => {
    let byVersion = results.get(range)
    if (byVersion === undefined) {
      byVersion = new Map()
      results.set(range, byVersion)
    }
    let result = byVersion.get(version)
    if (result === undefined) {
      result = contains(prepare(range), version.trim())
      byVersion.set(version, result)
    }
    return result
  }
}

/**
 * @param {{ constraints: Constraint[], boundaries: string[] } | null} prepared
 * @param {string} version
 * @returns {boolean}
 */
function contains(prepared, version) {
  if (!prepared || !/^[^<>=!|*\s]+$/.test(version)) return false
  if (!/[a-z0-9]/i.test(version)) return false
  const { constraints, boundaries } = prepared

  let below = 0
  let equal = false
  for (const boundary of boundaries) {
    const comparison = compareVersions(boundary, version)
    if (comparison === undefined) return false
    if (comparison < 0) below++
    else if (comparison === 0) equal = true
  }
  const position = equal ? 2 * below + 1 : 2 * below
  return inRange(constraints, boundaries, position)
}

/**
 * Creates a memoized version of {@link vlsRangesOverlap}. The result is
 * symmetric, so a pair is cached regardless of argument order.
 *
 * @returns {(a: string, b: string) => boolean}
 */
export function createVlsOverlapChecker() {
  /** @type {Map<string, boolean>} */
  const cache = new Map()
  return (a, b) => {
    const key = a < b ? `${a}\u0000${b}` : `${b}\u0000${a}`
    let result = cache.get(key)
    if (result === undefined) {
      result = vlsRangesOverlap(a, b)
      cache.set(key, result)
    }
    return result
  }
}
