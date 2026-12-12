import { mandatoryTest_6_1_26 } from '../mandatoryTests.js'

describe('Mandatory test 6.1.26', function () {
  it.each([
    'Security\u2013Advisory', // en dash
    'CSAF\u2011Security_Advisory', // non-breaking hyphen
    'Security\u0085Incident Response', // next line
  ])('reports a profile name written as %j', function (category) {
    expect(mandatoryTest_6_1_26({ document: { category } })).toEqual({
      isValid: false,
      errors: [
        { instancePath: '/document/category', message: 'value prohibited' },
      ],
    })
  })

  it.each(['csaf_security_advisory', 'Security\u2013Bulletin'])(
    'accepts %j',
    function (category) {
      expect(mandatoryTest_6_1_26({ document: { category } }).isValid).toBe(
        true
      )
    }
  )
})
