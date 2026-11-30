import { informativeTest_6_3_19_2 } from '../../csaf_2_1/informativeTests.js'

const leaf = (/** @type {string} */ name, /** @type {string} */ productId) => ({
  category: 'product_version_range',
  name,
  product: { name, product_id: productId },
})

const vendor = (/** @type {unknown[]} */ branches) => ({
  product_tree: {
    branches: [{ category: 'vendor', name: 'Example Company', branches }],
  },
})

describe('informativeTest_6_3_19_2', function () {
  it('skips documents not matching the input schema', async function () {
    const result = await informativeTest_6_3_19_2({
      product_tree: { branches: 'invalid' },
    })
    expect(result.infos.length).to.equal(0)
  })

  it('skips documents without ranges or vulnerabilities', async function () {
    expect(
      (await informativeTest_6_3_19_2({ vulnerabilities: [{}] })).infos
    ).to.have.length(0)
    expect(
      (await informativeTest_6_3_19_2(vendor([leaf('>1|<5', 'A')]))).infos
    ).to.have.length(0)
    expect(
      (
        await informativeTest_6_3_19_2({
          ...vendor([leaf('>1|<5', 'A')]),
          vulnerabilities: [{}],
        })
      ).infos
    ).to.have.length(0)
  })

  it('reports overlapping vls ranges in the same group once', async function () {
    const result = await informativeTest_6_3_19_2({
      ...vendor([leaf('>2.1.0|<4.2.0', 'A'), leaf('>1.2.0|<2.4.0', 'B')]),
      vulnerabilities: [
        { product_status: { first_fixed: ['B'], fixed: ['A', 'B'] } },
      ],
    })
    expect(result.infos).to.have.length(1)
    expect(result.infos[0].instancePath).to.equal(
      '/vulnerabilities/0/product_status'
    )
  })

  it('does not report different groups, non-overlap, self or unlisted products', async function () {
    const result = await informativeTest_6_3_19_2({
      ...vendor([
        leaf('>1|<5', 'A'),
        leaf('>3|<7', 'B'),
        leaf('>=8|<9', 'C'),
        leaf('>4|<6', 'D'),
        leaf('>2|<3', 'A'),
      ]),
      vulnerabilities: [
        {
          product_status: {
            known_affected: ['A', 'C'],
            fixed: ['B', 'C'],
          },
        },
      ],
    })
    expect(result.infos).to.have.length(0)
  })

  it('ignores product status entries without a product version range', async function () {
    const result = await informativeTest_6_3_19_2({
      ...vendor([leaf('>1|<5', 'A'), leaf('>3|<7', 'B')]),
      vulnerabilities: [
        { product_status: { known_affected: ['A', 'B', 'UNKNOWN'] } },
      ],
    })
    expect(result.infos).to.have.length(1)
  })

  it('evaluates repeated ranges across vulnerabilities independently', async function () {
    const result = await informativeTest_6_3_19_2({
      ...vendor([leaf('>1|<5', 'A'), leaf('>3|<7', 'B')]),
      vulnerabilities: [
        { product_status: { known_affected: ['A', 'B'] } },
        { product_status: { fixed: ['A', 'B'] } },
      ],
    })
    expect(result.infos.map((info) => info.instancePath)).to.deep.equal([
      '/vulnerabilities/0/product_status',
      '/vulnerabilities/1/product_status',
    ])
  })

  it('ignores invalid vls ranges and vers ranges', async function () {
    const result = await informativeTest_6_3_19_2({
      ...vendor([
        leaf('>1|<5', 'A'),
        leaf('>1||', 'B'),
        leaf('vers:semver/>3.0.0|<7.0.0', 'C'),
      ]),
      vulnerabilities: [
        { product_status: { known_affected: ['A', 'B', 'C'] } },
      ],
    })
    expect(result.infos).to.have.length(0)
  })
})
