export const recommendedMessages = {
  '6.2.8': {
    onlyHashAlgorithm: (/** @type {string} */ hashName) =>
      `use of ${hashName} as the only hash algorithm`,
  },
  '6.2.9': {
    onlyHashAlgorithm: (/** @type {string} */ hashName) =>
      `use of ${hashName} as the only hash algorithm`,
  },
  '6.2.25': {
    usageDiscouraged:
      'the usage of the weakness with the given id is discouraged',
    usageProhibited:
      'the usage of the weakness with the given id is prohibited',
  },
  '6.2.31': {
    missingProductPath:
      'missing product path: product with serial number or model number should be referenced in a product path.',
  },
  '6.2.1': {
    isNotReferenced: 'is not referenced',
  },
  '6.2.11': {
    theReferenceCategoryIs:
      'The reference category is "self", but the URL does not fulfill the requirements of a valid filename for a CSAF document.',
  },
  '6.2.16': {
    missingProductIdentificationHelper: 'missing product identification helper',
  },
  '6.2.17': {
    looksLikeACve: (/** @type {string} */ text) =>
      `\`${text}\` looks like a CVE ID; use the \`cve\` property instead of \`ids\``,
  },
  '6.2.19': {
    environmentalScoreShouldBe: (/** @type {string} */ productID) =>
      `environmental score should be 0 since "${productID}" is listed as fixed`,
  },
  '6.2.21': {
    theTimestampsOfThe: (
      /** @type {string | undefined} */ revisionHistory,
      /** @type {string | undefined} */ revisionHistory2
    ) =>
      `the timestamps of the revision history items with version number ${revisionHistory} and ${revisionHistory2} are equal`,
  },
  '6.2.22': {
    documentTitleContainsThe: (/** @type {string} */ trackingId) =>
      `document title contains the tracking id ${trackingId}`,
  },
  '6.2.23': {
    thisCweIsDeprecated: (/** @type {string} */ version) =>
      `this CWE is deprecated in version ${version}`,
  },
  '6.2.24': {
    atReleaseDateThe: (
      /** @type {string} */ currentReleaseDate,
      /** @type {string} */ version
    ) =>
      `at release date ${currentReleaseDate} the used version ${version} was not published yet`,
    theUsedCweVersion: (
      /** @type {string} */ version,
      /** @type {string} */ currentReleaseDate
    ) =>
      `the used cwe version ${version} was not the newest one available at release date ${currentReleaseDate}`,
  },
  '6.2.26': {
    weaknessHasUsageAllowed: (
      /** @type {string} */ id,
      /** @type {string} */ version
    ) =>
      `Weakness '${id}' has usage 'Allowed-with-Review' in version ${version}, which requires a thorough review.`,
  },
  '6.2.27': {
    discouragedCombinationOfProduct: (
      /** @type {string} */ s,
      /** @type {string} */ category,
      /** @type {string} */ productId
    ) =>
      `discouraged combination of product status ${s} and remediation category ${category} for product id "${productId}"`,
  },
  '6.2.28': {
    theMaxUuidShould: 'The Max UUID should not be used as sharing group id.',
  },
  '6.2.29': {
    theNilUuidShould: 'The Nil UUID should not be used as sharing group id.',
  },
  '6.2.3': {
    missingMetric: 'missing metric',
  },
  '6.2.30': {
    tlpClearDocumentsShould:
      'TLP:CLEAR documents should not use a "sharing_group"',
  },
  '6.2.32': {
    cpeIsAlreadyUsed: (
      /** @type {string} */ cpe,
      /** @type {string} */ firstPath
    ) => `cpe "${cpe}" is already used at "${firstPath}".`,
    theValueInIs: (
      /** @type {string} */ value,
      /** @type {string} */ category,
      /** @type {string} */ firstPath
    ) =>
      `The value "${value}" in "${category}" is already used at "${firstPath}".`,
    theValueInAt: (
      /** @type {string} */ category,
      /** @type {number} */ index,
      /** @type {string} */ instancePath
    ) =>
      `The value in "${category}" at index ${index} is already used at "${instancePath}".`,
  },
  '6.2.33': {
    theDisclosureDateIs:
      'The disclosure_date is in the past but newer than the date of the newest item of the revision_history.',
  },
  '6.2.34': {
    theUsedNamespaceIs: (/** @type {string} */ namespace) =>
      `The used namespace "${namespace}" is not a registered namespace`,
  },
  '6.2.35': {
    theNamespaceIsReserved: (/** @type {string} */ namespace) =>
      `The namespace "${namespace}" is reserved for special purpose (documentation/testing) and must not be used in production`,
    theNamespaceIsAn: (/** @type {string} */ namespace) =>
      `The namespace "${namespace}" is an unregistered namespace`,
  },
  '6.2.36': {
    theSsvcDecisionPoint:
      'the SSVC decision point namespace must not use an extension in TLP:CLEAR documents',
  },
  '6.2.37': {
    theNamespaceIsNot: (/** @type {string} */ namespace) =>
      `The namespace "${namespace}" is not registered and no entry in decision_point_resources has a summary containing the full namespace`,
  },
  '6.2.38': {
    deprecatedProfileCsafDeprecated:
      'deprecated profile `csaf_deprecated_security_advisory` used',
  },
  '6.2.40': {
    theGivenNoteItem:
      'The given note item describes a product. Therefore, it must include one of the elements "group_id" or "product_id"',
    noLanguageSpecificTranslation:
      'no language specific translation for "product description" has been recorded',
  },
  '6.2.41': {
    theStatusIsBut: (
      /** @type {string} */ status,
      /** @type {string} */ timestamp,
      /** @type {string} */ date
    ) =>
      `the status is ${status}, but the EPSS "timestamp:" ${timestamp} is more than 15 days older than the newest "revision history date:" ${date}`,
  },
  '6.2.42': {
    cpeCounterpartForBranch: (
      /** @type {string} */ category,
      /** @type {string} */ name
    ) =>
      `CPE counterpart for branch category "${category}" is not set but branch name is "${name}"`,
    cpeCounterpartForBranch2: (
      /** @type {string} */ category,
      /** @type {string} */ name
    ) =>
      `CPE counterpart for branch category "${category}" contains a wildcard but branch name "${name}" does not indicate one`,
    cpeVersionDoesNot: (
      /** @type {string} */ cpeValue,
      /** @type {string} */ name
    ) => `CPE version "${cpeValue}" does not match branch version "${name}"`,
    cpeHasExtraInformation: (
      /** @type {number} */ index,
      /** @type {string} */ cpeValue,
      /** @type {string} */ categoryHint
    ) =>
      `CPE has extra information at index ${index} ("${cpeValue}") with no corresponding branch category${categoryHint}`,
    purlIsNotSet: (
      /** @type {string} */ purlComponent,
      /** @type {string} */ category,
      /** @type {string} */ name
    ) =>
      `PURL "${purlComponent}" is not set but branch category "${category}" has value "${name}"`,
    purlContainsAWildcard: (
      /** @type {string} */ purlComponent,
      /** @type {string} */ name
    ) =>
      `PURL "${purlComponent}" contains a wildcard but branch name "${name}" does not indicate one`,
    purlVersionDoesNot: (
      /** @type {string} */ purlValue,
      /** @type {string} */ name
    ) => `PURL version "${purlValue}" does not match branch version "${name}"`,
  },
  '6.2.43': {
    licenseExpressionIsNot: 'License expression is not set',
  },
  '6.2.44': {
    licenseKeyIsDeprecated: (
      /** @type {string} */ license_key,
      /** @type {string | null} */ deprecated_since
    ) =>
      `License Key "${license_key}" is deprecated since "${deprecated_since}"`,
  },
  '6.2.45': {
    licenseIdentifierDoesNot: (/** @type {string} */ licenseKey) =>
      `License identifier ${licenseKey} does not exist in the SPDX license list or Aboutcode's ScanCode LicenseDB`,
  },
  '6.2.46': {
    notListedLicenses: (/** @type {string} */ licenses) =>
      `The license_expression contains the following license identifiers that are not listed in AboutCode or SPDX license list: "${licenses}". `,
    noLanguageSpecificTranslation:
      'no language specific translation for "license" has been recorded',
  },
  '6.2.47': {
    noSource: 'as no "source" is given',
    sourceEqualsCanonicalUrl:
      'as the "source" property equals to the canonical URL',
    aQualitativeSeverityRating: (/** @type {string} */ message) =>
      `a qualitative severity rating is used by the issuing party (${message})`,
  },
  '6.2.48': {
    branchWithCategoryVendor:
      'Branch with category "vendor" should not have the name "Open Source"',
  },
  '6.2.49': {
    theProductVersionRange: (/** @type {string} */ name) =>
      `The product version range "${name}" is upper open ended.`,
  },
  '6.2.52': {
    theHashAlgorithmIs: (/** @type {string} */ algorithm) =>
      `the hash algorithm '${algorithm}' is listed in section 3.1.4.3.2 but is not considered a secure cryptographic hash algorithm; a secure algorithm SHOULD be preferred`,
    theHashAlgorithmIs2: (/** @type {string} */ algorithm) =>
      `the hash algorithm '${algorithm}' is not listed in section 3.1.4.3.2`,
  },
  '6.2.53': {
    theTextDoesNot: (/** @type {string} */ common_name) =>
      `the text does not match the text_pattern of the registered ID system "${common_name}"`,
  },
  '6.2.55': {
    contentTypeDoesNot: 'Content-Type does not match `application/pgp-keys`',
    contentRetrievedIsNot: 'Content retrieved is not ASCII-armored',
    openpgpKeyRetrievedIs: 'OpenPGP key retrieved is expired',
    openpgpRetrievedIsNot: 'OpenPGP retrieved is not usable for encryption',
  },
  '6.2.57': {
    theDocumentLocalVuln:
      'the document-local vuln ID is defined but never used',
  },
  '6.2.39.1': {
    productIsListedAs: (/** @type {string} */ productId) =>
      `Product "${productId}" is listed as affected but has no corresponding fixed product in the same vulnerability.`,
  },
  '6.2.39.10': {
    forDocumentCategoryThe: (
      /** @type {string} */ docCategoryCsafVulnerabilityReport
    ) =>
      `for document category "${docCategoryCsafVulnerabilityReport}" the vulnerability should have a "metrics" element`,
  },
  '6.2.39.11': {
    forDocumentCategoryThe: (
      /** @type {string} */ docCategoryCsafVulnerabilityReport
    ) =>
      `for document category "${docCategoryCsafVulnerabilityReport}" the vulnerability should have a "references" element`,
  },
  '6.2.39.12': {
    forDocumentCategoryThe: (
      /** @type {string} */ docCategoryCsafVulnerabilityReport
    ) =>
      `for document category "${docCategoryCsafVulnerabilityReport}" the vulnerability should have a "threats" element`,
  },
  '6.2.39.13': {
    forDocumentCategoryThe: (
      /** @type {string} */ docCategoryCsafVulnerabilityReport
    ) =>
      `for document category "${docCategoryCsafVulnerabilityReport}" the vulnerability should have a "title" element`,
  },
  '6.2.39.2': {
    noLanguageSpecificTranslation:
      'no language specific translation for "Reasoning for Withdrawal" has been recorded',
    forDocumentCategoryExactly: (
      /** @type {string} */ docCategoryCsafWithdrawn,
      /** @type {string} */ noteCategory,
      /** @type {string} */ withdrawalInDocLang
    ) =>
      `for document category "${docCategoryCsafWithdrawn}" exactly one note must exist with note category "${noteCategory}" and title "${withdrawalInDocLang}"`,
  },
  '6.2.39.3': {
    noLanguageSpecificTranslation:
      'no language specific translation for "Reasoning for Supersession" has been recorded',
    forDocumentCategoryExactly: (
      /** @type {string} */ docCategoryCsafSuperseded,
      /** @type {string} */ noteCategory,
      /** @type {string} */ supersessionInDocLang
    ) =>
      `for document category "${docCategoryCsafSuperseded}" exactly one note must exist with note category "${noteCategory}" and title "${supersessionInDocLang}"`,
  },
  '6.2.39.4': {
    noLanguageSpecificTranslation:
      'no language specific translation for "Superseding Document" has been recorded',
    mustHaveAtLeast: (
      /** @type {string} */ docCategoryCsafSuperseded,
      /** @type {string} */ supersedingInDocLang,
      /** @type {string} */ referenceCategory
    ) =>
      `\`${docCategoryCsafSuperseded}\` must have at least one document reference with a summary starting with \`${supersedingInDocLang}\` and category \`${referenceCategory}\``,
    theCategoryOfThe: (
      /** @type {string} */ supersedingInDocLang,
      /** @type {string} */ referenceCategory,
      /** @type {string} */ category
    ) =>
      `The category of the \`${supersedingInDocLang}\` reference must be present and contain the value \`${referenceCategory}\` (was: ${category}).`,
  },
  '6.2.39.5': {
    forDocumentCategoryThe: (/** @type {string} */ docCategory) =>
      `for document category "${docCategory}" the document must not contain an extension`,
  },
  '6.2.39.6': {
    noLanguageSpecificTranslation:
      'no language specific translation for "Vulnerability Summary" or "CVE Description" has been recorded',
    forDocumentCategoryAt: (
      /** @type {string} */ docCategoryCsafVulnerabilityReport,
      /** @type {string} */ titles
    ) =>
      `for document category "${docCategoryCsafVulnerabilityReport}" at least one note must exist with title ${titles}.`,
    noteWithTitleShould: (
      /** @type {string} */ titleKey,
      /** @type {string} */ category,
      /** @type {string | undefined} */ category2
    ) =>
      `note with title "${titleKey}" should have category "${category}" but has "${category2}"`,
  },
  '6.2.39.7': {
    forDocumentCategoryThe: (
      /** @type {string} */ docCategoryCsafVulnerabilityReport
    ) =>
      `for document category "${docCategoryCsafVulnerabilityReport}" the document must contain the element "acknowledgments"`,
  },
  '6.2.39.8': {
    forDocumentCategoryThe: (
      /** @type {string} */ docCategoryCsafVulnerabilityReport
    ) =>
      `for document category "${docCategoryCsafVulnerabilityReport}" the document must contain the element "aggregate_severity"`,
  },
  '6.2.39.9': {
    forDocumentCategoryThe: (
      /** @type {string} */ docCategoryCsafVulnerabilityReport
    ) =>
      `for document category "${docCategoryCsafVulnerabilityReport}" the TLP label should be set to "AMBER"`,
  },
  '6.2.50.1': {
    productVersionRangeOf: (
      /** @type {string} */ rangeName,
      /** @type {string} */ productId,
      /** @type {string} */ name,
      /** @type {string} */ productId2
    ) =>
      `Product version range "${rangeName}" of ${productId} overlaps with "${name}" of ${productId2}, which belongs to a contradicting product status group.`,
  },
  '6.2.50.2': {
    productVersionRangeOf: (
      /** @type {string} */ rangeName,
      /** @type {string} */ productId,
      /** @type {string} */ name,
      /** @type {string} */ productId2
    ) =>
      `Product version range "${rangeName}" of ${productId} overlaps with "${name}" of ${productId2}, which belongs to a contradicting product status group.`,
  },
  '6.2.50.3': {
    productVersionRangeOf: (
      /** @type {string} */ rangeName,
      /** @type {string} */ productId,
      /** @type {string} */ name,
      /** @type {string} */ siblingId
    ) =>
      `Product version range "${rangeName}" of ${productId} overlaps with product version "${name}" of ${siblingId}, which belongs to a contradicting product status group.`,
  },
  '6.2.54.3': {
    theExtensionMustNot: 'the extension must not be critical',
  },
  '6.2.56.1': {
    theDateOfThe:
      'the date of the confirmation is older than the newest action it refers to',
  },
  '6.2.56.2': {
    theEntityGroupId: (/** @type {string} */ entity_group_id) =>
      `the entity group ID "${entity_group_id}" is not used and the group has no summary`,
  },
  '6.2.56.3': {
    theEntityIdIs: (/** @type {string} */ entity_id) =>
      `the entity ID "${entity_id}" is defined but never used`,
  },
  '6.2.56.4': {
    theActionExplicitlyMentions:
      'the action explicitly mentions all vulnerabilities of the document',
  },
  '6.2.56.5': {
    theDateOfThe:
      'the date of the action is newer than the newest item of the revision history',
  },
}
