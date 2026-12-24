export const informativeMessages = {
  '6.3.1': {
    cvssV2Only: (/** @type {string} */ product) =>
      `use of cvss v2 as the only scoring system for product ${product}`,
  },
  '6.3.2': {
    upgradeToCvssV31: 'It is recommended to upgrade to CVSS v3.1.',
  },
  '6.3.4': {
    missingCwe: 'missing cwe',
  },
  '6.3.5': {
    hashTooShort: (/** @type {number} */ length) =>
      `hash value is only ${length} characters; minimum recommended length is 64`,
  },
  '6.3.6': {
    nonSelfReferencingUrls:
      'use of non-self referencing urls failing to resolve',
  },
  '6.3.8': {
    hunspellNotAvailable: 'hunspell is not available, spell check was skipped',
    languageNotSupported: (/** @type {string} */ lang) =>
      `language "${lang}" is not supported`,
    hunspellParseError: 'Error while parsing hunspell output',
    spellingMistakes: (/** @type {string} */ words) =>
      `there are spelling mistakes in: ${words}`,
  },
  '6.3.11': {
    versionPrefix: (/** @type {string} */ name) =>
      `version \`${name}\` starts with \`v\`/\`V\` before the version number; omit the prefix`,
  },
  '6.3.12': {
    cvssV4NotPresent: 'cvss_v4 object is not present',
    productNotCoveredByCvssV4:
      'affected product is not covered by a cvss_v4 object',
  },
  '6.3.14': {
    unregisteredNamespace: (/** @type {string} */ namespace) =>
      `SSVC decision point namespace "${namespace}" is unregistered and the document is not labeled TLP:CLEAR`,
  },
  '6.3.15': {
    namespaceExtension:
      'namespace uses an extension and document is not labeled TLP:CLEAR',
  },
  '6.3.16': {
    languageToolNotAvailable: (
      /** @type {string} */ url,
      /** @type {string} */ reason
    ) => `languagetool is not available at ${url}: ${reason}`,
    languageNotSupported: (/** @type {string} */ lang) =>
      `language '${lang}' is not supported by languagetool`,
    grammarCheckFailed: (/** @type {string} */ reason) =>
      `grammar check failed: ${reason}`,
  },
  '6.3.17': {
    licenseNotListed: (/** @type {string} */ licenseKey) =>
      `License identifier ${licenseKey} is not listed in ` +
      `the SPDX license list or Aboutcode's ScanCode LicenseDB`,
  },
  '6.3.18': {
    qualitativeSeverityRatingPresent:
      'qualitative_severity_rating object is present',
  },
  '6.3.19.1': {
    rangesOverlap: (
      /** @type {string} */ rangeName,
      /** @type {string} */ productId,
      /** @type {string} */ siblingName,
      /** @type {string} */ siblingProductId
    ) =>
      `Product version range "${rangeName}" of ${productId} overlaps ` +
      `with "${siblingName}" of ${siblingProductId}, which belongs ` +
      'to the same product status group.',
  },
  '6.3.19.2': {
    rangesOverlap: (
      /** @type {string} */ rangeName,
      /** @type {string} */ productId,
      /** @type {string} */ siblingName,
      /** @type {string} */ siblingProductId
    ) =>
      `Product version range "${rangeName}" of ${productId} overlaps ` +
      `with "${siblingName}" of ${siblingProductId}, which belongs ` +
      'to the same product status group.',
  },
  '6.3.19.3': {
    versionInRange: (
      /** @type {string} */ siblingName,
      /** @type {string} */ siblingProductId,
      /** @type {string} */ rangeName,
      /** @type {string} */ productId
    ) =>
      `Product version "${siblingName}" of ${siblingProductId} is ` +
      `part of the product version range "${rangeName}" of ` +
      `${productId} and both belong to the same product status group.`,
  },
  '6.3.19.4': {
    rangesOverlap: (/** @type {string} */ other, /** @type {string} */ range) =>
      `Product version range "${other}" overlaps with the sibling product version range "${range}".`,
  },
  '6.3.19.5': {
    versionInSiblingRange: (
      /** @type {string} */ siblingName,
      /** @type {string} */ rangeName
    ) =>
      `Product version "${siblingName}" is part of the sibling product version range "${rangeName}".`,
  },
  '6.3.20': {
    systemNameNotRegistered: (/** @type {string} */ systemName) =>
      `the system name ${systemName} is not registered in RVISC`,
  },
  '6.3.21.1': {
    essentialExtensionCategory: 'extension category is essential',
  },
  '6.3.21.3': {
    documentExtensionsExists: `The element "$.document.x_extensions" exists.`,
  },
  '6.3.21.4': {
    extensionsInBranches:
      'The element "x_extensions" exists in a path that starts with "$.product_tree.branches".',
  },
  '6.3.21.5': {
    extensionsInFullProductNames:
      'The element "x_extensions" exists in the list of full product names.',
  },
  '6.3.21.6': {
    extensionsInProductPaths:
      'The element "x_extensions" exists in the list of product paths.',
  },
  '6.3.21.7': {
    usageOfExtensions: 'usage of extensions',
  },
  '6.3.21.8': {
    extensionsInVulnerability:
      'The element "x_extensions" exists inside a "vulnerabilities" item.',
  },
  '6.3.21.9': {
    extensionsAtRoot: 'The element "$.x_extensions" exists at the root level',
  },
  '6.3.22': {
    nestedProductPath: (/** @type {string} */ productId) =>
      `nested product path detected for product_id: ${productId}`,
  },
  '6.3.23.1': {
    missingInvolvement: (/** @type {string} */ category) =>
      `for document category "${category}" the document should have an "involvement" element`,
  },
  '6.3.23.2': {
    missingDisclosureDate: (/** @type {string} */ category) =>
      `for document category "${category}" every vulnerability ` +
      `should contain a "disclosure_date" element`,
  },
  '6.3.24': {
    noEmailInUserId:
      'no email given in the user ID of the OpenPGP key retrieved',
    emailMismatch: (
      /** @type {string} */ keyEmail,
      /** @type {string} */ documentEmail
    ) =>
      `email \`${keyEmail}\` provided in the user ID of the OpenPGP key retrieved ` +
      `does not match email \`${documentEmail}\` given in the CSAF document`,
  },
  '6.3.25': {
    notLatestVersion: (
      /** @type {string} */ version,
      /** @type {string} */ decisionPoint,
      /** @type {string} */ latest
    ) =>
      `version ${version} of the decision point ${decisionPoint} is not the latest version available (${latest})`,
  },
  '6.3.26.1': {
    vulnerabilityNotCovered:
      'the vulnerability is not covered by the involvement',
  },
  '6.3.26.2': {
    entityGroupUnused: (/** @type {string} */ groupId) =>
      `the entity group ID "${groupId}" is defined but never used`,
  },
  '6.3.26.3': {
    entityGroupNameUsed: (/** @type {string} */ name) =>
      `the name "${name}" is already used for another entity group`,
  },
  '6.3.26.4': {
    entityNameUsed: (/** @type {string} */ name) =>
      `the name "${name}" is already used for another entity`,
  },
}
