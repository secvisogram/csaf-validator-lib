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

describe('informativeTest_6_3_19_3', function () {
  it('skips documents not matching the input schema', async function () {
    const result = await informativeTest_6_3_19_3({
      product_tree: { branches: 'invalid' },
    })
    expect(result.infos).to.have.length(0)
  })

  it('skips documents with malformed vulnerabilities or product status', async function () {
    const tree = vendor([
      range('vers:intdot/>2.1.0|<4.2.0', 'A'),
      version('2.4.0', 'B'),
    ])
    for (const vulnerabilities of [
      'AB',
      [{ product_status: 'AB' }],
      [{ product_status: { fixed: 'AB' } }],
      [{ product_status: { fixed: [1, 2] } }],
    ]) {
      const result = await informativeTest_6_3_19_3({
        ...tree,
        vulnerabilities,
      })
      expect(result.infos).to.have.length(0)
    }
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
    expect(result.infos[0].message).to.equal(
      'Product version "2.4.0" of B is part of the product version range "vers:intdot/>2.1.0|<4.2.0" of A and both belong to the same product status group.'
    )

    const split = await informativeTest_6_3_19_3({
      ...vendor([
        range('vers:intdot/>2.1.0|<4.2.0', 'A'),
        version('2.4.0', 'B'),
      ]),
      vulnerabilities: [
        { product_status: { first_affected: ['A'], last_affected: ['B'] } },
      ],
    })
    expect(split.infos).to.have.length(1)
  })

  it('respects range boundaries and exclusions', async function () {
    const versions = ['1.0', '1.0.0', '2.0', '2.5', '3.0', '4.0', '5.0']
    const ids = versions.map((_, i) => `V${i}`)
    const result = await informativeTest_6_3_19_3({
      ...vendor([
        range('vers:intdot/>=1.0|!=2.5|<4.0', 'A'),
        ...versions.map((v, i) => version(v, ids[i])),
      ]),
      vulnerabilities: [{ product_status: { known_affected: ['A', ...ids] } }],
    })
    expect(
      result.infos.map(
        (info) => /Product version "(.*?)"/.exec(info.message)?.[1]
      )
    ).to.deep.equal(['1.0', '1.0.0', '2.0', '3.0'])
  })

  it('ignores siblings that are no leaves or in other parents', async function () {
    const result = await informativeTest_6_3_19_3({
      ...vendor([
        range('>=1|<3', 'A'),
        range('2', 'E'),
        version('2', [language('B')]),
        { category: 'product_name', name: 'x', branches: [version('2', 'C')] },
      ]),
      vulnerabilities: [
        { product_status: { known_affected: ['A', 'B', 'C', 'E'] } },
      ],
    })
    expect(result.infos).to.have.length(0)
  })

  it('reports every matching version despite irrelevant siblings and repeated pairs', async function () {
    const result = await informativeTest_6_3_19_3({
      ...vendor([
        range('>=1|<5', 'A'),
        version('2', 'X'),
        version('9', 'Y'),
        version('2', 'B'),
        version('2', 'B'),
        version('3', 'C'),
      ]),
      vulnerabilities: [
        { product_status: { known_affected: ['A', 'B', 'C', 'Y'] } },
      ],
    })
    expect(
      result.infos.map(
        (info) => /Product version "(.*?)" of (\S+)/.exec(info.message)?.[2]
      )
    ).to.deep.equal(['B', 'C'])
  })

  it('continues with the next range after an invalid one', async function () {
    const result = await informativeTest_6_3_19_3({
      ...vendor([
        range('>1||', [
          range('>=1|<5', [version('3', 'A')]),
          version('2', 'B'),
        ]),
      ]),
      vulnerabilities: [{ product_status: { known_affected: ['A', 'B'] } }],
    })
    expect(result.infos).to.have.length(1)
  })

  it('requires a shared group, not all groups', async function () {
    const result = await informativeTest_6_3_19_3({
      ...vendor([range('>=1|<5', 'A'), version('2', 'B')]),
      vulnerabilities: [
        { product_status: { known_affected: ['A', 'B'], fixed: ['A'] } },
      ],
    })
    expect(result.infos).to.have.length(1)
  })

  it('reports a pair only once when it is found from both products', async function () {
    const result = await informativeTest_6_3_19_3({
      ...vendor([
        range('>=1|<5', [version('3', 'A')]),
        version('2', 'B'),
        range('>=1|<5', [version('3', 'B')]),
        version('3', 'A'),
      ]),
      vulnerabilities: [{ product_status: { known_affected: ['A', 'B'] } }],
    })
    expect(result.infos).to.have.length(1)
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

  it('does not treat product version names with range syntax as versions', async function () {
    const result = await informativeTest_6_3_19_3({
      ...vendor([
        range('>1|<5', 'A'),
        version('2|3', 'B'),
        version('>2', 'C'),
        version('2 3', 'D'),
      ]),
      vulnerabilities: [
        { product_status: { known_affected: ['A', 'B', 'C', 'D'] } },
      ],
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
