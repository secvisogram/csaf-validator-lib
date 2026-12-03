/** @type {Promise<typeof import('@csaf-rs/vers-rs')> | undefined} */
let loading

/** @type {typeof import('@csaf-rs/vers-rs') | undefined} */
let versRs

/**
 * Loads the WebAssembly module of vers-rs. Must be awaited once before
 * `isValidVers` or `versRangesOverlap` are used.
 *
 * @returns {Promise<void>}
 */
export async function initVers() {
  loading ??= load()
  try {
    versRs = await loading
  } catch (error) {
    // do not cache a failed load so that a later call can retry
    loading = undefined
    throw error
  }
}

/**
 * @returns {Promise<typeof import('@csaf-rs/vers-rs')>}
 */
async function load() {
  const lib = await import('@csaf-rs/vers-rs')
  // the node build initializes itself, the browser build has to be initialized
  if (typeof process === 'undefined' || !process.versions?.node) {
    await lib.default()
  }
  return lib
}

/**
 * @typedef {{ versioning_scheme: string, constraints: { comparator: string, version: string }[] }} ParsedVers
 */

/** @type {Map<string, ParsedVers | undefined>} */
const parseCache = new Map()

/**
 * Parses a product version range in the VERS syntax (e.g. vers:semver/>2.1.0|<4.2.0)
 * using vers-rs.
 *
 * @param {string} range
 * @returns {ParsedVers | undefined} `undefined` if the range is not valid VERS
 */
function parseVers(range) {
  const key = range.trim()
  if (parseCache.has(key)) return parseCache.get(key)
  /** @type {ParsedVers | undefined} */
  let parsed
  try {
    parsed = /** @type {ParsedVers} */ (
      /** @type {unknown} */ (versRs?.parse(key))
    )
  } catch {
    parsed = undefined
  }

  if (versRs) {
    parseCache.set(key, parsed)
  }
  return parsed
}

/**
 * Checks whether a product version range is well-formed VERS and uses a
 * versioning scheme supported by vers-rs.
 *
 * @param {string} range
 * @returns {boolean}
 */
export function isValidVers(range) {
  return parseVers(range) !== undefined
}

/**
 * Checks whether `scheme` is a versioning scheme supported by vers-rs.
 *
 * @param {string} scheme
 * @returns {boolean} whether vers-rs can validate versions of this scheme
 */
export function isSupportedVersScheme(scheme) {
  return versRs?.supported_schemes().includes(scheme) ?? false
}

/** Schemes whose versions follow MAJOR.MINOR.PATCH[-PRERELEASE][+BUILD]. */
const SEMVER_LIKE_SCHEMES = new Set(['semver', 'npm', 'cargo', 'dart'])

/**
 * Candidates for dotted numeric versions (e.g. 1.2.3): the next value of the
 * last component and a version with an additional, tiny component.
 *
 * @param {string} version
 * @returns {string[]}
 */
function dottedSuccessor(version) {
  const parts = version.split('.')
  const lastPart = parts[parts.length - 1]
  if (!/^\d+$/.test(lastPart)) return [`${version}.0`, `${version}.0.1`]
  const last = String(BigInt(lastPart) + 1n)
  return [[...parts.slice(0, -1), last].join('.'), `${version}.0.1`]
}

/**
 * For semver, cargo, npm and dart, returns versions that are greater than `version` but smaller than any other
 * version that is greater than `version` and appears as a boundary in a range,
 * so that they represent the gap behind `version`.
 *
 * @param {string} version
 * @returns {string[]}
 */
function semverSuccessor(version) {
  const core = version.split('+')[0]
  if (core.includes('-')) return [`${core}.0`]
  const [major, minor, patch] = core.split('.')
  return [
    `${major}.${minor}.${BigInt(patch) + 1n}-0`,
    `${major}.${BigInt(minor) + 1n}.0-0`,
  ]
}

/**
 * Returns versions that are greater than `version` but smaller than any other
 * version that is greater than `version` and appears as a boundary in a range,
 * so that they represent the gap behind `version`.
 *
 * @param {string} scheme
 * @param {string} version
 * @returns {string[]} an empty array for schemes without such a version.
 */
export function successor(scheme, version) {
  switch (scheme) {
    case 'deb':
      // dpkg splits at the last hyphen, so any hyphen means a revision is
      // present. An empty revision equals "0". Appending "A~" yields a version
      // above `version` that sorts below every "A", "+", "." or digit suffix.
      return version.includes('-')
        ? [`${version}A~`, `${version}+`]
        : [`${version}-0A~`, `${version}+`]
    case 'alpm':
    case 'rpm': {
      // rpmvercmp: a version with additional segments is newer
      return [`${version}.0`, `${version}a`, `${version}^`]
    }
    case 'apk': {
      const revision = /^(.*)-r(\d+)$/.exec(version)
      return revision
        ? [`${revision[1]}-r${BigInt(revision[2]) + 1n}`, `${version}_p1`]
        : [`${version}-r1`, `${version}_p1`]
    }
    case 'cpan': {
      if (/^v?\d+(\.\d+){2,}$/.test(version)) return dottedSuccessor(version)
      // decimal version: appending a digit yields a slightly bigger number
      return version.includes('.')
        ? [`${version}1`, `${version}001`]
        : [`${version}.000001`, `${version}.001`]
    }
    case 'composer':
    case 'hackage':
    case 'intdot':
    case 'generic':
      return dottedSuccessor(version)
    case 'gem':
      return /^\d+(\.\d+)*$/.test(version)
        ? dottedSuccessor(version)
        : [`${version}.0.1`, `${version}.1`]
    case 'maven':
      return [...dottedSuccessor(version), `${version}-sp`]
    case 'pypi': {
      // PEP 440: post-releases are above the release, dev-releases below
      // the next release
      const result = [`${version}.post0`, `${version}.post1`]
      if (/^\d+(\.\d+)*$/.test(version)) {
        const [next] = dottedSuccessor(version)
        result.push(`${next}.dev0`)
      }
      return result
    }
    case 'golang': {
      const prefix = version.startsWith('v') ? 'v' : ''
      return semverSuccessor(version.slice(prefix.length)).map(
        (v) => `${prefix}${v}`
      )
    }
    case 'nuget': {
      const core = version.split('+')[0].split('-')[0]
      return core.split('.').length === 3
        ? semverSuccessor(version)
        : [...dottedSuccessor(version.split('+')[0]), `${version}.0`]
    }
    case 'datetime': {
      const time = Date.parse(version)
      if (Number.isNaN(time)) return []
      return [1, 1000].map((ms) => new Date(time + ms).toISOString())
    }
    case 'lexicographic':
      return [`${version}\u0000`]
    case 'all':
    case 'none':
      return []
    default:
      return SEMVER_LIKE_SCHEMES.has(scheme) ? semverSuccessor(version) : []
  }
}

/**
 * Returns a version that is smaller than every other version, or `undefined`
 * if the scheme has no versions or is unknown.
 *
 * @param {string} scheme
 * @returns {string | undefined}
 */
export function lowest(scheme) {
  switch (scheme) {
    case 'deb':
      return '0~'
    case 'alpm':
    case 'cpan':
    case 'generic':
    case 'hackage':
    case 'intdot':
      return '0'
    case 'rpm':
      return '~'
    case 'apk':
      return '0_alpha'
    case 'composer':
      return '0-dev'
    case 'dart':
    case 'nuget':
      return '0.0.0-0'
    case 'gem':
      return '0.a'
    case 'golang':
      return 'v0.0.0-0'
    case 'maven':
      return '0-alpha'
    case 'pypi':
      return '0.dev0'
    case 'datetime':
      return '0000-01-01T00:00:00.000Z'
    case 'lexicographic':
      return ''
    default:
      return SEMVER_LIKE_SCHEMES.has(scheme) ? '0.0.0-0' : undefined
  }
}

/**
 * Determines whether a single version lies within a range in the VERS syntax.
 * The version is passed as is (no VERS escaping needed).
 *
 * The parsed range is cached and reused, as it is plain data.
 *
 * @param {string} range
 * @param {string} version
 * @returns {boolean} `false` if the range is not valid VERS or the version cannot be evaluated.
 */
export function versRangeContainsVersion(range, version) {
  try {
    return /** @type {typeof import('@csaf-rs/vers-rs')} */ (versRs).contains(
      /** @type {any} */ (parseVers(range)),
      version.trim()
    )
  } catch {
    return false
  }
}

const ORDERED_SCHEMES = new Set(['semver', 'intdot', 'deb', 'npm', 'cargo'])

/**
 * @param {string} range
 * @param {string} version
 */
function inRange(range, version) {
  return /** @type {typeof import('@csaf-rs/vers-rs')} */ (versRs).contains(
    /** @type {any} */ (parseVers(range)),
    version.trim()
  )
}

/**
 * First index of `sorted` for which `pred` is false (`pred` is monotone).
 *
 * @param {string[]} sorted
 * @param {(version: string) => boolean} pred
 */
function partition(sorted, pred) {
  let lo = 0
  let hi = sorted.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (pred(sorted[mid])) lo = mid + 1
    else hi = mid
  }
  return lo
}

/**
 * Creates a replacement for `versRangeContainsVersion` for many ranges against
 * the same versions. The versions are sorted once per scheme, so a range needs
 * one probe per region between its boundaries instead of one per version.
 *
 * @param {string[]} versions
 * @returns {(range: string, version: string) => boolean}
 */
export function createVersMatcher(versions) {
  /** @type {Map<string, string[]>} */
  const sortedByScheme = new Map()
  /** @type {Map<string, Set<string>>} */
  const knownByScheme = new Map()
  /** @type {Map<string, Set<string> | null>} */
  const matchesByRange = new Map()

  /** @type {(scheme: string, a: string, b: string) => boolean} */
  const less = (scheme, a, b) => inRange(`vers:${scheme}/<${b}`, a)

  /** @param {string} scheme */
  const sortedFor = (scheme) => {
    let sorted = sortedByScheme.get(scheme)
    if (!sorted) {
      sorted = [...new Set(versions)].filter((version) => {
        if (/[|<>=!/*]/.test(version)) return false
        try {
          less(scheme, version, version)
          return true
        } catch {
          return false
        }
      })
      sorted.sort((a, b) =>
        less(scheme, a, b) ? -1 : less(scheme, b, a) ? 1 : 0
      )
      sortedByScheme.set(scheme, sorted)
      knownByScheme.set(scheme, new Set(sorted))
    }
    return sorted
  }

  /**
   * @param {string} range
   * @param {ParsedVers} parsed
   * @returns {Set<string> | null}
   */
  const compute = (range, parsed) => {
    const scheme = parsed.versioning_scheme
    const sorted = sortedFor(scheme)
    try {
      /** @type {Map<string, [number, number]>} */
      const bounds = new Map()
      for (const { version } of parsed.constraints) {
        if (bounds.has(version)) continue
        const lo = partition(sorted, (v) => less(scheme, v, version))
        const hi = partition(sorted, (v) => !less(scheme, version, v))
        bounds.set(version, [lo, hi])
      }
      const cuts = [...bounds.values()].sort(
        (a, b) => a[0] - b[0] || a[1] - b[1]
      )
      /** @type {Array<[number, number]>} */
      const regions = []
      let prev = 0
      for (const [lo, hi] of cuts) {
        regions.push([prev, lo], [lo, hi])
        prev = Math.max(prev, hi)
      }
      regions.push([prev, sorted.length])

      const matches = new Set()
      for (const [start, end] of regions) {
        if (start < end && inRange(range, sorted[start])) {
          for (let i = start; i < end; i++) matches.add(sorted[i])
        }
      }
      return matches
    } catch {
      return null
    }
  }

  return (range, version) => {
    const parsed = parseVers(range)
    if (!parsed || !ORDERED_SCHEMES.has(parsed.versioning_scheme)) {
      return versRangeContainsVersion(range, version)
    }
    sortedFor(parsed.versioning_scheme)
    if (!knownByScheme.get(parsed.versioning_scheme)?.has(version)) {
      return versRangeContainsVersion(range, version)
    }
    let matches = matchesByRange.get(range)
    if (matches === undefined) {
      matches = compute(range, parsed)
      matchesByRange.set(range, matches)
    }
    return matches
      ? matches.has(version)
      : versRangeContainsVersion(range, version)
  }
}

/**
 * Creates a function that determines whether two product version ranges in
 * the VERS syntax (e.g. vers:semver/>2.1.0|<4.2.0) overlap, i.e. whether at
 * least one version exists that is in both ranges.
 *
 * The check is based on vers-rs: every boundary version of both ranges,
 * the gap behind it and the gap before the first boundary is probed.
 *
 * Ranges of different versioning schemes never overlap.
 * If a range is not valid VERS, `false` is returned so that no false positives are reported.
 *
 * The returned function caches results (the overlap is commutative) and the
 * membership checks of single versions, so it should be reused for many comparisons.
 *
 * If `ranges` are passed, they are indexed up front, which makes comparing
 * two of them cheap (see `buildOverlapIndex`).
 *
 * `bounds(range)` returns the hull `[start, end)` of a range as ranks of its scheme,
 * `null` if it matches nothing and `undefined` if it is not indexed.
 *
 * @param {Iterable<string>} [ranges] ranges to index
 * @returns {((a: string, b: string) => boolean) & {
 *   bounds: (range: string) => { scheme: string; start: number; end: number } | null | undefined
 * }}
 */
export function createVersOverlapChecker(ranges = []) {
  /** @type {Map<string, Map<string, boolean>>} */
  const membership = new Map()
  /** @type {Map<string, Map<string, boolean>>} */
  const overlaps = new Map()

  /**
   * @param {string} range
   * @param {string} version
   */
  const cachedInRange = (range, version) => {
    let byVersion = membership.get(range)
    if (!byVersion) {
      byVersion = new Map()
      membership.set(range, byVersion)
    }
    let result = byVersion.get(version)
    if (result === undefined) {
      result = versRangeContainsVersion(range, version)
      byVersion.set(version, result)
    }
    return result
  }

  /** @type {Map<ParsedVers, string[]>} */
  const candidatesByRange = new Map()

  /** @param {ParsedVers} range */
  const cachedCandidates = (range) => {
    let candidates = candidatesByRange.get(range)
    if (!candidates) {
      candidates = candidateVersions(range)
      candidatesByRange.set(range, candidates)
    }
    return candidates
  }

  const index = buildOverlapIndex(ranges, cachedInRange, cachedCandidates)

  /** @param {string} range */
  const bounds = (range) => {
    const indexed = index.get(range.trim())
    if (!indexed) return undefined
    const { scheme, intervals } = indexed
    if (intervals.length === 0) return null
    return {
      scheme,
      start: intervals[0][0],
      end: intervals[intervals.length - 1][1],
    }
  }

  const check = (/** @type {string} */ a, /** @type {string} */ b) => {
    const indexedA = index.get(a.trim())
    const indexedB = index.get(b.trim())
    if (indexedA && indexedB) {
      if (
        indexedA.scheme !== indexedB.scheme ||
        !intervalsIntersect(indexedA.intervals, indexedB.intervals)
      ) {
        return false
      }
      // the index can over-approximate (e.g. intdot `1` equals `1.0`)
    }

    const [first, second] = a <= b ? [a, b] : [b, a]
    let bySecond = overlaps.get(first)
    if (!bySecond) {
      bySecond = new Map()
      overlaps.set(first, bySecond)
    }
    let result = bySecond.get(second)
    if (result === undefined) {
      result = computeOverlap(a, b, cachedInRange, cachedCandidates)
      bySecond.set(second, result)
    }
    return result
  }
  return Object.assign(check, { bounds })
}

/**
 * Whether the probe versions of `successor` and `lowest` are complete for all
 * versions of the range. Ranges that are not safe are not indexed, so that
 * they are always compared by probing.
 *
 * @param {ParsedVers} range
 * @returns {boolean}
 */
function isSafeToIndex({ versioning_scheme: scheme, constraints }) {
  return constraints.every(({ version }) => {
    if (typeof version !== 'string') return true
    if (SEMVER_LIKE_SCHEMES.has(scheme)) return !version.includes('+')
    if (scheme === 'intdot') {
      const components = version.split('.')
      return (
        components.length <= 4 && components.every((c) => /^\d{1,19}$/.test(c))
      )
    }
    if (scheme === 'deb') return !/^(\d+:)?~/.test(version)
    return true
  })
}

/**
 * @typedef {{ scheme: string; intervals: Array<[number, number]> }} IndexedRange
 *   `intervals`: sorted `[start, end)` ranks in which the range matches
 */

/**
 * Orders the probe versions of each scheme once and turns every range into
 * intervals over that order. Two ranges overlap if their intervals intersect,
 * which needs no further vers-rs calls.
 *
 * @param {Iterable<string>} ranges
 * @param {(range: string, version: string) => boolean} contains
 * @param {(range: ParsedVers) => string[]} candidatesOf
 * @returns {Map<string, IndexedRange>} by trimmed range
 */
function buildOverlapIndex(ranges, contains, candidatesOf) {
  /** @type {Map<string, IndexedRange>} */
  const index = new Map()
  /** @type {Map<string, Map<string, ParsedVers>>} */
  const rangesByScheme = new Map()
  for (const range of ranges) {
    const key = range.trim()
    const parsed = parseVers(key)
    if (!parsed || lowest(parsed.versioning_scheme) === undefined) continue
    if (!isSafeToIndex(parsed)) continue
    let ofScheme = rangesByScheme.get(parsed.versioning_scheme)
    if (!ofScheme) {
      ofScheme = new Map()
      rangesByScheme.set(parsed.versioning_scheme, ofScheme)
    }
    ofScheme.set(key, parsed)
  }

  const versRsContains = /** @type {typeof import('@csaf-rs/vers-rs')} */ (
    versRs
  ).contains

  for (const [scheme, ofScheme] of rangesByScheme) {
    /** @type {Map<string, unknown>} */
    const lessThanRanges = new Map()
    /** @param {string} version */
    const lessThanRange = (version) => {
      let range = lessThanRanges.get(version)
      if (!range) {
        range = {
          versioning_scheme: scheme,
          constraints: [{ comparator: 'LessThan', version }],
        }
        lessThanRanges.set(version, range)
      }
      return range
    }
    /**
     * @param {string} a
     * @param {string} b
     * @returns {boolean}
     */
    const lessThan = (a, b) =>
      versRsContains(/** @type {any} */ (lessThanRange(b)), a)

    /** @type {Set<string>} */
    const versions = new Set()
    for (const parsed of ofScheme.values()) {
      for (const version of candidatesOf(parsed)) {
        try {
          lessThan(version, version)
          versions.add(version)
        } catch {
          // not a version of this scheme
        }
      }
    }

    const sorted = [...versions].sort((a, b) =>
      lessThan(a, b) ? -1 : lessThan(b, a) ? 1 : 0
    )
    /** @type {Map<string, number>} */
    const ranks = new Map()
    sorted.forEach((version, i) => {
      ranks.set(
        version,
        i === 0
          ? 0
          : /** @type {number} */ (ranks.get(sorted[i - 1])) +
              (lessThan(sorted[i - 1], version) ? 1 : 0)
      )
    })

    for (const [key, parsed] of ofScheme) {
      /** @type {Map<number, boolean>} */
      const matchByRank = new Map()
      for (const version of candidatesOf(parsed)) {
        const rank = ranks.get(version)
        if (rank !== undefined && !matchByRank.has(rank)) {
          matchByRank.set(rank, contains(key, version))
        }
      }
      /** @type {Array<[number, number]>} */
      const intervals = []
      const points = [...matchByRank].sort((a, b) => a[0] - b[0])
      points.forEach(([rank, matches], i) => {
        if (!matches) return
        const last = intervals[intervals.length - 1]
        if (last && last[1] === rank) {
          last[1] = points[i + 1]?.[0] ?? Infinity
        } else {
          // nothing is probed below the first point, it applies to all lower ranks
          intervals.push([
            i === 0 ? -Infinity : rank,
            points[i + 1]?.[0] ?? Infinity,
          ])
        }
      })
      index.set(key, { scheme, intervals })
    }
  }
  return index
}

/**
 * @param {Array<[number, number]>} a
 * @param {Array<[number, number]>} b
 * @returns {boolean}
 */
function intervalsIntersect(a, b) {
  let i = 0
  let j = 0
  while (i < a.length && j < b.length) {
    if (Math.max(a[i][0], b[j][0]) < Math.min(a[i][1], b[j][1])) return true
    if (a[i][1] < b[j][1]) i++
    else j++
  }
  return false
}

/**
 * Returns a Debian version below `version`. A leading "~" sorts before
 * everything else, so there is no lowest Debian version and versions like "~"
 * are smaller than `lowest('deb')`.
 *
 * @param {string} version
 * @returns {string}
 */
function belowDeb(version) {
  const epoch = /^\d+:/.exec(version)?.[0] ?? ''
  return `${epoch}~${version.slice(epoch.length)}`
}

/**
 * The versions to probe for a range: the lowest version of its scheme, every
 * boundary and the gap behind every boundary.
 *
 * @param {ParsedVers} range
 * @returns {string[]}
 */
function candidateVersions(range) {
  const scheme = range.versioning_scheme
  const start = lowest(scheme)
  return [
    ...new Set([
      ...(start === undefined ? [] : [start]),
      ...range.constraints.flatMap(({ version }) => {
        try {
          return [
            version,
            ...successor(scheme, version),
            ...(scheme === 'deb' ? [belowDeb(version)] : []),
          ]
        } catch {
          return [version]
        }
      }),
    ]),
  ]
}

/**
 * @param {string} a
 * @param {string} b
 * @param {(range: string, version: string) => boolean} contains
 * @param {(range: ParsedVers) => string[]} [candidatesOf]
 * @returns {boolean}
 */
function computeOverlap(a, b, contains, candidatesOf = candidateVersions) {
  const rangeA = parseVers(a)
  const rangeB = parseVers(b)
  if (!rangeA || !rangeB) return false
  if (rangeA.versioning_scheme !== rangeB.versioning_scheme) return false

  // Own range first: its membership is cached per range, so the other range
  // (a new WASM call per pair) is only asked for versions inside the own range.
  return (
    candidatesOf(rangeA).some((v) => contains(a, v) && contains(b, v)) ||
    candidatesOf(rangeB).some((v) => contains(b, v) && contains(a, v))
  )
}

/**
 * Determines whether two product version ranges in the VERS syntax overlap.
 * See `createVersOverlapChecker` for a variant that caches results.
 *
 * @param {string} a
 * @param {string} b
 * @returns {boolean}
 */
export function versRangesOverlap(a, b) {
  return computeOverlap(a, b, versRangeContainsVersion)
}
