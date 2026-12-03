import { cwecIndex, cwecMap } from '../lib/cwec.js'

const catalogueModules = import.meta.glob('../lib/cwec/*.js')
const catalogueSources = import.meta.glob('../lib/cwec/*.js', {
  query: '?raw',
  import: 'default',
  eager: true,
})

describe('CWE catalogue index', function () {
  it('lists every version once', function () {
    const versions = cwecIndex.map((entry) => entry.version)

    expect(versions).to.have.length.greaterThan(0)
    expect(new Set(versions).size).to.equal(versions.length)
  })

  it('gives every catalogue a valid catalogue release date', function () {
    for (const { version, date } of cwecIndex) {
      expect(date, `date of CWE ${version}`).to.match(/^\d{4}-\d{2}-\d{2}$/)
      expect(
        new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10),
        `date of CWE ${version} is a real calendar date`
      ).to.equal(date)
    }
  })

  it('is ordered newest first', function () {
    for (let i = 1; i < cwecIndex.length; ++i) {
      const newer = cwecIndex[i - 1]
      const older = cwecIndex[i]
      expect(
        newer.date >= older.date,
        `CWE ${newer.version} (${newer.date}) must not be listed before CWE ${older.version} (${older.date})`
      ).to.be.true
    }
  })

  it('has exactly one entry for every catalogue module', function () {
    const moduleVersions = Object.keys(catalogueModules)
      .map((path) => path.replace(/^.*\/(.+)\.js$/, '$1'))
      .sort()
    const indexVersions = cwecIndex.map((entry) => entry.version).sort()

    expect(indexVersions).to.deep.equal(moduleVersions)
  })

  it('does not repeat the catalogue release date inside the catalogue modules', function () {
    for (const [path, source] of Object.entries(catalogueSources)) {
      expect(source, path).not.to.match(/^ {2}date:/m)
    }
  })

  it('derives cwecMap from the index, keeping its order', function () {
    expect(Array.from(cwecMap.keys())).to.deep.equal(
      cwecIndex.map((entry) => entry.version)
    )
    for (const { version, load } of cwecIndex) {
      expect(cwecMap.get(version)).to.equal(load)
    }
  })
})
