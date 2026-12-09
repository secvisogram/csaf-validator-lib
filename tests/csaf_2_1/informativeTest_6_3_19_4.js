import { informativeTest_6_3_19_4 } from '../../csaf_2_1/informativeTests.js'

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

describe('informativeTest_6_3_19_4', function () {
  it('skips documents not matching the input schema or without branches', async function () {
    expect(
      (await informativeTest_6_3_19_4({ product_tree: { branches: 'x' } }))
        .infos
    ).to.have.length(0)
    expect((await informativeTest_6_3_19_4({})).infos).to.have.length(0)
  })

  it('reports overlapping ranges with branches once', async function () {
    const result = await informativeTest_6_3_19_4(
      vendor([
        range('vers:intdot/>2.1.0|<4.2.0', [language('A')]),
        range('vers:intdot/>1.2.0|<2.4.0', [language('B')]),
      ])
    )
    expect(result.infos).to.have.length(1)
    expect(result.infos[0].instancePath).to.equal(
      '/product_tree/branches/0/branches/1/name'
    )
  })

  it('does not report disjoint ranges, leaves, invalid or other categories', async function () {
    const result = await informativeTest_6_3_19_4(
      vendor([
        range('vers:intdot/>2.1.0|<4.2.0', [language('A')]),
        range('vers:intdot/>1.2.0|<=2.1.0', [language('B')]),
        range('vers:intdot/>5.0.0|<6.0.0', 'C'),
        range('>1||', [language('D')]),
        range('>3|<5', [language('F')]),
        version('3.0.0', [language('E')]),
        { category: 'product_version_range', name: 5 },
      ])
    )
    expect(result.infos).to.have.length(0)
  })

  it('compares ranges with branches against leaf ranges but not leaves with each other', async function () {
    const withLeaf = await informativeTest_6_3_19_4(
      vendor([
        range('vers:intdot/>2.1.0|<4.2.0', [language('A')]),
        range('vers:intdot/>1.2.0|<2.4.0', 'B'),
      ])
    )
    expect(withLeaf.infos).to.have.length(1)
    const leafFirst = await informativeTest_6_3_19_4(
      vendor([
        range('vers:intdot/>2.1.0|<4.2.0', 'A'),
        range('vers:intdot/>1.2.0|<2.4.0', [language('B')]),
      ])
    )
    expect(leafFirst.infos).to.have.length(1)
    const leaves = await informativeTest_6_3_19_4(
      vendor([
        range('vers:intdot/>2.1.0|<4.2.0', 'A'),
        range('vers:intdot/>1.2.0|<2.4.0', 'B'),
      ])
    )
    expect(leaves.infos).to.have.length(0)
  })

  it('reports nested levels', async function () {
    const result = await informativeTest_6_3_19_4({
      product_tree: {
        branches: [
          {
            category: 'vendor',
            name: 'X',
            branches: [
              {
                category: 'product_name',
                name: 'Y',
                branches: [
                  range('vers:semver/>1.0.0|<3.0.0', [language('A')]),
                  range('vers:semver/>2.0.0|<4.0.0', [language('B')]),
                ],
              },
            ],
          },
        ],
      },
    })
    expect(result.infos.map((i) => i.instancePath)).to.deep.equal([
      '/product_tree/branches/0/branches/0/branches/1/name',
    ])
  })

  it('reports overlapping vls ranges with the earlier range as sibling', async function () {
    const result = await informativeTest_6_3_19_4(
      vendor([
        range('>1|<3', [language('A')]),
        range('>5|<7', [language('B')]),
        range('>=2|<4', [language('C')]),
      ])
    )
    expect(result.infos).to.deep.equal([
      {
        instancePath: '/product_tree/branches/0/branches/2/name',
        message:
          'Product version range ">=2|<4" overlaps with the sibling product version range ">1|<3".',
      },
    ])
  })

  it('ignores product versions even if their name looks like a range', async function () {
    const result = await informativeTest_6_3_19_4(
      vendor([
        range('vers:intdot/>2.1.0|<4.2.0', [language('A')]),
        version('vers:intdot/>1.2.0|<2.4.0', [language('B')]),
        version('>1|<3', [language('C')]),
        range('>2|<5', [language('D')]),
      ])
    )
    expect(result.infos).to.have.length(0)
  })

  it('does not compare ranges of different syntaxes or vers schemes', async function () {
    const result = await informativeTest_6_3_19_4(
      vendor([
        range('vers:intdot/>1|<3', [language('A')]),
        range('>1|<3', [language('B')]),
        range('vers:semver/>1.0.0|<3.0.0', [language('C')]),
      ])
    )
    expect(result.infos).to.have.length(0)
  })
})
