export const mandatoryMessages = {
  '6.1.1': {
    /** @param {string} value */
    missingDefinition: (value) =>
      `definition of product id \`${value}\` missing`,
  },
  '6.1.2': {
    duplicateDefinition: 'duplicate definition product id',
  },
  '6.1.3': {
    /** @param {string} productId */
    circularReference: (productId) =>
      `circular reference detected for product_id: ${productId}`,
  },
  '6.1.4': {
    /** @param {string} id */
    missingDefinition: (id) => `definition of group id \`${id}\` missing`,
  },
  '6.1.6': {
    /** @param {string} productId */
    contradictingStatus: (productId) =>
      `product id "${productId}" is mentioned in contradicting product status groups`,
  },
  '6.1.7': {
    /**
     * @param {string} version
     * @param {string} source
     */
    multipleCvssVectors: (version, source) =>
      `Product is member of more than one CVSS-Vectors with the same version '${version}' and same source '${source}'.`,
  },
  '6.1.9': {
    invalidCalculatedValue: 'invalid calculated value',
  },
  '6.1.10': {
    inconsistentWithVectorString:
      'value is not consistent with the vector string',
  },
  '6.1.11': {
    unknownCweVersion: 'no such cwe version is recognized',
    /** @param {string} version */
    unknownCweId: (version) =>
      `no weakness with this id is recognized in CWE ${version}`,
    /** @param {string} version */
    cweNameMismatch: (version) =>
      `the name does not match the weakness with the given id in CWE ${version}`,
  },
  '6.1.14': {
    notAscending:
      'items must be in ascending order when sorted by `date` and `number`',
  },
  '6.1.21': {
    /**
     * @param {string} expected
     * @param {string} number
     */
    wrongStart: (expected, number) =>
      `revision history does not start with a version of ${expected} when sorted by date (was \`${number}\`)`,
    /**
     * @param {string} version
     * @param {string} ending
     */
    missingItem: (version, ending) =>
      `missing revision history item with number \`${version}\` ${ending}`,
    /**
     * @param {string} version
     * @param {string} from
     * @param {string} to
     */
    missingItemBetween: (version, from, to) =>
      `missing revision history item with number \`${version}\` between \`${from}\` and \`${to}\``,
    furtherMajorsMissing:
      'further major versions are missing in the revision history',
    /**
     * @param {string} from
     * @param {string} to
     */
    furtherItemsMissing: (from, to) =>
      `further revision history items are missing between \`${from}\` and \`${to}\``,
  },
  '6.1.24': {
    /** @param {string} key */
    duplicateKeys: (key) =>
      `The list of actions contains an item which has duplicate entries in \`${key}\``,
    duplicateContent:
      'The list of actions contains two items with the same content when ignoring their `action_id`',
  },
  '6.1.25': {
    /** @param {string} algorithm */
    duplicateAlgorithm: (algorithm) =>
      `there is already a hash with the algorithm ${algorithm}`,
  },
  '6.1.26': {
    reservedPrefix: 'reserved prefix "csaf_" used',
    prohibited: 'value prohibited',
  },
  '6.1.27.2': {
    /** @param {string} category */
    needsExternalReference: (category) =>
      `\`${category}\` must have at least one document reference with category \`external\``,
  },
  '6.1.27.3': {
    mustNotExist: 'must not exist',
  },
  '6.1.27.4': {
    needsProductTree: 'needs a product_tree',
  },
  '6.1.27.5': {
    needsNotes: 'needs a `notes` attribute',
  },
  '6.1.27.6': {
    needsProductStatus: 'needs a `product_status` attribute',
  },
  '6.1.27.8': {
    needsCveOrIds:
      'needs at least one of the following properties: `cve`, `ids`',
    /** @param {string} productId */
    missingVulnerabilityId: (productId) =>
      `product id \`${productId}\` does not have a vulnerability id assigned` +
      ` nor a CVE or general vulnerability id is given`,
  },
  '6.1.27.11': {
    needsVulnerabilities: 'needs vulnerabilities',
  },
  '6.1.27.12': {
    needsKnownAffected: 'needs a know_affected element',
  },
  '6.1.27.13': {
    /** @param {string} id */
    noCorrespondingAffected: (id) =>
      `No corresponding version of product "${id}" is listed as affected (known_affected) in the same vulnerability`,
  },
  '6.1.27.14': {
    needsDescriptionNote:
      'needs at least one note with the category "description"',
  },
  '6.1.27.15': {
    mustNotExist: 'must not exist in the specified document category',
  },
  '6.1.27.16': {
    needsTwoEntries:
      'needs at least two entries for the specified document category',
  },
  '6.1.27.17': {
    /** @param {string} title */
    needsExactlyOne: (title) =>
      `needs exactly one entry with the title "${title}"`,
    /** @param {string} title */
    wrongCategory: (title) =>
      `the category of the "${title}" note must be "description"`,
  },
  '6.1.27.18': {
    /** @param {string} title */
    needsExactlyOne: (title) =>
      `needs exactly one entry with the title "${title}"`,
    /** @param {string} title */
    wrongCategory: (title) =>
      `the category of the "${title}" note must be "description"`,
  },
  '6.1.27.19': {
    /** @param {string} title */
    needsReference: (title) =>
      `\`csaf_superseded\` must have at least one document reference with a summary starting with \`${title}\` and category \`external\``,
    /**
     * @param {string} title
     * @param {string} was
     */
    wrongCategory: (title, was) =>
      `The category of the \`${title}\` reference must be present and contain the value \`external\` (was: ${was}).`,
  },
  '6.1.27.20': {
    needsSummaryOrDescription:
      'needs at least one entry with the title "Vulnerability Summary" or "CVE Description"',
    /**
     * @param {string | undefined} title
     * @param {string} category
     */
    wrongCategory: (title, category) =>
      `the category of the "${title}" note must be "${category}"`,
  },
  '6.1.34': {
    /**
     * @param {number} maxDepth
     * @param {number} depth
     */
    nestingTooDeep: (maxDepth, depth) =>
      `branch structure nesting exceeds ${maxDepth} branches (it is ${depth} levels deep)`,
  },
  '6.1.35': {
    /**
     * @param {string} productId
     * @param {string} categoryA
     * @param {string} categoryB
     */
    contradictingRemediations: (productId, categoryA, categoryB) =>
      `contradicting remediation categories for product id "${productId}": ${categoryA}, ${categoryB}`,
  },
  '6.1.36': {
    /**
     * @param {string} productStatus
     * @param {string} category
     * @param {string} productId
     */
    contradictingStatusAndRemediation: (productStatus, category, productId) =>
      `contradicting combination of product status ${productStatus} and remediation category ${category} for product id "${productId}"`,
  },
  '6.1.37': {
    invalidDateFormat: 'invalid date format',
    invalidDate: 'invalid date',
  },
  '6.1.38': {
    maxUuidNotClear:
      'the sharing group uses the Max UUID but the CSAF document is not labeled as TLP:CLEAR',
  },
  '6.1.39': {
    clearNotMaxUuid:
      'the sharing group is present for the TLP:CLEAR document but it differs from the Max UUID',
  },
  '6.1.40': {
    notMaxUuid: (/** @type {string} */ publicName) =>
      `the sharing group id is not the Max UUID but the sharing group name is "${publicName}"`,
    notNilUuid: (/** @type {string} */ noSharingAllowedName) =>
      `the sharing group id is not the Nil UUID but the sharing group name is "${noSharingAllowedName}"`,
  },
  '6.1.41': {
    maxUuidNameMismatch: (/** @type {string} */ publicName) =>
      `the Max UUID is used but the sharing group name does not equal "${publicName}"`,
    maxUuidNameMissing: `the Max UUID is used but the sharing group name does not exist`,
    nilUuidNameMismatch: (/** @type {string} */ noSharingAllowedName) =>
      `the Nil UUID is used but the sharing group name does not equal "${noSharingAllowedName}"`,
    nilUuidNameMissing: `the Nil UUID is used but the sharing group name does not exist`,
  },
  '6.1.42': {
    purlDiffersInPartsOptional: (/** @type {string} */ parts) =>
      `the PURL differs from the first PURL in the following part(s): ${parts}`,
    purlDiffersInParts: (/** @type {string} */ parts) =>
      `the PURL differs from the first PURL in the following parts: ${parts}`,
  },
  '6.1.43': {
    multipleUnescapedStars: `model number contains multiple unescaped stars`,
  },
  '6.1.44': {
    multipleUnescapedStars: 'Serial number contains multiple unescaped stars',
  },
  '6.1.45': {
    disclosureDateNewer: (/** @type {string} */ status) =>
      `the "status" is ${status}, but the "disclosure date" is newer than the date of the newest item of the revision_history`,
  },
  '6.1.46': {
    invalidLanguageTag: (/** @type {string} */ languageTag) =>
      `the namespace contains the language tag "${languageTag}", which is not a valid language-tag`,
  },
  '6.1.47': {
    idEqualsTrackingId:
      `the ssvc id equals the "document/tracking/id" ` +
      `but the csaf document has multiple vulnerabilities`,
    idNotMatching:
      `the ssvc id does neither match the "cve" ` +
      `nor it matches the "text" of any item in the "ids" array`,
  },
  '6.1.48': {
    invalidNamespace: (/** @type {string} */ namespace) =>
      `invalid namespace ${namespace} used in selection`,
    noDecisionPoint: (
      /** @type {string | undefined} */ key,
      /** @type {string | undefined} */ version,
      /** @type {string} */ namespace
    ) =>
      `there exists no decision point with key ${key} and version ${version} in the namespace ${namespace}`,
    invalidValues: `this decision point contains invalid values`,
    valuesNotInOrder: `this decision point values are not in order`,
  },
  '6.1.49': {
    timestampNewer: (/** @type {string} */ status) =>
      `The document is in status ${status} but the SSVC timestamp is newer ` +
      `than the date of newest item in the revision_history`,
  },
  '6.1.50': {
    invalidVersionRange: (/** @type {string} */ name) =>
      `The product version range '${name}' is neither a valid vers nor a valid vls.`,
  },
  '6.1.51': {
    epssTimestampNewer: (/** @type {string} */ status) =>
      `the status is ${status}, but the EPSS "timestamp" is newer than the newest revision history date`,
  },
  '6.1.52': {
    dateNewer: (/** @type {string} */ status) =>
      `the status is ${status}, but the "date" of the First Known Exploitation Dates is newer than the newest revision history date`,
    exploitationDateNewer: (/** @type {string} */ status) =>
      `the status is ${status}, but the "exploitation_date" of the First Known Exploitation Dates is newer than the newest revision history date`,
  },
  '6.1.53': {
    exploitationDateNewerThanDate:
      'the "exploitation_date" is newer than the "date" which states when that information was last updated',
  },
  '6.1.54': {
    invalidLicenseExpression: (
      /** @type {string} */ expression,
      /** @type {string} */ errorMessage
    ) => `invalid license expression "${expression}": ${errorMessage}`,
    misspelledLicenseRefKeyword: (/** @type {string} */ keyword) =>
      `misspelled license ref keyword: "${keyword}"`,
    documentRef: (/** @type {string} */ prefix) =>
      `license expression contains document-ref: "${prefix}"`,
    misspelledAdditionRefKeyword: (/** @type {string} */ keyword) =>
      `misspelled addition ref keyword: "${keyword}"`,
  },
  '6.1.55': {
    notListedLicenses: (/** @type {string} */ licenses) =>
      `The license_expression contains the following license identifiers that ` +
      `are not listed in Aboutcode's or SPDX license list: ` +
      `"${licenses}". `,
  },
  '6.1.56': {
    qualitativeAndCvss:
      'in the metrics of the vulnerability a Qualitative Severity Rating and CVSS value ' +
      'with the same product id and source is used.',
  },
  '6.1.57': {
    duplicateCategory: (/** @type {string} */ category) =>
      `Branch category "${category}" appears more than once along the path.`,
  },
  '6.1.58': {
    versionAndVersionRange:
      'both categories "product_version" and "product_version_range" are used along the same path.',
  },
  '6.1.59': {
    singleVersion: 'the product version range identifies only a single version',
  },
  '6.1.60.1': {
    invalidExtensionContent: 'invalid extension content',
  },
  '6.1.61': {
    multipleUnescapedStars: 'SKU contains multiple unescaped stars',
  },
  '6.1.62': {
    discoveryDateNewerThanRevision: (/** @type {string} */ status) =>
      `The document is in status ${status} but the discovery_date is newer ` +
      `than the date of newest item in the revision_history`,
    discoveryDateNewerThanDisclosure:
      'the discovery_date is newer than the disclosure_date',
  },
  '6.1.63': {
    algorithmInSpecNotSupported: (/** @type {string} */ algorithm) =>
      `the hash algorithm '${algorithm}' is specified in section 3.1.10.3.2 but is not supported by this implementation.`,
    algorithmNotInSpecNotSupported: (/** @type {string} */ algorithm) =>
      `the hash algorithm '${algorithm}' is not specified in section 3.1.10.3.2 and is not supported by this implementation.`,
    wrongHashLength: (
      /** @type {number} */ length,
      /** @type {string} */ algorithm,
      /** @type {number} */ expectedLength
    ) =>
      `hash value has ${length} characters, but algorithm '${algorithm}' requires exactly ${expectedLength} characters`,
  },
  '6.1.64.1': {
    missingReceivingEntityRefs: (/** @type {string} */ category) =>
      `missing receiving_entity_refs for action of category ${category}`,
  },
  '6.1.64.2': {
    contradictingStatus: (/** @type {number} */ index) =>
      `the action contradicts the action at index ${index} by having a different status`,
  },
  '6.1.64.3': {
    missingReceivingEntityRefs: (/** @type {string} */ status) =>
      `missing receiving_entity_refs for action of status ${status}`,
  },
  '6.1.64.4': {
    actingAndReceiving: (
      /** @type {string} */ entities,
      /** @type {string} */ entityWord
    ) =>
      `the action contains ${entities} as acting and receiving ${entityWord}`,
  },
  '6.1.64.5': {
    entityNotDefined: (/** @type {string} */ entityId) =>
      `the entity_id '${entityId}' is not defined in the list of entities`,
  },
  '6.1.64.6': {
    duplicateEntityId: (/** @type {string} */ entityId) =>
      `entity_id ${entityId} was already defined`,
  },
  '6.1.64.7': {
    entityGroupNotDefined: (/** @type {string} */ ref) =>
      `the entity_group_id '${ref}' is not defined in the list of entity groups`,
  },
  '6.1.64.8': {
    duplicateEntityGroupId: (/** @type {string} */ groupId) =>
      `entity_group_id ${groupId} was already defined`,
  },
  '6.1.64.9': {
    actionNotDefined: (/** @type {string} */ id) =>
      `action_id ${id} is not defined`,
  },
  '6.1.64.10': {
    duplicateActionId: (/** @type {string} */ actionId) =>
      `action_id ${actionId} was already defined`,
  },
  '6.1.64.11': {
    circularReference: (/** @type {string} */ actionId) =>
      `action ${actionId} is part of a circular reference`,
  },
  '6.1.64.12': {
    confirmsWithoutListing: (
      /** @type {string[]} */ unmentioned,
      /** @type {string} */ actionId,
      /** @type {string} */ referencedId
    ) =>
      `${unmentioned.join(', ')} confirms in ${actionId} receiving action ${referencedId}, but ${referencedId} does not list ${
        unmentioned.length > 1 ? 'them' : 'it'
      } as receiving ${unmentioned.length > 1 ? 'entities' : 'entity'}`,
  },
  '6.1.64.13': {
    missingReferencedActionIds: (/** @type {string} */ category) =>
      `action of category ${category} must have referenced_action_ids`,
  },
  '6.1.65.1': {
    vulnIdNotDefined: (/** @type {string} */ id) =>
      `the document-local vuln ID "${id}" is not defined in the vulnerabilities`,
  },
  '6.1.65.2': {
    duplicateVulnId: (/** @type {string} */ id) =>
      `the document-local vuln ID "${id}" was already defined`,
  },
  '6.1.66': {
    firstRevisionDateUndetermined:
      'the date of the revision history item with number 1 or 1.0.0 could not be determined',
    initialReleaseDateMismatch:
      'the initial release date does not match the date of the revision history item with number 1 or 1.0.0',
  },
}
