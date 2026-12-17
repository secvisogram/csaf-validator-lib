import {
  mandatoryTest_6_1_26,
  normalize,
} from '../../csaf_2_1/mandatoryTests/mandatoryTest_6_1_26.js'

describe('mandatoryTest_6_1_26', function () {
  it('only runs on relevant documents', function () {
    expect(mandatoryTest_6_1_26({ document: 'mydoc' }).isValid).toBe(true)
  })
  it('check use of reserved prefix csaf_ except if the value is csaf_base', function () {
    expect(
      mandatoryTest_6_1_26({
        document: {
          category: 'csaf_invalid',
        },
      }).isValid
    ).toBe(false)
  })
  it('removes all Unicode White_Space characters including U+0085', function () {
    const whiteSpace = [
      '\u0009',
      '\u000A',
      '\u000D',
      '\u0020',
      '\u0085',
      '\u00A0',
      '\u1680',
      '\u2000',
      '\u200A',
      '\u2028',
      '\u2029',
      '\u202F',
      '\u205F',
      '\u3000',
    ]
    for (const char of whiteSpace) {
      expect(normalize(`a${char}b`)).toBe('ab')
      expect(
        mandatoryTest_6_1_26({
          document: { category: `Security${char}Advisory` },
        }).isValid
      ).toBe(false)
    }
  })
  it('check all separators defined in the spec ', function () {
    const emDash = '\u2014'
    const enDash = '\u2013'
    const figureDash = '\u2012'
    const horizontalBar = '\u2015'
    const hyphen = '\u2010'
    const hyphenMinus = '\u002D'
    const nonBreakingHyphen = '\u2011'
    const lowLine = '\u005F'
    const combiningLowLine = '\u0332'
    const fullwidthLowLine = '\uFF3F'

    const result = normalize(
      `emDash${emDash}enDash${enDash}figureDash${figureDash}horizontalBar${horizontalBar}` +
        `hyphen${hyphen}hyphenMinus${hyphenMinus}nonBreakingHyphen${nonBreakingHyphen}lowLine${lowLine}` +
        `combiningLowLine${combiningLowLine}fullwidthLowLine${fullwidthLowLine}`
    )
    expect(result).toBe(
      'emdashendashfiguredashhorizontalbarhyphenhyphenminusnonbreakinghyphenlowlinecombininglowlinefullwidthlowline'
    )
  })
})
