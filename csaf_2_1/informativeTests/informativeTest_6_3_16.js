/*
  This test depends on the languagetool server to be available. See
  https://languagetool.org/de. A compose file is available at
  `dev/languagetool/compose.yml` to start an instance.
 */

import { jtdAjv as ajv } from '#lib/jtdAjv.js'
import bcp47 from 'bcp47'
import { walkPath } from '#lib/walkPaths.js'
import { context } from '#lib/shared/context.js'
import { informativeMessages } from '../messages/informativeMessages.js'

const inputSchema = /** @type {const} */ ({
  additionalProperties: true,
  optionalProperties: {
    document: {
      additionalProperties: true,
      optionalProperties: {
        lang: { type: 'string' },
      },
    },
  },
})

const validateInput = ajv.compile(inputSchema)

const CONCURRENCY = 6
const REQUEST_TIMEOUT_MS = 30000

const paths = [
  '/document/acknowledgments[]/summary',
  '/document/aggregate_severity/text',
  '/document/distribution/text',
  '/document/involvement/actions[]/summary',
  '/document/involvement/entities[]/contact/details',
  '/document/involvement/entity_groups[]/summary',
  '/document/notes[]/audience',
  '/document/notes[]/text',
  '/document/notes[]/title',
  '/document/publisher/contact/details',
  '/document/publisher/issuing_authority',
  '/document/references[]/summary',
  '/document/title',
  '/document/tracking/revision_history[]/summary',
  '/product_tree/product_groups[]/summary',
  '/vulnerabilities[]/acknowledgments[]/summary',
  '/vulnerabilities[]/notes[]/audience',
  '/vulnerabilities[]/notes[]/text',
  '/vulnerabilities[]/notes[]/title',
  '/vulnerabilities[]/references[]/summary',
  '/vulnerabilities[]/remediations[]/details',
  '/vulnerabilities[]/remediations[]/entitlements[]',
  '/vulnerabilities[]/remediations[]/restart_required/details',
  '/vulnerabilities[]/threats[]/details',
  '/vulnerabilities[]/title',
]

/** @typedef {{ code: string; longCode?: string }} Language */
/**
 * @typedef {object} Match
 * @property {string} message
 * @property {{ text: string; offset: number; length: number }} [context]
 */

/** @type {Map<string, Promise<Language[]>>} */
const languageCache = new Map()

/**
 * If the document language is given it SHALL be tested that a grammar check for
 * the given language does not find any mistakes. The test SHALL be skipped if
 * the document language is not set. It SHALL fail if the given language is not
 * supported.
 *
 * @param {unknown} doc
 * @returns
 */
export async function informativeTest_6_3_16(doc) {
  const ctx = {
    infos: /** @type {Array<{ message: string; instancePath: string }>} */ ([]),
  }

  if (!validateInput(doc)) {
    return ctx
  }

  const lang = doc.document?.lang
  if (!lang) {
    return ctx
  }

  /** @type {Language[]} */
  let languages
  try {
    languages = await getLanguages()
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error)
    ctx.infos.push({
      instancePath: '/document/lang',
      message: informativeMessages['6.3.16'].languageToolNotAvailable(
        context.languageToolUrl,
        reason
      ),
    })
    return ctx
  }

  const languageToolLang = findLanguage(lang, languages)
  if (!languageToolLang) {
    ctx.infos.push({
      instancePath: '/document/lang',
      message: informativeMessages['6.3.16'].languageNotSupported(lang),
    })
    return ctx
  }

  // Identical texts (e.g. repeated titles) only need to be checked once.
  /** @type {Map<string, string[]>} */
  const pathsByText = new Map()
  for (const path of paths) {
    await walkPath(doc, path, async (instancePath, value) => {
      if (typeof value === 'string' && value.trim()) {
        const instancePaths = pathsByText.get(value)
        if (instancePaths) instancePaths.push(instancePath)
        else pathsByText.set(value, [instancePath])
      }
    })
  }

  // A failing request must not discard the results of the other texts.
  /** @type {Map<string, string>} */
  const messages = new Map()
  const queue = [...pathsByText.keys()]
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      for (let text; (text = queue.shift()) !== undefined;) {
        try {
          const message = (await checkString(text, languageToolLang))
            .map((m) => `"${flaggedText(m)}": ${m.message}`)
            .join('; ')
          if (message) messages.set(text, message)
        } catch (error) {
          const reason = error instanceof Error ? error.message : String(error)
          messages.set(
            text,
            informativeMessages['6.3.16'].grammarCheckFailed(reason)
          )
        }
      }
    })
  )

  for (const [text, instancePaths] of pathsByText) {
    const message = messages.get(text)
    if (!message) continue
    for (const instancePath of instancePaths) {
      ctx.infos.push({ instancePath, message })
    }
  }

  return ctx
}

/**
 * The list of supported languages does not change, so it is requested only
 * once per server. A failed request is not cached.
 *
 * @returns {Promise<Language[]>}
 */
function getLanguages() {
  const url = context.languageToolUrl
  let languages = languageCache.get(url)
  if (!languages) {
    languages = fetchJson(new URL('/v2/languages', url), {
      headers: { accept: 'application/json' },
    })
    languageCache.set(url, languages)
    languages.catch(() => languageCache.delete(url))
  }
  return languages
}

/**
 * Returns the language code languagetool expects for the given document
 * language, e.g. `en-US` for `en`.
 *
 * @param {string} lang
 * @param {Language[]} languages
 */
function findLanguage(lang, languages) {
  const codeOf = (/** @type {Language} */ l) => l.longCode ?? l.code
  const primary = bcp47.parse(lang)?.langtag?.language?.language?.toLowerCase()

  const found =
    languages.find((l) => codeOf(l).toLowerCase() === lang.toLowerCase()) ??
    languages.find((l) => l.code === primary && codeOf(l) === l.code) ??
    languages.find((l) => l.code === primary)
  return found && codeOf(found)
}

/**
 * The part of the text languagetool complains about.
 *
 * @param {Match} match
 */
function flaggedText({ context }) {
  return context
    ? context.text.slice(context.offset, context.offset + context.length)
    : ''
}

/**
 * @param {string} str
 * @param {string} lng
 * @returns {Promise<Match[]>}
 */
async function checkString(str, lng) {
  /** @type {{ matches: Match[] }} */
  const json = await fetchJson(new URL('/v2/check', context.languageToolUrl), {
    method: 'POST',
    body: new URLSearchParams([
      ['language', lng],
      ['text', str],
    ]),
  })
  return json.matches
}

/**
 * @param {URL} url
 * @param {RequestInit} init
 */
async function fetchJson(url, init) {
  const res = await fetch(url, {
    ...init,
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  })
  if (!res.ok) {
    throw new Error(
      `request to languagetool at ${context.languageToolUrl} failed with status ${res.status}`
    )
  }
  return res.json()
}
