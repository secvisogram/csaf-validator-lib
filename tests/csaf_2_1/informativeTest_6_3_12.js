import { informativeTest_6_3_12 } from '../../csaf_2_1/informativeTests.js'

const failingTestWithNotConsideredObject = {
  product_tree: {
    full_product_names: [
      {
        product_id: 'CSAFPID-9080700',
        name: 'Product A',
      },
    ],
  },
  vulnerabilities: [
    {
      metrics: [
        {},
        {
          content: {
            cvss_v3: {
              version: '3.1',
              vectorString: 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:C/C:H/I:H/A:H',
              baseScore: 10,
              baseSeverity: 'CRITICAL',
            },
          },
          products: ['CSAFPID-9080700'],
        },
      ],
    },
  ],
}

describe('informativeTest_6_3_12', function () {
  it('only runs on relevant documents', function () {
    expect(informativeTest_6_3_12({ document: 'mydoc' }).infos.length).to.equal(
      0
    )
  })

  it('test input schema with not considered json object in vulnerabilities', async function () {
    const result = informativeTest_6_3_12(failingTestWithNotConsideredObject)
    expect(result.infos.length).to.eq(1)
    expect(result.infos[0].instancePath).to.eq(
      '/vulnerabilities/0/metrics/1/content'
    )
  })

  it('ignores documents not matching the input schema', function () {
    expect(
      informativeTest_6_3_12({ vulnerabilities: 'invalid' }).infos
    ).to.deep.eq([])
  })

  describe('affected products', function () {
    const v4 = { content: { cvss_v4: { version: '4.0' } } }
    const v3 = { content: { cvss_v3: { version: '3.1' } } }
    const run = (/** @type {any} */ vulnerabilities) =>
      informativeTest_6_3_12({ vulnerabilities }).infos

    it('reports an affected product without any metric, one per group', function () {
      const infos = run([
        {
          product_status: {
            first_affected: ['A'],
            known_affected: ['B'],
            last_affected: ['C'],
          },
        },
      ])
      expect(infos.map((i) => i.instancePath)).to.deep.eq([
        '/vulnerabilities/0/product_status/first_affected/0',
        '/vulnerabilities/0/product_status/known_affected/0',
        '/vulnerabilities/0/product_status/last_affected/0',
      ])
      expect(infos[0].message).to.eq(
        'affected product is not covered by a cvss_v4 object'
      )
    })

    it('reports a product covered only by a v3 metric in addition to the metric', function () {
      const infos = run([
        {
          product_status: { known_affected: ['A'] },
          metrics: [{ ...v3, products: ['A'] }],
        },
      ])
      expect(infos).to.deep.eq([
        {
          instancePath: '/vulnerabilities/0/metrics/0/content',
          message: 'cvss_v4 object is not present',
        },
        {
          instancePath: '/vulnerabilities/0/product_status/known_affected/0',
          message: 'affected product is not covered by a cvss_v4 object',
        },
      ])
    })

    it('reports a product covered by a v4 metric in a different vulnerability', function () {
      const infos = run([
        { product_status: { known_affected: ['A'] } },
        { metrics: [{ ...v4, products: ['A'] }] },
      ])
      expect(infos.map((i) => i.instancePath)).to.deep.eq([
        '/vulnerabilities/0/product_status/known_affected/0',
      ])
    })

    it('reports a product when the v4 metric lists no products', function () {
      const infos = run([
        { product_status: { known_affected: ['A'] }, metrics: [v4] },
      ])
      expect(infos.map((i) => i.instancePath)).to.deep.eq([
        '/vulnerabilities/0/product_status/known_affected/0',
      ])
    })
  })

  it('handles missing optional properties', function () {
    expect(informativeTest_6_3_12({}).infos).to.deep.eq([])
    expect(informativeTest_6_3_12({ vulnerabilities: [{}] }).infos).to.deep.eq(
      []
    )
    expect(
      informativeTest_6_3_12({
        vulnerabilities: [
          {
            metrics: [
              { content: { cvss_v4: {} } },
              { content: { epss: {} } },
              {},
            ],
          },
        ],
      }).infos
    ).to.deep.eq([])
  })
})
