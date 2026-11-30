import isBrowserRuntime from '../shared/isBrowserRuntime.js'
import { informativeTest_6_3_19_3 } from '../../csaf_2_1/informativeTests.js'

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

describe.skipIf(isBrowserRuntime)('informativeTest_6_3_19_3', function () {
  it('skips documents not matching the input schema', async function () {
    const result = await informativeTest_6_3_19_3({
      product_tree: { branches: 'invalid' },
    })
    expect(result.infos).to.have.length(0)
  })

  it('skips documents without ranges, vulnerabilities or product status', async function () {
    expect(
      (await informativeTest_6_3_19_3({ vulnerabilities: [{}] })).infos
    ).to.have.length(0)
    expect(
      (
        await informativeTest_6_3_19_3({
          ...vendor([range('vers:intdot/>2.1.0|<4.2.0', 'A')]),
          vulnerabilities: [{}],
        })
      ).infos
    ).to.have.length(0)
  })

  it('reports a product version in a range of the same group', async function () {
    const result = await informativeTest_6_3_19_3({
      ...vendor([
        range('vers:intdot/>2.1.0|<4.2.0', 'A'),
        version('2.4.0', 'B'),
      ]),
      vulnerabilities: [
        { product_status: { first_fixed: ['B'], fixed: ['A', 'B'] } },
      ],
    })
    expect(result.infos).to.have.length(1)
    expect(result.infos[0].instancePath).to.equal(
      '/vulnerabilities/0/product_status'
    )
  })

  it('does not report other groups, versions outside the range, self or unlisted products', async function () {
    const result = await informativeTest_6_3_19_3({
      ...vendor([
        range('vers:intdot/>2.1.0|<4.2.0', 'A'),
        version('2.4.0', 'B'),
        version('5.0.0', 'C'),
        version('3.0.0', 'D'),
        version('3.0.0', 'A'),
        version('abc', 'E'),
      ]),
      vulnerabilities: [
        {
          product_status: {
            known_affected: ['A', 'C', 'E'],
            fixed: ['B'],
          },
        },
      ],
    })
    expect(result.infos).to.have.length(0)
  })

  it('ignores invalid ranges', async function () {
    const result = await informativeTest_6_3_19_3({
      ...vendor([range('>1||', 'A'), version('2', 'B')]),
      vulnerabilities: [{ product_status: { known_affected: ['A', 'B'] } }],
    })
    expect(result.infos).to.have.length(0)
  })

  it('reports a version listed twice only once and evaluates each vulnerability', async function () {
    const result = await informativeTest_6_3_19_3({
      ...vendor([
        range('>2.1.0|<4.2.0', 'A'),
        version('2.4.0', 'B'),
        version('2.4.0', 'B'),
      ]),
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
})
