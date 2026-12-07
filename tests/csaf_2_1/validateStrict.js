import { describe, expect, it } from 'vitest'
import * as basic from '../../csaf_2_1/basic.js'
import * as extended from '../../csaf_2_1/extended.js'
import * as externalRequestFree from '../../csaf_2_1/externalRequestFree.js'
import * as full from '../../csaf_2_1/full.js'
import * as informative from '../../csaf_2_1/informativeTests.js'
import * as nonExternalRequestFree from '../../csaf_2_1/nonExternalRequestFree.js'
import * as mandatory from '../../csaf_2_1/mandatoryTests.js'
import * as recommended from '../../csaf_2_1/recommendedTests.js'
import * as schema from '../../csaf_2_1/schemaTests.js'
import validateStrict from '../../csaf_2_1/validateStrict.js'
import { csaf_2_0_strict } from '../../lib/schemaTests.js'
import rootValidateStrict from '../../validateStrict.js'

const notDefinedError = /not defined in the library/

describe('csaf_2_1/validateStrict', () => {
  it('accepts 2.1 tests', async () => {
    const tests = [
      schema.csaf_2_1_strict,
      recommended.recommendedTest_6_2_55,
      Object.values(mandatory)[0],
      Object.values(informative)[0],
    ]
    const result = await validateStrict(tests, {})
    expect(typeof result.isValid).toBe('boolean')
    expect(result.tests).toHaveLength(tests.length)
  })

  it('accepts every export of the 2.1 test modules', async () => {
    const all = [mandatory, recommended, informative, schema].flatMap((m) =>
      Object.values(m)
    )
    for (const test of all) {
      await expect(validateStrict([test], {})).resolves.toBeDefined()
    }
  })

  it('rejects an unknown function', async () => {
    await expect(validateStrict([async () => ({})], {})).rejects.toThrow(
      notDefinedError
    )
  })

  it('accepts every test of the presets', async () => {
    const presets = {
      basic,
      extended,
      full,
      externalRequestFree,
      nonExternalRequestFree,
    }
    for (const [name, preset] of Object.entries(presets)) {
      await expect(
        validateStrict(Object.values(preset), {}),
        name
      ).resolves.toBeDefined()
    }
  })

  it('rejects csaf_2_0_strict', async () => {
    await expect(validateStrict([csaf_2_0_strict], {})).rejects.toThrow(
      notDefinedError
    )
  })

  it('is not accepted by the root validateStrict', async () => {
    await expect(
      rootValidateStrict([recommended.recommendedTest_6_2_55], {})
    ).rejects.toThrow(notDefinedError)
  })
})
