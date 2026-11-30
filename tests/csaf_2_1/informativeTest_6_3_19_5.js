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
  it('skips documents not matching the input schema or without branches', async function () {
    expect(
      (await informativeTest_6_3_19_5({ product_tree: { branches: 'x' } }))
        .infos
    ).to.have.length(0)
    expect((await informativeTest_6_3_19_5({})).infos).to.have.length(0)
  })

  it('ignores leaves, invalid ranges, invalid versions and other categories', async function () {
    const result = await informativeTest_6_3_19_5(
      vendor([
        range('vers:intdot/>2.1.0|<4.2.0', [language('A')]),
        range('vers:intdot/>2.1.0|<4.2.0', 'B'),
        range('>1||', [language('C')]),
        { category: 'product_version_range', branches: [language('D')] },
        { category: 'product_name', name: '3.0.0', branches: [language('E')] },
        version('3.0.0', 'F'),
        version('abc', [language('G')]),
        { category: 'product_version', branches: [language('H')] },
        'invalid branch',
      ])
    )
    expect(result.infos).to.have.length(0)
  })

  it('reports each contained version at its range, also on nested levels', async function () {
    const result = await informativeTest_6_3_19_5({
      product_tree: {
        branches: [
          {
            category: 'vendor',
            name: 'X',
            branches: [
              range('vers:semver/>1.0.0|<3.0.0', [language('A')]),
              version('1.5.0', [language('B')]),
              version('2.5.0', [language('C')]),
              version('4.0.0', [language('D')]),
              {
                category: 'product_name',
                name: 'Y',
                branches: [
                  range('>1|<3', [language('E')]),
                  version('2', [language('F')]),
                ],
              },
            ],
          },
        ],
      },
    })
    expect(result.infos.map((i) => i.instancePath)).to.deep.equal([
      '/product_tree/branches/0/branches/4/branches/0/name',
      '/product_tree/branches/0/branches/0/name',
      '/product_tree/branches/0/branches/0/name',
    ])
  })
})
