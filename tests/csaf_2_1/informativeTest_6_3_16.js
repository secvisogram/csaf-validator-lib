import { informativeTest_6_3_16 } from '../../csaf_2_1/informativeTests.js'
import { context } from '#lib/shared/context.js'

describe('informativeTest_6_3_16', function () {
  it('only runs on relevant documents', async function () {
    expect(
      (await informativeTest_6_3_16({ document: 'mydoc' })).infos.length
    ).to.eq(0)
  })

  it('is skipped when no document language is set', async function () {
    const result = await informativeTest_6_3_16({ document: {} })
    expect(result.infos.length).to.eq(0)
  })

  describe('with mocked languagetool', function () {
    /** @type {typeof fetch} */
    let originalFetch
    /** @type {string[]} */
    let checked

    beforeEach(function () {
      originalFetch = globalThis.fetch
      checked = []
      globalThis.fetch = /** @type {typeof fetch} */ (
        async (input, init) => {
          const url = String(input)
          if (url.endsWith('/v2/languages')) {
            return Response.json([
              { code: 'en', longCode: 'en-US' },
              { code: 'de', longCode: 'de-DE' },
            ])
          }
          const body = /** @type {URLSearchParams} */ (init?.body)
          checked.push(`${body.get('language')}:${body.get('text')}`)
          return Response.json({
            matches: [
              {
                message: 'bad',
                context: { text: 'xyz', offset: 0, length: 1 },
              },
            ],
          })
        }
      )
    })

    afterEach(function () {
      globalThis.fetch = originalFetch
    })

    it('does not throw on malformed data and checks spec paths once per text', async function () {
      const result = await informativeTest_6_3_16({
        document: {
          lang: 'en',
          title: 'same',
          notes: [1, { text: 'same' }, { text: '  ' }],
          publisher: { contact: { details: 'x' } },
          involvement: { actions: [{ summary: 'y' }] },
        },
        vulnerabilities: [{ involvements: [{ summary: 'ignored' }] }],
      })
      expect(result.infos.map((i) => i.instancePath).sort()).to.deep.eq([
        '/document/involvement/actions/0/summary',
        '/document/notes/1/text',
        '/document/publisher/contact/details',
        '/document/title',
      ])
      expect(checked.sort()).to.deep.eq(['en-US:same', 'en-US:x', 'en-US:y'])
      expect(result.infos[0].message).to.eq('"x": bad')
    })

    it('reports a failing request without discarding other results', async function () {
      const mocked = globalThis.fetch
      globalThis.fetch = /** @type {typeof fetch} */ (
        async (input, init) => {
          const body = /** @type {URLSearchParams | undefined} */ (init?.body)
          if (body?.get('text') === 'broken') {
            return new Response('', { status: 500 })
          }
          return mocked(input, init)
        }
      )
      const result = await informativeTest_6_3_16({
        document: {
          lang: 'en',
          title: 'broken',
          publisher: { issuing_authority: 'ok' },
        },
      })
      expect(result.infos.map((i) => i.instancePath).sort()).to.deep.eq([
        '/document/publisher/issuing_authority',
        '/document/title',
      ])
      expect(
        result.infos.find((i) => i.instancePath === '/document/title')?.message
      ).to.contain('grammar check failed')
    })
  })

  describe('language lookup and error handling', function () {
    const originalFetch = globalThis.fetch
    const originalUrl = context.languageToolUrl
    let urlCounter = 0

    /**
     * @param {unknown} languages
     * @param {(text: string) => Response | Promise<Response>} [check]
     */
    function mockServer(languages, check) {
      // The language list is cached per url, so every test uses its own.
      context.languageToolUrl = `http://languagetool-mock-${urlCounter++}.test`
      globalThis.fetch = /** @type {typeof fetch} */ (
        async (input, init) => {
          if (String(input).endsWith('/v2/languages')) {
            return Response.json(languages)
          }
          const body = /** @type {URLSearchParams} */ (init?.body)
          return (
            check?.(String(body.get('text'))) ?? Response.json({ matches: [] })
          )
        }
      )
    }

    afterEach(function () {
      globalThis.fetch = originalFetch
      context.languageToolUrl = originalUrl
    })

    /** @param {string} lang */
    const run = (lang) =>
      informativeTest_6_3_16({ document: { lang, title: 'text' } })

    it('matches a language without longCode by its code', async function () {
      mockServer([{ code: 'fr' }])
      expect((await run('FR')).infos.length).to.eq(0)
    })

    it('prefers a language whose long code equals its code', async function () {
      mockServer(
        [
          { code: 'de', longCode: 'de-AT' },
          { code: 'de', longCode: 'de' },
        ],
        () => Response.json({ matches: [{ message: 'm' }] })
      )
      const result = await run('de-CH')
      expect(result.infos.map((i) => i.message)).to.deep.eq(['"": m'])
    })

    it('falls back to any variant of the primary language', async function () {
      mockServer([{ code: 'de', longCode: 'de-DE' }])
      expect((await run('de-CH')).infos.length).to.eq(0)
    })

    it('reports a language without a language subtag as unsupported', async function () {
      mockServer([{ code: 'de', longCode: 'de-DE' }])
      const result = await run('x-private')
      expect(result.infos.map((i) => i.instancePath)).to.deep.eq([
        '/document/lang',
      ])
    })

    it('reports a non-Error failure of a request', async function () {
      mockServer([{ code: 'en', longCode: 'en-US' }], () => {
        throw 'boom'
      })
      const result = await run('en')
      expect(result.infos.map((i) => i.message)).to.deep.eq([
        'grammar check failed: boom',
      ])
    })

    it('reports an unavailable languages endpoint without rejecting', async function () {
      mockServer([])
      globalThis.fetch = /** @type {typeof fetch} */ (
        async () => new Response('', { status: 503 })
      )
      const result = await run('en')
      expect(result.infos.map((i) => i.instancePath)).to.deep.eq([
        '/document/lang',
      ])
      expect(result.infos[0].message).to.contain('not available')
    })

    it('reports a non-Error failure of the languages request', async function () {
      mockServer([])
      globalThis.fetch = /** @type {typeof fetch} */ (
        async () => {
          throw 'boom'
        }
      )
      const result = await run('en')
      expect(result.infos[0].message).to.contain('not available')
      expect(result.infos[0].message).to.contain('boom')
    })

    it('does not cache a failed languages request', async function () {
      mockServer([])
      const working = globalThis.fetch
      let fail = true
      globalThis.fetch = /** @type {typeof fetch} */ (
        async (input, init) =>
          fail ? new Response('', { status: 503 }) : working(input, init)
      )
      expect((await run('en')).infos[0].message).to.contain('not available')
      fail = false
      expect((await run('en')).infos.length).to.eq(1)
    })
  })
})
