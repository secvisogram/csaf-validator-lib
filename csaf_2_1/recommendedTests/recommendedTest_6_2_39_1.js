import { jtdAjv as ajv } from '#lib/jtdAjv.js'

import { recommendedMessages } from '../messages/recommendedMessages.js'

const branchSchema = /** @type {const} */ ({
  additionalProperties: true,
  optionalProperties: {
    category: { type: 'string' },
    name: { type: 'string' },
    product: {
      additionalProperties: true,
      optionalProperties: {
        product_id: { type: 'string' },
      },
    },
    branches: {
      elements: {
        additionalProperties: true,
        properties: {},
      },
    },
  },
})

const vulnerabilitySchema = /** @type {const} */ ({
  additionalProperties: true,
  optionalProperties: {
    product_status: {
      additionalProperties: true,
      optionalProperties: {
        first_affected: { elements: { type: 'string' } },
        known_affected: { elements: { type: 'string' } },
        last_affected: { elements: { type: 'string' } },
        fixed: { elements: { type: 'string' } },
        first_fixed: { elements: { type: 'string' } },
      },
    },
    remediations: {
      elements: {
        additionalProperties: true,
        properties: {
          category: { type: 'string' },
        },
        optionalProperties: {
          group_ids: { elements: { type: 'string' } },
          product_ids: { elements: { type: 'string' } },
        },
      },
    },
  },
})

/*
  This is the jtd schema that needs to match the input document so that the
  test is activated. If this schema doesn't match it normally means that the input
  document does not validate against the csaf json schema or optional fields that
  the test checks are not present.
 */
const inputSchema = /** @type {const} */ ({
  additionalProperties: true,
  properties: {
    document: {
      additionalProperties: true,
      properties: {
        category: { type: 'string' },
      },
    },
  },
  optionalProperties: {
    product_tree: {
      additionalProperties: true,
      optionalProperties: {
        branches: {
          elements: branchSchema,
        },
        product_groups: {
          elements: {
            additionalProperties: true,
            properties: {
              group_id: { type: 'string' },
              product_ids: { elements: { type: 'string' } },
            },
          },
        },
      },
    },
    vulnerabilities: {
      elements: vulnerabilitySchema,
    },
  },
})

/**
 * @typedef {import('ajv/dist/core.js').JTDDataType<typeof branchSchema>} Branch
 * @typedef {import('ajv/dist/core.js').JTDDataType<typeof vulnerabilitySchema>} Vulnerability
 */

const validateSchema = ajv.compile(inputSchema)
const validateBranch = ajv.compile(branchSchema)

const SKIP_CATEGORIES = new Set([
  'fix_planned',
  'no_fix_planned',
  'none_available',
])

/**
 * This implements the recommended test 6.2.39.1 of the CSAF 2.1 standard.
 *
 * @param {unknown} doc
 */
export function recommendedTest_6_2_39_1(doc) {
  const ctx = {
    warnings:
      /** @type {Array<{ instancePath: string; message: string }>} */ ([]),
  }

  if (
    !validateSchema(doc) ||
    doc.document.category !== 'csaf_security_advisory'
  ) {
    return ctx
  }

  /** @type {Map<string, { branchCategory: string; name: string; productLine: string }>} */
  const productBranchMap = new Map()
  for (const branch of doc.product_tree?.branches ?? []) {
    collectProductBranch(branch, productBranchMap, [])
  }

  /** @type {Map<string, Set<string>>} */
  const productGroupMap = new Map()
  for (const group of doc.product_tree?.product_groups ?? []) {
    productGroupMap.set(group.group_id, new Set(group.product_ids))
  }

  const vulnerabilities = doc.vulnerabilities ?? []

  vulnerabilities.forEach((vulnerability, vulnIndex) => {
    const productStatus = vulnerability.product_status ?? {}
    const remediations = vulnerability.remediations ?? []

    // A Set yields one warning per product and vulnerability.
    const affectedProductIds = new Set([
      ...(productStatus.first_affected ?? []),
      ...(productStatus.known_affected ?? []),
      ...(productStatus.last_affected ?? []),
    ])

    if (affectedProductIds.size === 0) return

    const fixedProductIds = [
      ...(productStatus.fixed ?? []),
      ...(productStatus.first_fixed ?? []),
    ]
    // Product lines are only known for branch leaves. Products without branch
    // info are matched leniently: on either side, any fixed product suffices.
    /** @type {Set<string>} */
    const fixedProductLines = new Set()
    let hasFixedWithoutBranchInfo = false
    for (const fixedId of fixedProductIds) {
      const entry = productBranchMap.get(fixedId)
      if (entry !== undefined) {
        fixedProductLines.add(entry.productLine)
      } else {
        hasFixedWithoutBranchInfo = true
      }
    }

    /** @type {Map<string, Set<string>>} */
    const categoriesByProduct = new Map()
    /**
     * @param {string} productId
     * @param {string} category
     */
    const addCategory = (productId, category) => {
      let set = categoriesByProduct.get(productId)
      if (set === undefined) {
        set = new Set()
        categoriesByProduct.set(productId, set)
      }
      set.add(category)
    }
    for (const remediation of remediations) {
      for (const pid of remediation.product_ids ?? []) {
        addCategory(pid, remediation.category)
      }
      for (const gid of remediation.group_ids ?? []) {
        for (const pid of productGroupMap.get(gid) ?? []) {
          addCategory(pid, remediation.category)
        }
      }
    }

    for (const productId of affectedProductIds) {
      const affectedEntry = productBranchMap.get(productId)

      const fixedVersionExists =
        affectedEntry !== undefined
          ? hasFixedWithoutBranchInfo ||
            fixedProductLines.has(affectedEntry.productLine)
          : fixedProductIds.length > 0

      if (fixedVersionExists) continue

      const categories = categoriesByProduct.get(productId)

      const hasSkipIndicator =
        categories !== undefined &&
        [...categories].some((category) => SKIP_CATEGORIES.has(category))

      if (hasSkipIndicator) {
        // Anti-skip: vendor_fix AND the affected product is a strict-'<' range
        // "a version might exist" MUST NOT skip
        const hasVendorFix = categories.has('vendor_fix')
        const hasStrictRange =
          affectedEntry?.branchCategory === 'product_version_range' &&
          hasLessThanComparator(affectedEntry.name)

        if (!(hasVendorFix && hasStrictRange)) continue
      }

      ctx.warnings.push({
        instancePath: `/vulnerabilities/${vulnIndex}/product_status`,
        message: recommendedMessages['6.2.39.1'].productIsListedAs(productId),
      })
    }
  })

  return ctx
}

/**
 * Returns true if the last constraint of a version range is a strict `<`.
 * Handles vls ("<4.2", ">=2.0|<5.0") and vers ("vers:npm/>=2.0.0|<5.0.0").
 *
 * @param {string} name
 * @returns {boolean}
 */
function hasLessThanComparator(name) {
  const versionPart =
    name.startsWith('vers:') && name.includes('/')
      ? name.slice(name.indexOf('/') + 1)
      : name
  const lastConstraint = versionPart
    .slice(versionPart.lastIndexOf('|') + 1)
    .trim()
  return lastConstraint.startsWith('<') && !lastConstraint.startsWith('<=')
}

/**
 * Maps each leaf product to its branch category, name and product line (the
 * "|"-joined category:name chain of its ancestors). A "corresponding version"
 * must have the exact same product line; versions are not compared.
 *
 * @param {Branch} branch
 * @param {Map<string, { branchCategory: string; name: string; productLine: string }>} map
 * @param {Array<{category: string; name: string}>} productLine
 */
function collectProductBranch(branch, map, productLine) {
  if (
    branch.product?.product_id &&
    branch.category &&
    branch.name !== undefined
  ) {
    map.set(branch.product.product_id, {
      branchCategory: branch.category,
      name: branch.name,
      productLine: productLine.map((a) => `${a.category}:${a.name}`).join('|'),
    })
  }
  if (Array.isArray(branch.branches)) {
    const nextProductLine =
      branch.category !== undefined && branch.name !== undefined
        ? [...productLine, { category: branch.category, name: branch.name }]
        : productLine
    for (const child of branch.branches) {
      if (!validateBranch(child)) continue
      collectProductBranch(child, map, nextProductLine)
    }
  }
}
