import addFormats from 'ajv-formats'
import { Ajv2020, _ } from 'ajv/dist/2020.js'
import addUniqueItemsPrecheck from './uniqueItems.js'
import cvss_v2_0 from '../../schemas/cvss-v2.0.js'
import cvss_v3_0 from '../../schemas/cvss-v3.0.js'
import cvss_v3_1 from '../../schemas/cvss-v3.1.js'
import { toTime } from '@secvisogram/is-leap-second'

const csafAjv = new Ajv2020({
  strict: false,
  allErrors: true,
  multipleOfPrecision: 6,
})
addUniqueItemsPrecheck(csafAjv, _)
addFormats.default(csafAjv)
csafAjv.addSchema(cvss_v2_0, 'https://www.first.org/cvss/cvss-v2.0.json')
csafAjv.addSchema(cvss_v3_0, 'https://www.first.org/cvss/cvss-v3.0.json')
csafAjv.addSchema(cvss_v3_1, 'https://www.first.org/cvss/cvss-v3.1.json')

export default csafAjv

csafAjv.addFormat('date-time', {
  type: 'string',
  validate: (v) => {
    return toTime(v) !== null
  },
})
