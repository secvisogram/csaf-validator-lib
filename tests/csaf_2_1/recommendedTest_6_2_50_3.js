import { recommendedTest_6_2_50_3 } from '../../csaf_2_1/recommendedTests.js'

describe('recommendedTest_6_2_50_3', function () {
  const range = (
    /** @type {string} */ name,
    /** @type {string} */ productId
  ) => ({
    category: 'product_version_range',
    name,
    product: { name, product_id: productId },
  })
  const version = (
    /** @type {string} */ name,
    /** @type {string} */ productId
  ) => ({
    category: 'product_version',
    name,
    product: { name, product_id: productId },
  })
  const vendor = (/** @type {unknown[]} */ branches) => ({
    product_tree: {
      branches: [{ category: 'vendor', name: 'Example Company', branches }],
    },
  })
  const status = {
    product_status: { known_affected: ['A'], known_not_affected: ['B'] },
  }

  it('skips documents not matching the input schema', async function () {
    const result = await recommendedTest_6_2_50_3({
      product_tree: { branches: 'invalid' },
    })
    expect(result.warnings.length).to.equal(0)
  })

  it('handles missing product trees and statuses', async function () {
    expect(
      (await recommendedTest_6_2_50_3({ vulnerabilities: [{}] })).warnings
    ).to.have.length(0)
    expect(
      (
        await recommendedTest_6_2_50_3({
          ...vendor([range('vers:intdot/>2.1.0|<4.2.0', 'A')]),
          vulnerabilities: [{}],
        })
      ).warnings
    ).to.have.length(0)
  })

  it('ignores same group, non-contradicting and unreferenced products', async function () {
    const tree = vendor([
      range('vers:intdot/>2.1.0|<4.2.0', 'A'),
      version('2.4.0', 'B'),
      version('2.5.0', 'C'),
    ])
    expect(
      (
        await recommendedTest_6_2_50_3({
          ...tree,
          vulnerabilities: [
            {
              product_status: {
                known_affected: ['A', 'B'],
                last_affected: ['C'],
              },
            },
          ],
        })
      ).warnings
    ).to.have.length(0)
    expect(
      (
        await recommendedTest_6_2_50_3({
          ...tree,
          vulnerabilities: [{ product_status: { known_affected: ['A'] } }],
        })
      ).warnings
    ).to.have.length(0)
  })

  it('ignores ranges that are neither vers nor vls', async function () {
    const result = await recommendedTest_6_2_50_3({
      ...vendor([range('not a range', 'A'), version('2.4.0', 'B')]),
      vulnerabilities: [status],
    })
    expect(result.warnings).to.have.length(0)
  })

  it('ignores product version ranges without a name', async function () {
    const result = await recommendedTest_6_2_50_3({
      ...vendor([
        {
          category: 'product_version_range',
          product: { name: 'A', product_id: 'A' },
        },
        version('2.4.0', 'B'),
      ]),
      vulnerabilities: [status],
    })
    expect(result.warnings).to.have.length(0)
  })

  it('ignores versions outside of the range', async function () {
    for (const v of ['5.0.0', '4.2.0', '2.1.0']) {
      const result = await recommendedTest_6_2_50_3({
        ...vendor([range('vers:intdot/>2.1.0|<4.2.0', 'A'), version(v, 'B')]),
        vulnerabilities: [status],
      })
      expect(result.warnings, v).to.have.length(0)
    }
  })

  it('handles versions with prerelease and build suffixes', async function () {
    for (const v of ['2.4.0-rc1', '2.4.0+build.1']) {
      const result = await recommendedTest_6_2_50_3({
        ...vendor([range('vers:semver/>2.1.0|<4.2.0', 'A'), version(v, 'B')]),
        vulnerabilities: [status],
      })
      expect(result.warnings, v).to.have.length(1)
    }
  })

  it('reports a pair only once', async function () {
    const result = await recommendedTest_6_2_50_3({
      ...vendor([
        range('vers:intdot/>2.1.0|<4.2.0', 'A'),
        version('2.4.0', 'B'),
        version('2.5.0', 'B'),
      ]),
      vulnerabilities: [status],
    })
    expect(result.warnings).to.have.length(1)
  })

  it('only compares against product version siblings', async function () {
    const result = await recommendedTest_6_2_50_3({
      ...vendor([
        range('vers:intdot/>2.1.0|<4.2.0', 'A'),
        range('vers:intdot/>2.3.0|<2.5.0', 'B'),
        range('>2.3.0|<2.5.0', 'C'),
        {
          category: 'product_family',
          name: '2.4.0',
          product: { name: 'family', product_id: 'D' },
        },
      ]),
      vulnerabilities: [
        {
          product_status: {
            known_affected: ['A'],
            known_not_affected: ['B', 'C', 'D'],
          },
        },
      ],
    })
    expect(result.warnings).to.have.length(0)
  })

  it('ignores product versions with nested branches', async function () {
    const result = await recommendedTest_6_2_50_3({
      ...vendor([
        range('vers:intdot/>2.1.0|<4.2.0', 'A'),
        {
          category: 'product_version',
          name: '2.4.0',
          product: { name: '2.4.0', product_id: 'B' },
          branches: [version('2.4.0', 'C')],
        },
      ]),
      vulnerabilities: [status],
    })
    expect(result.warnings).to.have.length(0)
  })

  it('ignores product versions without a name', async function () {
    const result = await recommendedTest_6_2_50_3({
      ...vendor([
        range('vers:intdot/>2.1.0|<4.2.0', 'A'),
        {
          category: 'product_version',
          product: { name: 'B', product_id: 'B' },
        },
      ]),
      vulnerabilities: [status],
    })
    expect(result.warnings).to.have.length(0)
  })

  it('reports the path of the affected vulnerability', async function () {
    const result = await recommendedTest_6_2_50_3({
      ...vendor([
        range('vers:intdot/>2.1.0|<4.2.0', 'A'),
        version('2.4.0', 'B'),
      ]),
      vulnerabilities: [{}, status],
    })
    expect(result.warnings).to.have.length(1)
    expect(result.warnings[0].instancePath).to.equal(
      '/vulnerabilities/1/product_status'
    )
    expect(result.warnings[0].message).to.contain('"2.4.0" of B')
  })

  it('ignores versions that are not valid for the vers scheme', async function () {
    const result = await recommendedTest_6_2_50_3({
      ...vendor([range('vers:semver/>2.1.0|<4.2.0', 'A'), version('2.4', 'B')]),
      vulnerabilities: [status],
    })
    expect(result.warnings).to.have.length(0)
  })

  describe('legacy vls ranges', function () {
    const run = (/** @type {string} */ rangeName, /** @type {string} */ v) =>
      recommendedTest_6_2_50_3({
        ...vendor([range(rangeName, 'A'), version(v, 'B')]),
        vulnerabilities: [status],
      })

    it('reports versions inside the range', async function () {
      expect((await run('>2.1.0|<4.2.0', '2.4.0')).warnings).to.have.length(1)
      expect((await run('>=2.1.0|<=4.2.0', '4.2.0')).warnings).to.have.length(1)
      expect((await run('>=2.1.0|<=4.2.0', '2.1.0')).warnings).to.have.length(1)
    })

    it('ignores versions outside of the range', async function () {
      expect((await run('>2.1.0|<4.2.0', '5.0.0')).warnings).to.have.length(0)
      expect((await run('>2.1.0|<4.2.0', '2.1.0')).warnings).to.have.length(0)
      expect((await run('>2.1.0|<4.2.0', '4.2.0')).warnings).to.have.length(0)
      expect((await run('>=2.1.0|<4.2.0', '4.2.0')).warnings).to.have.length(0)
    })

    it('trims whitespace around the version', async function () {
      expect((await run('>2.1.0|<4.2.0', ' 2.4.0 ')).warnings).to.have.length(1)
    })

    it('does not treat version names as ranges', async function () {
      for (const v of ['<3', '1.0|3.0', '!=3']) {
        expect((await run('>2.1.0|<4.2.0', v)).warnings, v).to.have.length(0)
      }
    })

    it('supports negated constraints', async function () {
      expect((await run('!=2.4.0', '2.5.0')).warnings).to.have.length(1)
      expect((await run('!=2.4.0', '2.4.0')).warnings).to.have.length(0)
    })

    it('compares alphabetic version segments', async function () {
      expect((await run('>1.0a|<1.0c', '1.0b')).warnings).to.have.length(1)
      expect((await run('>1.0a|<1.0c', '1.0d')).warnings).to.have.length(0)
    })

    it('ignores versions that cannot be compared', async function () {
      expect((await run('>2.0.0-rc1|<3.0', '2.5')).warnings).to.have.length(0)
      expect((await run('>2.0|<3.0', '2.5-rc1')).warnings).to.have.length(0)
      expect((await run('>2.0|<3.0', '~')).warnings).to.have.length(0)
    })

    it('evaluates several versions against one range', async function () {
      const result = await recommendedTest_6_2_50_3({
        ...vendor([
          range('>2.1.0|<4.2.0', 'A'),
          version('2.4.0', 'B'),
          version('3.0.0', 'C'),
        ]),
        vulnerabilities: [
          { product_status: { known_affected: ['A'], fixed: ['B', 'C'] } },
        ],
      })
      expect(result.warnings).to.have.length(2)
    })
  })

  it('evaluates a range and version pair for several vulnerabilities', async function () {
    for (const rangeName of ['vers:intdot/>2.1.0|<4.2.0', '>2.1.0|<4.2.0']) {
      const result = await recommendedTest_6_2_50_3({
        ...vendor([range(rangeName, 'A'), version('2.4.0', 'B')]),
        vulnerabilities: [status, status],
      })
      expect(result.warnings, rangeName).to.have.length(2)
    }
  })
})
