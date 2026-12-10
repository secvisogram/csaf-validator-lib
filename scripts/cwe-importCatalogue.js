#!/usr/bin/env node

import { readFile, writeFile } from 'node:fs/promises'
import prettier from 'prettier'
import xml2js from 'xml2js'
import { cwecIndex } from '../lib/cwecIndex.js'
import { addEntry, render } from './cwecIndexFile.js'

/**
 * The registry file of the newest cwe version can be downloaded from https://cwe.mitre.org/data/xml/cwec_latest.xml.zip
 * The script writes the catalogue to lib/cwec/<version>.js and adds it to the
 * cwecIndex ('../lib/cwecIndex.js'), which it regenerates completely.
 * The index is ordered newest first, and a catalogue released on the same day
 * as another one is listed before it if its CWE version is newer.
 *
 * The registry files for older cwe versions can be downloaded from https://cwe.mitre.org/data/archive.html
 * */

const fileNameRegex = /^cwec_v(?<version>.+)\.xml/

const [, , REGISTRY_FILE] = process.argv
const fileNameMatch = fileNameRegex.exec(REGISTRY_FILE)
if (!fileNameMatch) throw new Error('Failed to parse filename')
const version = fileNameMatch.groups?.version
if (!version || !/^\d+(\.\d+)*$/.test(version))
  throw new Error(`Invalid CWE version in filename: ${version}`)
const OUTPUT_FILE = `lib/cwec/${version}.js`
const INDEX_FILE = 'lib/cwecIndex.js'

/**
 * @typedef {{ ID: string; Name: string, Status: string, Mapping_Notes: {Usage: string} }} Weakness
 * @typedef {{Weaknesses: {Weakness: Array<Weakness>}}} Weaknesses
 * @typedef {{Date: string}} Date
 * @typedef {{Catalog_Date: string}} Catalog_Date
 */

const parser = new xml2js.Parser({
  explicitArray: false,
  mergeAttrs: true,
  explicitRoot: false,
})

const fileXML = await parser.parseStringPromise(
  await readFile(REGISTRY_FILE, 'utf-8')
)

/*
 * The release date of CWE v1.0 is missing in the .xml file describing its content.
 * Therefore, its release date is hard coded here.
 * The release date is not written to the catalogue but to the cwecIndex.
 * */
let firstCweVersionReleaseDate = undefined
if (version === '1.0') {
  firstCweVersionReleaseDate = '2008-09-09'
}
/*
 * For v3.0 and newer, the respective property is named "Date", for older versions its "Catalog_Date".
 * For v1.0 its missing, use firstCweVersionReleaseDate (see above).
 * */
const date = fileXML.Date || fileXML.Catalog_Date || firstCweVersionReleaseDate
if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date))
  throw new Error(`Invalid release date of the catalogue: ${date}`)
const json = {
  weaknesses: fileXML.Weaknesses.Weakness.map(
    (/** @type {Weakness} */ weakness) => {
      return {
        id: `CWE-${weakness.ID}`,
        name: weakness.Name.trim(),
        status: weakness.Status,
        /* Please note that the Usage property only exists in cwe v4.12 and newer. */
        usage: weakness.Mapping_Notes?.Usage,
      }
    }
  ),
}

await writeFile(
  OUTPUT_FILE,
  await prettier.format(`export default (${JSON.stringify(json)})`, {
    ...(await prettier.resolveConfig(OUTPUT_FILE)),
    filepath: OUTPUT_FILE,
  })
)

await writeFile(
  INDEX_FILE,
  render(
    addEntry(
      cwecIndex.map((entry) => ({ version: entry.version, date: entry.date })),
      { version, date }
    )
  )
)

console.log(`Added CWE ${version} (${date}) to ${INDEX_FILE}`)
