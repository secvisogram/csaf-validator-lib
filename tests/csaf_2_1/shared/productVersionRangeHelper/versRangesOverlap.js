import isBrowserRuntime from '../../../shared/isBrowserRuntime.js'
import {
  createVersMatcher,
  createVersOverlapChecker,
  initVers,
  isSupportedVersScheme,
  isValidVers,
  lowest,
  successor,
  versRangeContainsVersion,
  versRangesOverlap,
} from '../../../../csaf_2_1/shared/productVersionRangeHelper/versRangesOverlap.js'

describe.skipIf(isBrowserRuntime)('versRangesOverlap', function () {
  beforeAll(initVers)

  it('createVersMatcher handles equal, prerelease, epoch and unknown versions', function () {
    /** @type {Record<string, { versions: string[]; ranges: string[] }>} */
    const cases = {
      intdot: {
        versions: ['1', '1.0', '1.0.0', '1.0.1', '2.0', 'a|b', '1 2', 'x'],
        ranges: ['<=1.0', '>1', '!=1.0.0', '1.0', '>=1.0|<2', '<1|>1.0.1'],
      },
      semver: {
        versions: ['1.0.0+a', '1.0.0+b', '1.0.0-rc.1', '1.0.0', '1.0.1'],
        ranges: ['>1.0.0-rc.1|<1.0.1', '1.0.0+a', '!=1.0.0', '<=1.0.0-rc.1'],
      },
      npm: {
        versions: ['1.0.0-beta', '1.0.0', '2.0.0'],
        ranges: ['>=1.0.0-beta|<2.0.0', '!=1.0.0'],
      },
      cargo: {
        versions: ['0.1.0', '0.1.0-alpha', '1.0.0'],
        ranges: ['<0.1.0', '>=0.1.0-alpha|<1.0.0'],
      },
      deb: {
        versions: ['1.0~rc1', '1.0', '1:0.5', '2:0.1', '1.0-1', '~'],
        ranges: ['<1.0', '>=1.0~rc1|<1:0.5', '!=1.0-1', '<=~|!=1.0'],
      },
    }
    for (const [scheme, { versions, ranges }] of Object.entries(cases)) {
      const matcher = createVersMatcher(versions)
      for (const constraints of ranges) {
        const range = `vers:${scheme}/${constraints}`
        for (const version of [...versions, '3.0.0', '9:9']) {
          expect(matcher(range, version), `${range} ${version}`).to.equal(
            versRangeContainsVersion(range, version)
          )
        }
      }
    }
  })

  it('createVersMatcher agrees with versRangeContainsVersion', function () {
    let seed = 7
    const rand = (/** @type {number} */ n) => {
      seed = (seed * 1103515245 + 12345) % 2147483648
      return seed % n
    }
    const ops = ['<', '<=', '>', '>=', '!=', '=']
    for (const scheme of ['intdot', 'semver']) {
      const v = () =>
        scheme === 'intdot'
          ? `${rand(6)}.${rand(4)}`
          : `${rand(6)}.${rand(4)}.${rand(3)}`
      const versions = Array.from({ length: 20 }, v)
      const matcher = createVersMatcher(versions)
      for (let i = 0; i < 20; i++) {
        const parts = Array.from(
          { length: 1 + rand(4) },
          () => ops[rand(ops.length)] + v()
        )
        const range = `vers:${scheme}/${parts.join('|')}`
        if (!isValidVers(range)) continue
        for (const version of versions) {
          expect(matcher(range, version), `${range} ${version}`).to.equal(
            versRangeContainsVersion(range, version)
          )
        }
      }
    }
  })
  it('validates VERS ranges', function () {
    expect(isValidVers('vers:semver/>1.0.0|<2.0.0')).to.equal(true)
    expect(isValidVers('vers:semver/*')).to.equal(true)
    expect(isValidVers('>1.0.0|<2.0.0')).to.equal(false)
    expect(isValidVers('vers:semver/>1.0.0||')).to.equal(false)
    expect(isValidVers('vers:semver/>%')).to.equal(false)
    expect(isValidVers('vers:semver/>')).to.equal(false)
    expect(isValidVers('vers:intdot/>1.0|<2.0')).to.equal(true)
  })

  it('detects overlapping ranges', function () {
    expect(
      versRangesOverlap(
        'vers:semver/>2.1.0|<4.2.0',
        'vers:semver/>1.2.0|<2.4.0'
      )
    ).to.equal(true)
    expect(versRangesOverlap('vers:semver/*', 'vers:semver/1.0.0')).to.equal(
      true
    )
    expect(
      versRangesOverlap('vers:semver/>=1.0.0|<2.0.0', 'vers:semver/1.5.0')
    ).to.equal(true)
    expect(
      versRangesOverlap(
        'vers:semver/>1.0.0|<2.0.0',
        'vers:semver/>1.0.0|<2.0.0'
      )
    ).to.equal(true)
    expect(
      versRangesOverlap('vers:deb/>1.0|<2.0', 'vers:deb/>1.5|<3.0')
    ).to.equal(true)
  })

  it('detects non-overlapping ranges', function () {
    expect(
      versRangesOverlap(
        'vers:semver/>2.4.0|<4.2.0',
        'vers:semver/>1.2.0|<2.1.0'
      )
    ).to.equal(false)
    expect(
      versRangesOverlap('vers:semver/<2.0.0', 'vers:semver/>=2.0.0')
    ).to.equal(false)
    expect(
      versRangesOverlap('vers:semver/!=1.0.0', 'vers:semver/1.0.0')
    ).to.equal(false)
  })

  it('does not report overlaps for different schemes or invalid input', function () {
    expect(versRangesOverlap('vers:semver/>1.0.0', 'vers:deb/>1.0')).to.equal(
      false
    )
    expect(versRangesOverlap('invalid', 'vers:semver/>1.0.0')).to.equal(false)
    expect(versRangesOverlap('vers:semver/>1.0.0', 'vers:semver/>a')).to.equal(
      false
    )
  })

  it('detects overlaps for large patch numbers', function () {
    expect(
      versRangesOverlap(
        'vers:semver/>1.0.0',
        'vers:semver/>1.0.18446744073709551615'
      )
    ).to.equal(true)
  })

  it('handles ranges with any number of components and schemes', function () {
    /** @type {[string, string, boolean][]} */
    const cases = [
      ['vers:intdot/>1|<3', 'vers:intdot/>2|<4', true],
      ['vers:intdot/>1.0|<3.0', 'vers:intdot/>2.0|<4.0', true],
      ['vers:intdot/>1.0.0|<3.0.0', 'vers:intdot/>2.0.0|<4.0.0', true],
      ['vers:intdot/>1.0.0.0|<1.0.0.5', 'vers:intdot/>1.0.0.2|<1.0.0.9', true],
      ['vers:intdot/>1.0|<2.0', 'vers:intdot/>3.0|<4.0', false],
      ['vers:intdot/<2.0', 'vers:intdot/>=2.0', false],
      ['vers:semver/>1.0.0|<3.0.0', 'vers:semver/>2.0.0|<4.0.0', true],
      ['vers:npm/>1.0.0|<3.0.0', 'vers:npm/>2.0.0|<4.0.0', true],
      ['vers:cargo/>1.0.0|<3.0.0', 'vers:cargo/>2.0.0|<4.0.0', true],
      ['vers:deb/>1.0|<3.0', 'vers:deb/>2.0|<4.0', true],
      ['vers:deb/>1:1.0-1|<1:3.0-1', 'vers:deb/>1:2.0-1|<1:4.0-1', true],
      ['vers:deb/>1.0-1|<3.0-1', 'vers:deb/>2.0-1|<4.0-1', true],
    ]
    for (const [a, b, expected] of cases) {
      expect(versRangesOverlap(a, b), `${a} ${b}`).to.equal(expected)
    }
  })

  it('detects deb ranges whose bounds differ only by a revision', function () {
    /** @type {[string, string][]} */
    const pairs = [
      ['1.0', '1.0-1'],
      ['1.0', '1.0+'],
      ['1.2.3', '1.2.3-0+deb1'],
      ['1.2.3', '1.2.3-0.1'],
      ['1.2.3', '1.2.3-1'],
      ['1.2.3', '1.2.3+dfsg-1'],
      ['1.2.3-1', '1.2.3-1+deb12u1'],
      ['1.2.3-1', '1.2.3-1.1'],
      ['1.2.3-1', '1.2.3-2'],
      ['1.2.3~rc1', '1.2.3~rc1-1'],
      ['1.2.3~rc1', '1.2.3~rc2'],
      ['1.2.3~rc1-1', '1.2.3~rc1-1+deb1'],
      ['1.2.3~rc1-1', '1.2.3~rc1-2'],
      ['1.2.3-1~bpo12+1', '1.2.3-1'],
      ['1.2.3+dfsg-1', '1.2.3+dfsg-1+deb12u1'],
      ['1.2.3+dfsg-1', '1.2.3+dfsg-2'],
      ['1.2.3-1+deb12u1', '1.2.3-1+deb12u2'],
      ['1.2.3-1+deb12u1', '1.2.3-1.1'],
      ['1.2.3-1ubuntu2.1', '1.2.3-1ubuntu2.2'],
      ['1:1.2.3-1', '1:1.2.3-2'],
      ['1.2.3-beta-1', '1.2.3-beta-2'],
      ['1.2.3a-1', '1.2.3a-1A'],
      ['1.2.3a-1', '1.2.3a-1+deb1'],
      ['1.2.3-00', '1.2.3-1'],
    ]
    for (const [lower, upper] of pairs) {
      const a = `vers:deb/>${lower}`
      const b = `vers:deb/<${upper}`
      expect(versRangesOverlap(a, b), `${a} ${b}`).to.equal(true)
      expect(versRangesOverlap(b, a), `${b} ${a}`).to.equal(true)
    }
    expect(versRangesOverlap('vers:deb/<1.0', 'vers:deb/>2.0')).to.equal(false)
    expect(versRangesOverlap('vers:deb/<1.0', 'vers:deb/>=1.0')).to.equal(false)
  })

  it('successor and lowest cover every scheme', function () {
    /** @type {Record<string, string>} */
    const examples = {
      alpm: '1.0-1',
      apk: '1.0-r1',
      composer: '1.0.0',
      cpan: '1.02',
      dart: '1.0.0',
      deb: '1.0',
      gem: '1.0.0',
      golang: 'v1.0.0',
      hackage: '1.0.0',
      maven: '1.0',
      nuget: '1.0.0',
      pypi: '1.0',
      rpm: '1.0-1',
      datetime: '2020-01-01T00:00:00Z',
      generic: '1.0',
      lexicographic: 'a',
      semver: '1.0.0',
      npm: '1.0.0',
      cargo: '1.0.0',
      intdot: '1.0',
    }
    for (const [scheme, version] of Object.entries(examples)) {
      const result = successor(scheme, version)
      expect(result.length, scheme).to.be.greaterThan(0)
      for (const candidate of result) {
        expect(candidate, scheme).to.not.equal(version)
      }
      expect(lowest(scheme), scheme).to.be.a('string')
    }
    for (const scheme of ['all', 'none']) {
      expect(successor(scheme, '1')).to.deep.equal([])
      expect(lowest(scheme)).to.equal(undefined)
    }
    expect(successor('unknown', '1')).to.deep.equal([])
    expect(lowest('unknown')).to.equal(undefined)
  })

  it('successor returns expected candidates', function () {
    expect(successor('alpm', '1.0-1')).to.deep.equal([
      '1.0-1.0',
      '1.0-1a',
      '1.0-1^',
    ])
    expect(lowest('alpm')).to.equal('0')
    expect(successor('golang', 'v1.2.3-pre')).to.deep.equal(['v1.2.3-pre.0'])
    expect(lowest('golang')).to.equal('v0.0.0-0')
    expect(successor('intdot', '1.0.0')).to.deep.equal(['1.0.1', '1.0.0.0.1'])
    expect(lowest('intdot')).to.equal('0')
    expect(successor('semver', '1.2.3')).to.deep.equal(['1.2.4-0', '1.3.0-0'])
    expect(successor('semver', '1.2.3-rc1+b')).to.deep.equal(['1.2.3-rc1.0'])
    expect(successor('intdot', '1.9')).to.deep.equal(['1.10', '1.9.0.1'])
    expect(successor('intdot', '1.18446744073709551615')[0]).to.equal(
      '1.18446744073709551616'
    )
    expect(successor('deb', '1.0')).to.deep.equal(['1.0-0A~', '1.0+'])
    expect(successor('deb', '1.0-1')).to.deep.equal(['1.0-1A~', '1.0-1+'])
    expect(successor('apk', '1.0-r1')).to.include('1.0-r2')
    expect(successor('apk', '1.0')).to.include('1.0-r1')
    expect(successor('golang', 'v1.2.3')).to.deep.equal([
      'v1.2.4-0',
      'v1.3.0-0',
    ])
    expect(successor('nuget', '1.2.3.4')[0]).to.equal('1.2.3.5')
    expect(successor('pypi', '1.0')).to.include('1.1.dev0')
    expect(successor('cpan', '1.02')).to.include('1.021')
    expect(successor('cpan', 'v1.2.3')[0]).to.equal('v1.2.4')
    expect(successor('gem', '1.0.0.rc1')).to.include('1.0.0.rc1.1')
    expect(successor('datetime', '2020-01-01T00:00:00.000Z')[0]).to.equal(
      '2020-01-01T00:00:00.001Z'
    )
    expect(successor('datetime', 'invalid')).to.deep.equal([])
    expect(successor('lexicographic', 'a')).to.deep.equal(['a\u0000'])
  })

  it('does not report overlaps for schemes vers-rs cannot parse yet', function () {
    expect(
      versRangesOverlap('vers:alpm/>1.0-1|<3.0-1', 'vers:alpm/>2.0-1|<4.0-1')
    ).to.equal(false)
    expect(
      versRangesOverlap(
        'vers:golang/>v1.0.0|<v3.0.0',
        'vers:golang/>v2.0.0|<v4.0.0'
      )
    ).to.equal(false)
    expect(
      versRangesOverlap('vers:intdot/>1.0.0|<3.0.0', 'vers:intdot/>2.0.0')
    ).to.equal(true)
  })

  it('indexed ranges give the same results as probing', function () {
    let seed = 42
    const random = (/** @type {number} */ max) => {
      seed = (seed * 1664525 + 1013904223) % 4294967296
      return seed % max
    }
    const comparators = ['>', '>=', '<', '<=', '=', '!=']
    /** @type {Record<string, () => string>} */
    const versionOf = {
      semver: () =>
        `${random(4)}.${random(3)}.${random(3)}${
          random(4) === 0 ? '-alpha' : ''
        }`,
      npm: () => `${random(4)}.${random(3)}.${random(3)}`,
      cargo: () => `${random(4)}.${random(3)}.${random(3)}`,
      intdot: () => `${random(4)}.${random(3)}`,
      deb: () => `${random(4)}.${random(3)}${random(3) === 0 ? '-1' : ''}`,
    }
    const schemes = Object.keys(versionOf)
    /** @type {string[]} */
    const ranges = ['vers:semver/*', 'vers:semver/>%', 'vers:semver/<1.0.0']
    for (let i = 0; i < 120; i++) {
      const scheme = schemes[random(schemes.length)]
      const constraints = Array.from({ length: 1 + random(4) }, () => {
        const comparator = comparators[random(comparators.length)]
        return `${comparator}${versionOf[scheme]()}`
      })
      ranges.push(`vers:${scheme}/${constraints.join('|')}`)
    }

    const indexed = createVersOverlapChecker(ranges)
    for (const a of ranges) {
      for (const b of ranges) {
        expect(indexed(a, b), `${a} ${b}`).to.equal(versRangesOverlap(a, b))
      }
    }
  })

  it('indexed ranges handle equal versions of different depth and versions below lowest', function () {
    /** @type {[string, string, boolean][]} */
    const pairs = [
      ['vers:intdot/<=1', 'vers:intdot/>1.0', false],
      ['vers:intdot/<=1.0', 'vers:intdot/>1.0.0', false],
      ['vers:intdot/<=2.0', 'vers:intdot/>2.0.0', false],
      ['vers:intdot/1', 'vers:intdot/!=1.0', false],
      ['vers:intdot/<=1', 'vers:intdot/>=1.0', true],
      ['vers:deb/~', 'vers:deb/<2:0.1', true],
      ['vers:deb/~', 'vers:deb/<0', true],
      ['vers:deb/<=~|!=1', 'vers:deb/!=1.0-1', true],
      [' vers:intdot/>1|<3 ', 'vers:intdot/>2', true],
    ]
    const ranges = pairs.flatMap(([a, b]) => [a, b])
    const indexed = createVersOverlapChecker(ranges)
    for (const [a, b, expected] of pairs) {
      expect(indexed(a, b), `${a} ${b}`).to.equal(expected)
      expect(indexed(b, a), `${b} ${a}`).to.equal(expected)
      expect(versRangesOverlap(a, b), `${a} ${b}`).to.equal(expected)
    }
  })

  it('reports supported schemes', function () {
    expect(isSupportedVersScheme('semver')).to.equal(true)
    expect(isSupportedVersScheme('deb')).to.equal(true)
    expect(isSupportedVersScheme('golang')).to.equal(false)
    expect(isSupportedVersScheme('')).to.equal(false)
  })

  it('versRangeContainsVersion trims the version', function () {
    expect(versRangeContainsVersion('vers:semver/>1.0.0', ' 2.0.0 ')).to.equal(
      true
    )
    expect(versRangeContainsVersion('vers:semver/>1.0.0', ' 0.5.0 ')).to.equal(
      false
    )
  })

  it('indexed ranges find tail-only, multi-interval and extreme overlaps', function () {
    /** @type {[string, string, boolean][]} */
    const pairs = [
      ['vers:semver/!=1.0.0', 'vers:semver/>3.0.0', true],
      ['vers:semver/<1.0.0|>3.0.0', 'vers:semver/>=1.0.0|<=3.0.0', false],
      ['vers:semver/<1.0.0|>3.0.0', 'vers:semver/>2.0.0|<4.0.0', true],
      ['vers:semver/1.0.0|3.0.0|5.0.0', 'vers:semver/2.0.0|5.0.0', true],
      ['vers:semver/1.0.0|3.0.0|5.0.0', 'vers:semver/2.0.0|4.0.0', false],
      [
        'vers:intdot/>=18446744073709551615',
        'vers:intdot/<18446744073709551615',
        false,
      ],
      ['vers:intdot/>=0|<=1', 'vers:intdot/!=0', true],
      ['vers:semver/>1.0.0-alpha', 'vers:semver/<1.0.0', true],
    ]
    const ranges = pairs.flatMap(([a, b]) => [a, b])
    const indexed = createVersOverlapChecker(ranges)
    for (const [a, b, expected] of pairs) {
      expect(indexed(a, b), `${a} ${b}`).to.equal(expected)
      expect(indexed(b, a), `${b} ${a}`).to.equal(expected)
      expect(versRangesOverlap(a, b), `${a} ${b}`).to.equal(expected)
    }
  })

  it('indexed ranges are sorted correctly for many unordered versions', function () {
    const versions = Array.from({ length: 40 }, (_, i) => 40 - i)
    const ranges = versions.flatMap((v) => [
      `vers:intdot/${v}`,
      `vers:intdot/>${v}|<${v + 2}`,
    ])
    const indexed = createVersOverlapChecker(ranges)
    for (const v of versions) {
      expect(
        indexed(`vers:intdot/${v}`, `vers:intdot/>${v}|<${v + 2}`)
      ).to.equal(false)
      expect(
        indexed(`vers:intdot/${v + 1}`, `vers:intdot/>${v}|<${v + 2}`)
      ).to.equal(true)
      expect(
        indexed(`vers:intdot/${v + 2}`, `vers:intdot/>${v}|<${v + 2}`)
      ).to.equal(false)
    }
  })

  it('indexed ranges fall back to probing for build metadata, deep intdot and leading tildes', function () {
    /** @type {[string, string][]} */
    const pairs = [
      ['vers:cargo/!=2.3.0', 'vers:cargo/2.3.0+b1'],
      ['vers:npm/2.0.0+0', 'vers:npm/>2.0.0'],
      ['vers:semver/1.0.0+0', 'vers:semver/!=1.0.0'],
      ['vers:semver/<=1.0.1+a', 'vers:semver/>1.0.1+0.0'],
      ['vers:intdot/<=0.0.0.0.1.2', 'vers:intdot/!=0'],
      [
        'vers:intdot/<=18446744073709551615',
        'vers:intdot/>18446744073709551614|!=5',
      ],
      ['vers:deb/>=~', 'vers:deb/<~-0A~'],
    ]
    const indexed = createVersOverlapChecker(pairs.flat())
    for (const [a, b] of pairs) {
      expect(indexed(a, b), `${a} ${b}`).to.equal(versRangesOverlap(a, b))
      expect(indexed(b, a), `${b} ${a}`).to.equal(versRangesOverlap(b, a))
    }
    expect(indexed(pairs[0][0], pairs[0][1])).to.equal(true)
    expect(indexed(pairs[4][0], pairs[4][1])).to.equal(true)
  })

  it('detects overlaps below the lowest regular Debian version', function () {
    /** @type {[string, string, boolean][]} */
    const pairs = [
      ['vers:deb/<0~', 'vers:deb/<0~', true],
      ['vers:deb/<0~', 'vers:deb/*', true],
      ['vers:deb/<~', 'vers:deb/<~', true],
      ['vers:deb/<~-0A~', 'vers:deb/>=~', true],
      ['vers:deb/<1:0~', 'vers:deb/<1:0~', true],
      ['vers:deb/<0~', 'vers:deb/>=0~', false],
      ['vers:deb/<=~', 'vers:deb/>~', false],
    ]
    const indexed = createVersOverlapChecker(pairs.flatMap(([a, b]) => [a, b]))
    for (const [a, b, expected] of pairs) {
      expect(versRangesOverlap(a, b), `${a} ${b}`).to.equal(expected)
      expect(versRangesOverlap(b, a), `${b} ${a}`).to.equal(expected)
      expect(indexed(a, b), `${a} ${b}`).to.equal(expected)
    }
  })

  it('createVersOverlapChecker is symmetric and consistent', function () {
    const overlaps = createVersOverlapChecker()
    /** @type {[string, string, boolean][]} */
    const cases = [
      ['vers:semver/>1.0.0|<3.0.0', 'vers:semver/>2.0.0|<4.0.0', true],
      ['vers:semver/<1.0.0', 'vers:semver/>2.0.0', false],
      ['vers:semver/*', 'vers:npm/1.0.0', false],
      ['vers:semver/>%', 'vers:semver/1.0.0', false],
    ]
    for (const [a, b, expected] of cases) {
      for (let i = 0; i < 2; i++) {
        expect(overlaps(a, b), `${a} ${b}`).to.equal(expected)
        expect(overlaps(b, a), `${b} ${a}`).to.equal(expected)
        expect(versRangesOverlap(a, b)).to.equal(expected)
      }
    }
  })
})
