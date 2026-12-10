import { mandatoryTest_6_1_11 } from '../mandatoryTests.js'

const oasisFixtures = import.meta.glob(
  '../csaf/csaf_2.0/test/validator/data/mandatory/oasis_csaf_tc-csaf_2_0-2021-6-1-11-01.json',
  { import: 'default' }
)

/**
 * @param {string | undefined} currentReleaseDate
 * @param {Array<{ id: string; name: string } | undefined>} cwes one per vulnerability
 */
const doc = (currentReleaseDate, ...cwes) => ({
  document: {
    tracking:
      currentReleaseDate === undefined
        ? {}
        : { current_release_date: currentReleaseDate },
  },
  vulnerabilities: cwes.map((cwe) => (cwe ? { cwe } : {})),
})

// CWE-1116 was renamed after CWE 4.12 (2023-06-29): up to 4.12 it is called
// "Inaccurate Comments", in 4.21 and 5.0 (2026-10-28) "Inaccurate Source Code
// Comments".
const oldName = { id: 'CWE-1116', name: 'Inaccurate Comments' }
const newName = { id: 'CWE-1116', name: 'Inaccurate Source Code Comments' }

// CWE-1419 was added after CWE 4.12.
const addedLater = {
  id: 'CWE-1419',
  name: 'Incorrect Initialization of Resource',
}

describe('Mandatory test 6.1.11', function () {
  describe('checks against the CWE catalogue current at current_release_date', function () {
    it('accepts the name used when the document was released', async function () {
      const result = await mandatoryTest_6_1_11(
        doc('2023-06-29T10:00:00.000Z', oldName)
      )

      expect(result).to.deep.equal({ isValid: true, errors: [] })
    })

    it('rejects a name that was changed since the document was released', async function () {
      const result = await mandatoryTest_6_1_11(
        doc('2026-10-28T10:00:00.000Z', oldName)
      )

      expect(result.isValid).to.be.false
      expect(result.errors).to.deep.equal([
        {
          instancePath: '/vulnerabilities/0/cwe/name',
          message:
            'the name does not match the weakness with the given id in CWE 5.0',
        },
      ])
    })

    it('accepts the current name in a current document', async function () {
      const result = await mandatoryTest_6_1_11(
        doc('2026-10-28T10:00:00.000Z', newName)
      )

      expect(result).to.deep.equal({ isValid: true, errors: [] })
    })

    it('rejects the current name in a document released before the rename', async function () {
      const result = await mandatoryTest_6_1_11(
        doc('2023-06-29T10:00:00.000Z', newName)
      )

      expect(result.isValid).to.be.false
      expect(result.errors).to.deep.equal([
        {
          instancePath: '/vulnerabilities/0/cwe/name',
          message:
            'the name does not match the weakness with the given id in CWE 4.12',
        },
      ])
    })

    it('rejects a CWE that was added after the document was released', async function () {
      const result = await mandatoryTest_6_1_11(
        doc('2023-06-29T10:00:00.000Z', addedLater)
      )

      expect(result.isValid).to.be.false
      expect(result.errors).to.deep.equal([
        {
          instancePath: '/vulnerabilities/0/cwe/id',
          message: 'no weakness with this id is recognized in CWE 4.12',
        },
      ])
    })

    it('accepts a CWE that exists when the document was released', async function () {
      const result = await mandatoryTest_6_1_11(
        doc('2026-10-28T10:00:00.000Z', addedLater)
      )

      expect(result).to.deep.equal({ isValid: true, errors: [] })
    })

    it('reports every vulnerability with its own path', async function () {
      const result = await mandatoryTest_6_1_11(
        doc('2023-06-29T10:00:00.000Z', oldName, undefined, addedLater)
      )

      expect(result.isValid).to.be.false
      expect(result.errors.map((e) => e.instancePath)).to.deep.equal([
        '/vulnerabilities/2/cwe/id',
      ])
    })
  })

  describe('without a usable current_release_date', function () {
    it('checks against the latest catalogue', async function () {
      const result = await mandatoryTest_6_1_11(doc(undefined, oldName))

      expect(result.isValid).to.be.false
      expect(result.errors).to.deep.equal([
        {
          instancePath: '/vulnerabilities/0/cwe/name',
          message:
            'the name does not match the weakness with the given id in CWE 5.0',
        },
      ])
      expect((await mandatoryTest_6_1_11(doc(undefined, newName))).isValid).to
        .be.true
    })

    it('checks against the latest catalogue for a date without time', async function () {
      const result = await mandatoryTest_6_1_11(doc('2023-06-29', oldName))

      expect(result.isValid).to.be.false
    })
  })

  describe('documents without a CWE', function () {
    it('are valid', async function () {
      expect(await mandatoryTest_6_1_11({})).to.deep.equal({
        isValid: true,
        errors: [],
      })
      expect(
        await mandatoryTest_6_1_11(doc('2023-06-29T10:00:00.000Z', undefined))
      ).to.deep.equal({ isValid: true, errors: [] })
    })
  })

  describe('OASIS test case 6.1.11-01', function () {
    it('fails against CWE 4.5, the catalogue current at its release date', async function () {
      // released 2021-07-21T10:00:00.000Z, CWE 4.5: 2021-07-20
      const fixture = await Object.values(oasisFixtures)[0]()

      const result = await mandatoryTest_6_1_11(fixture)

      expect(result.isValid).to.be.false
      expect(result.errors).to.deep.equal([
        {
          instancePath: '/vulnerabilities/0/cwe/name',
          message:
            'the name does not match the weakness with the given id in CWE 4.5',
        },
      ])
    })
  })
})
