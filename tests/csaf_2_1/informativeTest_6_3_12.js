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
