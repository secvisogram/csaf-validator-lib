import { parse } from '#lib/spdx/spdx.js'

/** @typedef {import('#lib/spdx/spdx.js').ParseResult} ParseResult */
/** @typedef {Extract<ParseResult, { type: 'SIMPLE_EXPRESSION' }>} SimpleExpression */

/**
 * Recursively collects the results of `collect` for every simple expression
 * (a license with an optional `WITH` exception) of a parsed license expression.
 *
 * @template T
 * @param {ParseResult} parsedExpression
 * @param {(simpleExpression: SimpleExpression) => Array<T>} collect
 * @returns {Array<T>}
 */
function collectFromParsedExpression(parsedExpression, collect) {
  if (parsedExpression.type === 'SIMPLE_EXPRESSION') {
    return collect(parsedExpression)
  }
  return [
    ...collectFromParsedExpression(parsedExpression.left, collect),
    ...collectFromParsedExpression(parsedExpression.right, collect),
  ]
}

/**
 * Parses the license expression and collects the results of `collect` for
 * every simple expression in it.
 * When the license expression is missing or not valid SPDX the check is skipped
 * (this is checked in 6.1.54).
 *
 * @template T
 * @param {string | null | undefined} licenseExpression
 * @param {(simpleExpression: SimpleExpression) => Array<T>} collect
 * @returns {Array<T>} empty array when the expression is missing or not valid
 */
export function collectFromLicenseExpression(licenseExpression, collect) {
  if (!licenseExpression) {
    return []
  }
  try {
    return collectFromParsedExpression(parse(licenseExpression), collect)
  } catch (e) {
    return []
  }
}
