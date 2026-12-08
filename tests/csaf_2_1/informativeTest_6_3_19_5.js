import { informativeTest_6_3_19_5 } from '../../csaf_2_1/informativeTests.js'

const range = (/** @type {string} */ name, /** @type {unknown} */ content) => ({
  category: 'product_version_range',
  name,
  ...(typeof content === 'string'
    ? { product: { name, product_id: content } }
    : { branches: content }),
})

const version = (
  /** @type {string} */ name,
  /** @type {unknown} */ content
) => ({
  category: 'product_version',
  name,
  ...(typeof content === 'string'
    ? { product: { name, product_id: content } }
    : { branches: content }),
})

const language = (/** @type {string} */ productId) => ({
  category: 'language',
  name: 'en',
  product: { name: productId, product_id: productId },
})

const vendor = (/** @type {unknown[]} */ branches) => ({
  product_tree: {
    branches: [{ category: 'vendor', name: 'Example Company', branches }],
  },
})

describe('informativeTest_6_3_19_5', function () {
  it('skips documents not matching the input schema or without products below a range', async function () {
    expect(
      (await informativeTest_6_3_19_5({ product_tree: { branches: 'x' } }))
        .infos
    ).to.have.length(0)
    expect((await informativeTest_6_3_19_5({})).infos).to.have.length(0)
    expect(
      (
        await informativeTest_6_3_19_5(
          vendor([range('>1|<5', []), version('2', [language('B')])])
        )
      ).infos
    ).to.have.length(0)
  })

  it('reports PVSS+b contained in a VERS range', async function () {
    const result = await informativeTest_6_3_19_5(
      vendor([
        range('vers:semver/>1.0.0|<3.0.0', [language('A')]),
        version('2.0.0', [language('B')]),
        version('4.0.0', [language('C')]),
      ])
    )
    expect(result.infos.map((i) => i.instancePath)).to.deep.equal([
      '/product_tree/branches/0/branches/1/name',
    ])
  })

  it('supports vls and leaf ranges, and ignores leaves and other categories', async function () {
    const result = await informativeTest_6_3_19_5(
      vendor([
        range('>1|<5', 'A'),
        version('2', [language('B')]),
        version('3', 'C'),
        { category: 'product_name', name: '3', branches: [language('D')] },
        version('9', [language('E')]),
      ])
    )
    expect(result.infos.map((i) => i.instancePath)).to.deep.equal([
      '/product_tree/branches/0/branches/1/name',
    ])
  })

  it('reports a +b version inside a leaf (+l) range', async function () {
    const result = await informativeTest_6_3_19_5(
      vendor([
        range('vers:intdot/>2.1.0|<4.2.0', 'A'),
        version('3.0.0', [language('B')]),
      ])
    )
    expect(result.infos).to.have.length(1)
  })

  it('excludes the boundaries of a VERS range', async function () {
    const result = await informativeTest_6_3_19_5(
      vendor([
        range('vers:intdot/>2.1.0|<4.2.0', [language('A')]),
        version('2.1.0', [language('B')]),
        version('4.2.0', [language('C')]),
      ])
    )
    expect(result.infos).to.have.length(0)
  })

  it('does not compare versions in different parents or below the range', async function () {
    const result = await informativeTest_6_3_19_5(
      vendor([
        range('>1|<5', [version('2', [language('A')])]),
        {
          category: 'product_name',
          name: 'P',
          branches: [version('3', [language('B')])],
        },
      ])
    )
    expect(result.infos).to.have.length(0)
  })

  it('ignores unsupported schemes and vers:none, reports all for vers:all', async function () {
    const run = async (/** @type {string} */ name) =>
      (
        await informativeTest_6_3_19_5(
          vendor([
            range(name, [language('A')]),
            version('2.0.0', [language('B')]),
          ])
        )
      ).infos.length
    expect(await run('vers:pypi/>1|<3')).to.equal(0)
    expect(await run('vers:intdot/*')).to.equal(1)
    expect(await run('vers:none/')).to.equal(0)
  })

  it('does not interpret vls syntax inside a version name', async function () {
    const result = await informativeTest_6_3_19_5(
      vendor([
        range('>2|<4', [language('A')]),
        version('9|>0', [language('B')]),
      ])
    )
    expect(result.infos).to.have.length(0)
  })

  it('reports a version once per range', async function () {
    const result = await informativeTest_6_3_19_5(
      vendor([
        range('>1|<5', [language('A'), language('B')]),
        version('2', [language('C')]),
      ])
    )
    expect(result.infos).to.have.length(1)
  })
})
