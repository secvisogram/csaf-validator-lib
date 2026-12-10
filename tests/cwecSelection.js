import { cwecIndex } from '../lib/cwec.js'
import { selectCwecEntry } from '../lib/shared/cwecSelection.js'

/**
 * @param {unknown} currentReleaseDate
 */
const docReleasedAt = (currentReleaseDate) => ({
  document: { tracking: { current_release_date: currentReleaseDate } },
})

const latestVersion = cwecIndex[0].version
const oldestVersion = cwecIndex[cwecIndex.length - 1].version

describe('selectCwecEntry', function () {
  describe('by catalogue release date', function () {
    it('selects the newest catalogue released before the document', function () {
      // CWE 4.12: 2023-06-29, CWE 4.13: 2023-10-26
      expect(
        selectCwecEntry(docReleasedAt('2023-08-01T10:00:00.000Z')).version
      ).to.equal('4.12')
    })

    it('selects a catalogue released on the day of the document', function () {
      expect(
        selectCwecEntry(docReleasedAt('2023-06-29T00:00:00Z')).version
      ).to.equal('4.12')
      expect(
        selectCwecEntry(docReleasedAt('2023-06-29T23:59:59Z')).version
      ).to.equal('4.12')
    })

    it('does not select a catalogue released the day after the document', function () {
      // CWE 4.11: 2023-04-27
      expect(
        selectCwecEntry(docReleasedAt('2023-06-28T23:59:59Z')).version
      ).to.equal('4.11')
    })

    it('selects the newer version when two catalogues share a release date', function () {
      // CWE 4.21 and 5.0: 2026-10-28
      expect(
        selectCwecEntry(docReleasedAt('2026-10-28T12:00:00Z')).version
      ).to.equal('5.0')
      // CWE 2.12 and 3.0: 2017-11-08, CWE 2.11: 2017-05-05
      expect(
        selectCwecEntry(docReleasedAt('2017-11-08T12:00:00Z')).version
      ).to.equal('3.0')
      expect(
        selectCwecEntry(docReleasedAt('2017-11-07T12:00:00Z')).version
      ).to.equal('2.11')
    })

    it('selects the latest catalogue for a document newer than every catalogue', function () {
      expect(
        selectCwecEntry(docReleasedAt('2099-01-01T00:00:00Z')).version
      ).to.equal(latestVersion)
    })

    it('selects the oldest catalogue for a document older than every catalogue', function () {
      // CWE 1.0: 2008-09-09
      expect(
        selectCwecEntry(docReleasedAt('2008-09-08T23:59:59Z')).version
      ).to.equal(oldestVersion)
      expect(oldestVersion).to.equal('1.0')
      expect(
        selectCwecEntry(docReleasedAt('1969-12-31T23:59:59Z')).version
      ).to.equal(oldestVersion)
    })
  })

  describe('time zones', function () {
    // CWE 4.13: 2023-10-26, CWE 4.14: 2024-02-29
    it('compares the UTC date of the instant, not the date as written', function () {
      // 2024-02-28 in -05:00 is already 2024-02-29 in UTC
      expect(
        selectCwecEntry(docReleasedAt('2024-02-28T23:30:00-05:00')).version
      ).to.equal('4.14')
      // 2024-02-29 in +02:00 is still 2024-02-28 in UTC
      expect(
        selectCwecEntry(docReleasedAt('2024-02-29T01:00:00+02:00')).version
      ).to.equal('4.13')
    })

    it('accepts a leap second', function () {
      expect(
        selectCwecEntry(docReleasedAt('2023-06-29T23:59:60Z')).version
      ).to.equal('4.12')
    })
  })

  describe('without a usable current_release_date', function () {
    /** @type {Array<[string, unknown]>} */
    const unusable = [
      ['no document', {}],
      ['no document', null],
      ['no document', undefined],
      ['a document without tracking', { document: {} }],
      [
        'a tracking without current_release_date',
        { document: { tracking: {} } },
      ],
      ['a null current_release_date', docReleasedAt(null)],
      ['a number as current_release_date', docReleasedAt(20230629)],
      ['an object as current_release_date', docReleasedAt({})],
      ['an empty string', docReleasedAt('')],
      ['a date without time', docReleasedAt('2023-06-29')],
      ['a timestamp without offset', docReleasedAt('2023-06-29T10:00:00')],
      ['an unparseable string', docReleasedAt('last tuesday')],
      ['a calendar-invalid timestamp', docReleasedAt('2023-02-31T10:00:00Z')],
    ]

    for (const [title, doc] of unusable) {
      it(`selects the latest catalogue for ${title}`, function () {
        expect(selectCwecEntry(doc).version).to.equal(latestVersion)
      })
    }
  })

  it('returns the index entry, whose catalogue can be loaded', async function () {
    const entry = selectCwecEntry(docReleasedAt('2023-08-01T10:00:00Z'))

    expect(entry).to.equal(cwecIndex.find((e) => e.version === '4.12'))
    expect((await entry.load()).default.weaknesses).to.be.an('array')
  })
})
