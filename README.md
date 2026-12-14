# BSI CSAF Validator Lib

- [About The Project](#about-the-project)
- [Getting Started](#getting-started)
- [How to use](#how-to-use)
  - [Strict Mode](#strict-mode)
  - [API](#api)
    - [Interfaces](#interfaces)
      - [How `isValid` is computed](#how-isvalid-is-computed)
    - CSAF 2.0
      - [Module `schemaTests.js`](#module-schematestsjs)
      - [Module `mandatoryTests.js`](#module-mandatorytestsjs)
      - [Module `optionalTests.js`](#module-optionaltestsjs)
      - [Module `informativeTests.js`](#module-informativetestsjs)
      - [Module `basic.js`](#module-basicjs)
      - [Module `extended.js`](#module-extendedjs)
      - [Module `full.js`](#module-fulljs)
    - CSAF 2.1 (experimental)
      - [Known Issues](#known-issues)
      - [Module `csaf_2_1/schemaTests.js`](#module-csaf_2_1schematestsjs)
      - [Module `csaf_2_1/mandatoryTests.js`](#module-csaf_2_1mandatorytestsjs)
      - [Module `csaf_2_1/recommendedTests.js`](#module-csaf_2_1recommendedtestsjs)
      - [Module `csaf_2_1/informativeTests.js`](#module-csaf_2_1informativetestsjs)
      - [Module `csaf_2_1/basic.js`](#module-csaf_2_1basicjs)
      - [Module `csaf_2_1/extended.js`](#module-csaf_2_1extendedjs)
      - [Module `csaf_2_1/full.js`](#module-csaf_2_1fulljs)
      - [Module `csaf_2_1/nonExternalRequestFree.js`](#module-csaf_2_1nonexternalrequestfreejs)
      - [Module `csaf_2_1/externalRequestFree.js`](#module-csaf_2_1externalrequestfreejs)
      - [Module `csaf_2_1/validateStrict.js`](#module-csaf_2_1validatestrictjs)
    - [Module `validate.js`](#module-validatejs)
    - [Module `validateStrict.js`](#module-validatestrictjs)
    - [Module `strip.js`](#module-stripjs)
    - [Module `cwe.js`](#module-cwejs)
- [Testing](#testing)
- [Contributing](#contributing)
- [Dependencies](#dependencies)

## About The Project

This JavaScript library is intended to include logic that can be shared across application working with CSAF.

[(back to top)](#bsi-csaf-validator-lib)

## Getting Started

Add the library to your project by using one of the following methods.
After that you can reference the modules from within your JavaScript application.

### Using the official npm package

There is an [official package](https://www.npmjs.com/package/@secvisogram/csaf-validator-lib) in the npm registry.

You can add it to your project using the following command:

```sh
npm install @secvisogram/csaf-validator-lib
```

### Using a git subtree

> **NOTE**: `csaf-validator-lib` is now published as an [npm package](#using-the-official-npm-package). It is recommended to use this instead of including a subtree of the package.

You can also include this library as a subtree in your repository.

- include as git subtree

  ```sh
  git subtree add --prefix csaf-validator-lib https://github.com/secvisogram/csaf-validator-lib.git main --squash
  ```

- install dependencies

  ```sh
  cd csaf-validator-lib && npm ci --omit=dev
  ```

- This repository includes git submodules. Make sure to initialize and update
  the submodules before you start working with the repository.

  ```sh
  git submodule update --init --recursive
  ```

- For test 6.3.8 an installation of hunspell as well as all languages that
  you want to spell check is required.
- For test 6.3.16 a running LanguageTool server is required.
  See [Running LanguageTool for informative test 6.3.16](#running-languagetool-for-informative-test-6316) for more
  information.

### Managing Hunspell languages

A CSAF Document can contain a [language](https://docs.oasis-open.org/csaf/csaf/v2.0/cs02/csaf-v2.0-cs02.html#3216-document-property---language).
For example, valid entries could be `en` or `en-US`. When running test 6.3.8 we
try to match this language to the list of installed hunspell languages. If the
region is specified (like in `en-US`) and the corresponding language is
installed the test will run. If you want/need to check a `en` language
specifically with `en-US` (or any other variant) you need to make sure that you
link `en` to `en-US` using a symlink.

Example of linking `en` to `en-US`:

```sh
ln -s /usr/share/hunspell/en_US.aff /usr/share/hunspell/en.aff
ln -s /usr/share/hunspell/en_US.dic /usr/share/hunspell/en.dic
```

You can find out what languages you have installed by running `hunspell -D`.

If you need additional languages they are most likely available in the
repository of your distribution. If you have a custom dictionary
copy them in the directory provided by the command above. Hunspell should
automatically recognize them.

### Running LanguageTool for informative test 6.3.16

Informative test 6.3.16 requires a running LanguageTool server.
The default URL in this library is `http://localhost:8010`.
If the server is not reachable, the test reports an info at `/document/lang` instead of failing the validation.
To use a different server, change the shared context before validating:

```js
import { context } from '@secvisogram/csaf-validator-lib/context.js'

context.languageToolUrl = 'https://languagetool.example.com'
```

The URL is global: all validations in the same process use the same server.

You can start LanguageTool with Docker Compose from the repository root:

```sh
docker compose -f dev/languagetool/compose.yml up -d
```

Public LanguageTool instances limit the length of a single text (about 20,000 characters).
Longer texts are rejected with HTTP 413 and are reported as `grammar check failed: …` for the affected path.
A self-hosted server does not have this limit by default.

[(back to top)](#bsi-csaf-validator-lib)

## How to use

- example usage

  ```js
  import validateStrict from '../csaf-validator-lib/validateStrict.js'
  import * as mandatory from '../csaf-validator-lib/mandatoryTests.js'
  import { optionalTest_6_2_1 } from '../csaf-validator-lib/optionalTests.js'
  import { csaf_2_0_strict } from './schemaTests.js'

  const document = {}
  const tests = [
    csaf_2_0_strict,
    ...Object.values(mandatory),
    optionalTest_6_2_1,
  ]

  const result = await validateStrict(tests, document)
  ```

[(back to top)](#bsi-csaf-validator-lib)

### Strict Mode

The library has two validate functions, `validate` and `validateStrict`.
`validateStrict` checks whether the test that should be executed was defined in
the library. Otherwise, it throws an error. To extend the library you can use
the `validate` function instead. In such case, **the calling function is
responsible for checking** whether the test function passed to the
`csaf-validator-lib` is benign. **Calling arbitrary** functions (especially
those resulting from user input) may result in a **code execution
vulnerability**. Therefore, the check of the test function to determine whether
it is benign **MUST be done before calling** it.
To proceed this dangerous path, use the `validate` function.

CSAF 2.1 has its own strict validator, `csaf_2_1/validateStrict.js`, with an
allowlist made of the CSAF 2.1 tests only.

[(back to top)](#bsi-csaf-validator-lib)

## API

### Interfaces

```typescript
interface Result {
  isValid: boolean
  warnings: Array<{ message: string; instancePath: string }>
  errors: Array<{ message: string; instancePath: string }>
  infos: Array<{ message: string; instancePath: string }>
}
```

```typescript
interface TestResult {
  isValid?: boolean
  warnings?: Array<{ message: string; instancePath: string }>
  errors?: Array<{ message: string; instancePath: string }>
  infos?: Array<{ message: string; instancePath: string }>
}
```

#### How `isValid` is computed

The validator follows the severity categorisation defined by the CSAF 2.0 standard and distinguishing between three
levels: `errors`, `warnings`, and `infos`:

| Array      | Produced by                              | Meaning                                                         |
| ---------- | ---------------------------------------- | --------------------------------------------------------------- |
| `errors`   | Schema tests and mandatory tests (6.1.x) | The document violates a **MUST** requirement                    |
| `warnings` | Optional tests (6.2.x)                   | The document deviates from a **SHOULD**/recommended requirement |
| `infos`    | Informative tests (6.3.x)                | Informational finding, no requirement violated                  |

Only `errors` affect `isValid`:

- **Per-test `isValid`** (`TestResult.isValid`): a test is only invalid (`isValid: false`) if it reports `errors`.
  By contrast, `warnings` and `infos` never cause a test to be marked invalid. If a test doesn't set `isValid`
  explicitly, `validate.js`/`validateStrict.js` default it to `true`.
- **Overall `isValid`** (`Result.isValid`): the logical AND of all per-test
  `isValid` values. It is `false` only if at least one test produced
  `errors` (i.e. a schema or mandatory/6.1.x test failed).

Because optional tests (6.2.x) are designed to produce only`warnings`, an optional test can legitimately report
`isValid: true` alongside one or more `warnings`. In this case, the document does not violate a mandatory requirement;
it merely deviates from an optional recommendation.

> **Note:** It may seem counterintuitive that a test or even the overall document can be reported as `isValid: true` while it still
> produced one or more `warnings`. This is intentional: `isValid` only
> answers the question "does the document violate a **MUST** requirement of
> the CSAF standard?", not "are there any findings at all?".
>
> Callers that want to treat `warnings` or `infos` as a failure condition need to
> check `warnings.length`/`infos.length` explicitly in addition to
> `isValid`.

```typescript
/**
 * Every document test has its identifier set as the functions name. You can access
 * it using `<myTest>.name`
 */
type DocumentTest = (doc: any) => TestResult | Promise<TestResult>
```

[(back to top)](#bsi-csaf-validator-lib)

### CSAF 2.0

#### Module `schemaTests.js`

```typescript
export const csaf_2_0_strict: DocumentTest
export const csaf_2_0: DocumentTest
```

[(back to top)](#bsi-csaf-validator-lib)

#### Module `mandatoryTests.js`

```typescript
export const mandatoryTest_6_1_1: DocumentTest
export const mandatoryTest_6_1_2: DocumentTest
export const mandatoryTest_6_1_3: DocumentTest
export const mandatoryTest_6_1_4: DocumentTest
export const mandatoryTest_6_1_5: DocumentTest
export const mandatoryTest_6_1_6: DocumentTest
export const mandatoryTest_6_1_7: DocumentTest
export const mandatoryTest_6_1_8: DocumentTest
export const mandatoryTest_6_1_9: DocumentTest
export const mandatoryTest_6_1_10: DocumentTest
export const mandatoryTest_6_1_11: DocumentTest
export const mandatoryTest_6_1_12: DocumentTest
export const mandatoryTest_6_1_13: DocumentTest
export const mandatoryTest_6_1_14: DocumentTest
export const mandatoryTest_6_1_15: DocumentTest
export const mandatoryTest_6_1_16: DocumentTest
export const mandatoryTest_6_1_17: DocumentTest
export const mandatoryTest_6_1_18: DocumentTest
export const mandatoryTest_6_1_19: DocumentTest
export const mandatoryTest_6_1_20: DocumentTest
export const mandatoryTest_6_1_21: DocumentTest
export const mandatoryTest_6_1_22: DocumentTest
export const mandatoryTest_6_1_23: DocumentTest
export const mandatoryTest_6_1_24: DocumentTest
export const mandatoryTest_6_1_25: DocumentTest
export const mandatoryTest_6_1_26: DocumentTest
export const mandatoryTest_6_1_27_1: DocumentTest
export const mandatoryTest_6_1_27_2: DocumentTest
export const mandatoryTest_6_1_27_3: DocumentTest
export const mandatoryTest_6_1_27_4: DocumentTest
export const mandatoryTest_6_1_27_5: DocumentTest
export const mandatoryTest_6_1_27_6: DocumentTest
export const mandatoryTest_6_1_27_7: DocumentTest
export const mandatoryTest_6_1_27_8: DocumentTest
export const mandatoryTest_6_1_27_9: DocumentTest
export const mandatoryTest_6_1_27_10: DocumentTest
export const mandatoryTest_6_1_27_11: DocumentTest
export const mandatoryTest_6_1_28: DocumentTest
export const mandatoryTest_6_1_29: DocumentTest
export const mandatoryTest_6_1_30: DocumentTest
export const mandatoryTest_6_1_31: DocumentTest
export const mandatoryTest_6_1_32: DocumentTest
export const mandatoryTest_6_1_33: DocumentTest
```

[(back to top)](#bsi-csaf-validator-lib)

#### Module `optionalTests.js`

```typescript
export const optionalTest_6_2_1: DocumentTest
export const optionalTest_6_2_2: DocumentTest
export const optionalTest_6_2_3: DocumentTest
export const optionalTest_6_2_4: DocumentTest
export const optionalTest_6_2_5: DocumentTest
export const optionalTest_6_2_6: DocumentTest
export const optionalTest_6_2_7: DocumentTest
export const optionalTest_6_2_8: DocumentTest
export const optionalTest_6_2_9: DocumentTest
export const optionalTest_6_2_10: DocumentTest
export const optionalTest_6_2_11: DocumentTest
export const optionalTest_6_2_12: DocumentTest
export const optionalTest_6_2_13: DocumentTest
export const optionalTest_6_2_14: DocumentTest
export const optionalTest_6_2_15: DocumentTest
export const optionalTest_6_2_16: DocumentTest
export const optionalTest_6_2_17: DocumentTest
export const optionalTest_6_2_18: DocumentTest
export const optionalTest_6_2_19: DocumentTest
export const optionalTest_6_2_20: DocumentTest
```

[(back to top)](#bsi-csaf-validator-lib)

#### Module `informativeTests.js`

```typescript
export const informativeTest_6_3_1: DocumentTest
export const informativeTest_6_3_2: DocumentTest
export const informativeTest_6_3_3: DocumentTest
export const informativeTest_6_3_4: DocumentTest
export const informativeTest_6_3_5: DocumentTest
export const informativeTest_6_3_6: DocumentTest
export const informativeTest_6_3_7: DocumentTest
export const informativeTest_6_3_8: DocumentTest
export const informativeTest_6_3_9: DocumentTest
export const informativeTest_6_3_10: DocumentTest
export const informativeTest_6_3_11: DocumentTest
```

[(back to top)](#bsi-csaf-validator-lib)

#### Module `basic.js`

This module exports the strict schema test and all mandatory tests except `6.1.8`.

[(back to top)](#bsi-csaf-validator-lib)

#### Module `extended.js`

This module exports all tests included in `basic.js` and all optional tests.

[(back to top)](#bsi-csaf-validator-lib)

#### Module `full.js`

This module exports all tests included in `extended.js` and all informative tests.

[(back to top)](#bsi-csaf-validator-lib)

### CSAF 2.1 (experimental)

**HEADS UP**: The feature set in this section is not stable nor complete yet and changes without introducing a major version update. Please use it with caution! As soon as it becomes stable this README will be updated.

In CSAF 2.1 the "optional tests" have been renamed to "recommended tests".

#### Known Issues

The CVSS 4.0 computation is still under debate as it it unclear from the specification how to compute threatScore and environmentalScore.

The following tests are not yet implemented and therefore missing:

**Mandatory Tests**

- Mandatory Test 6.1.60.2
- Mandatory Test 6.1.60.3

**Recommended Tests**

- Recommended Test 6.2.20
- Recommended Test 6.2.38
- Recommended Test 6.2.51
- Recommended Test 6.2.54.1
- Recommended Test 6.2.54.2
- Recommended Test 6.2.54.4

**Informative Tests**

- Informative Test 6.3.13
- Informative Test 6.3.21.2

#### Module `csaf_2_1/schemaTests.js`

```typescript
export const csaf_2_0_strict: DocumentTest
export const csaf_2_0: DocumentTest
```

[(back to top)](#bsi-csaf-validator-lib)

#### Module `csaf_2_1/mandatoryTests.js`

```typescript
export const mandatoryTest_6_1_1: DocumentTest
export const mandatoryTest_6_1_2: DocumentTest
export const mandatoryTest_6_1_3: DocumentTest
export const mandatoryTest_6_1_4: DocumentTest
export const mandatoryTest_6_1_5: DocumentTest
export const mandatoryTest_6_1_6: DocumentTest
export const mandatoryTest_6_1_7: DocumentTest
export const mandatoryTest_6_1_8: DocumentTest
export const mandatoryTest_6_1_9: DocumentTest
export const mandatoryTest_6_1_10: DocumentTest
export const mandatoryTest_6_1_11: DocumentTest
export const mandatoryTest_6_1_12: DocumentTest
export const mandatoryTest_6_1_13: DocumentTest
export const mandatoryTest_6_1_14: DocumentTest
export const mandatoryTest_6_1_15: DocumentTest
export const mandatoryTest_6_1_16: DocumentTest
export const mandatoryTest_6_1_17: DocumentTest
export const mandatoryTest_6_1_18: DocumentTest
export const mandatoryTest_6_1_19: DocumentTest
export const mandatoryTest_6_1_20: DocumentTest
export const mandatoryTest_6_1_21: DocumentTest
export const mandatoryTest_6_1_22: DocumentTest
export const mandatoryTest_6_1_23: DocumentTest
export const mandatoryTest_6_1_24: DocumentTest
export const mandatoryTest_6_1_25: DocumentTest
export const mandatoryTest_6_1_26: DocumentTest
export const mandatoryTest_6_1_27_1: DocumentTest
export const mandatoryTest_6_1_27_2: DocumentTest
export const mandatoryTest_6_1_27_3: DocumentTest
export const mandatoryTest_6_1_27_4: DocumentTest
export const mandatoryTest_6_1_27_5: DocumentTest
export const mandatoryTest_6_1_27_6: DocumentTest
export const mandatoryTest_6_1_27_7: DocumentTest
export const mandatoryTest_6_1_27_8: DocumentTest
export const mandatoryTest_6_1_27_9: DocumentTest
export const mandatoryTest_6_1_27_10: DocumentTest
export const mandatoryTest_6_1_27_11: DocumentTest
export const mandatoryTest_6_1_27_12: DocumentTest
export const mandatoryTest_6_1_27_13: DocumentTest
export const mandatoryTest_6_1_27_14: DocumentTest
export const mandatoryTest_6_1_27_15: DocumentTest
export const mandatoryTest_6_1_27_16: DocumentTest
export const mandatoryTest_6_1_27_17: DocumentTest
export const mandatoryTest_6_1_27_18: DocumentTest
export const mandatoryTest_6_1_27_19: DocumentTest
export const mandatoryTest_6_1_27_20: DocumentTest
export const mandatoryTest_6_1_28: DocumentTest
export const mandatoryTest_6_1_29: DocumentTest
export const mandatoryTest_6_1_30: DocumentTest
export const mandatoryTest_6_1_31: DocumentTest
export const mandatoryTest_6_1_32: DocumentTest
export const mandatoryTest_6_1_33: DocumentTest
export const mandatoryTest_6_1_34: DocumentTest
export const mandatoryTest_6_1_35: DocumentTest
export const mandatoryTest_6_1_36: DocumentTest
export const mandatoryTest_6_1_37: DocumentTest
export const mandatoryTest_6_1_38: DocumentTest
export const mandatoryTest_6_1_39: DocumentTest
export const mandatoryTest_6_1_40: DocumentTest
export const mandatoryTest_6_1_41: DocumentTest
export const mandatoryTest_6_1_42: DocumentTest
export const mandatoryTest_6_1_43: DocumentTest
export const mandatoryTest_6_1_44: DocumentTest
export const mandatoryTest_6_1_45: DocumentTest
export const mandatoryTest_6_1_46: DocumentTest
export const mandatoryTest_6_1_47: DocumentTest
export const mandatoryTest_6_1_48: DocumentTest
export const mandatoryTest_6_1_49: DocumentTest
export const mandatoryTest_6_1_50: DocumentTest
export const mandatoryTest_6_1_51: DocumentTest
export const mandatoryTest_6_1_52: DocumentTest
export const mandatoryTest_6_1_53: DocumentTest
export const mandatoryTest_6_1_55: DocumentTest
export const mandatoryTest_6_1_56: DocumentTest
export const mandatoryTest_6_1_57: DocumentTest
export const mandatoryTest_6_1_58: DocumentTest
export const mandatoryTest_6_1_59: DocumentTest
export const mandatoryTest_6_1_61: DocumentTest
export const mandatoryTest_6_1_60_1: DocumentTest
export const mandatoryTest_6_1_62: DocumentTest
export const mandatoryTest_6_1_63: DocumentTest
export const mandatoryTest_6_1_64_1: DocumentTest
export const mandatoryTest_6_1_64_2: DocumentTest
export const mandatoryTest_6_1_64_3: DocumentTest
export const mandatoryTest_6_1_64_4: DocumentTest
export const mandatoryTest_6_1_64_5: DocumentTest
export const mandatoryTest_6_1_64_6: DocumentTest
export const mandatoryTest_6_1_64_7: DocumentTest
export const mandatoryTest_6_1_64_8: DocumentTest
export const mandatoryTest_6_1_64_9: DocumentTest
export const mandatoryTest_6_1_64_10: DocumentTest
export const mandatoryTest_6_1_64_11: DocumentTest
export const mandatoryTest_6_1_64_12: DocumentTest
export const mandatoryTest_6_1_64_13: DocumentTest
export const mandatoryTest_6_1_65_1: DocumentTest
export const mandatoryTest_6_1_65_2: DocumentTest
export const mandatoryTest_6_1_66: DocumentTest
```

[(back to top)](#bsi-csaf-validator-lib)

#### Module `csaf_2_1/recommendedTests.js`

```typescript
export const recommendedTest_6_2_1: DocumentTest
export const recommendedTest_6_2_2: DocumentTest
export const recommendedTest_6_2_3: DocumentTest
export const recommendedTest_6_2_4: DocumentTest
export const recommendedTest_6_2_5: DocumentTest
export const recommendedTest_6_2_6: DocumentTest
export const recommendedTest_6_2_7: DocumentTest
export const recommendedTest_6_2_8: DocumentTest
export const recommendedTest_6_2_9: DocumentTest
export const recommendedTest_6_2_10: DocumentTest
export const recommendedTest_6_2_11: DocumentTest
export const recommendedTest_6_2_12: DocumentTest
export const recommendedTest_6_2_13: DocumentTest
export const recommendedTest_6_2_14: DocumentTest
export const recommendedTest_6_2_15: DocumentTest
export const recommendedTest_6_2_16: DocumentTest
export const recommendedTest_6_2_17: DocumentTest
export const recommendedTest_6_2_18: DocumentTest
export const recommendedTest_6_2_19: DocumentTest
export const recommendedTest_6_2_21: DocumentTest
export const recommendedTest_6_2_22: DocumentTest
export const recommendedTest_6_2_23: DocumentTest
export const recommendedTest_6_2_24: DocumentTest
export const recommendedTest_6_2_25: DocumentTest
export const recommendedTest_6_2_26: DocumentTest
export const recommendedTest_6_2_27: DocumentTest
export const recommendedTest_6_2_28: DocumentTest
export const recommendedTest_6_2_29: DocumentTest
export const recommendedTest_6_2_30: DocumentTest
export const recommendedTest_6_2_31: DocumentTest
export const recommendedTest_6_2_32: DocumentTest
export const recommendedTest_6_2_33: DocumentTest
export const recommendedTest_6_2_34: DocumentTest
export const recommendedTest_6_2_35: DocumentTest
export const recommendedTest_6_2_36: DocumentTest
export const recommendedTest_6_2_37: DocumentTest
export const recommendedTest_6_2_39_1: DocumentTest
export const recommendedTest_6_2_39_2: DocumentTest
export const recommendedTest_6_2_39_3: DocumentTest
export const recommendedTest_6_2_39_4: DocumentTest
export const recommendedTest_6_2_39_5: DocumentTest
export const recommendedTest_6_2_39_6: DocumentTest
export const recommendedTest_6_2_39_7: DocumentTest
export const recommendedTest_6_2_39_8: DocumentTest
export const recommendedTest_6_2_39_9: DocumentTest
export const recommendedTest_6_2_39_10: DocumentTest
export const recommendedTest_6_2_39_11: DocumentTest
export const recommendedTest_6_2_39_12: DocumentTest
export const recommendedTest_6_2_39_13: DocumentTest
export const recommendedTest_6_2_40: DocumentTest
export const recommendedTest_6_2_41: DocumentTest
export const recommendedTest_6_2_42: DocumentTest
export const recommendedTest_6_2_43: DocumentTest
export const recommendedTest_6_2_44: DocumentTest
export const recommendedTest_6_2_45: DocumentTest
export const recommendedTest_6_2_46: DocumentTest
export const recommendedTest_6_2_47: DocumentTest
export const recommendedTest_6_2_48: DocumentTest
export const recommendedTest_6_2_49: DocumentTest
export const recommendedTest_6_2_50_1: DocumentTest
export const recommendedTest_6_2_50_2: DocumentTest
export const recommendedTest_6_2_50_3: DocumentTest
export const recommendedTest_6_2_52: DocumentTest
export const recommendedTest_6_2_53: DocumentTest
export const recommendedTest_6_2_54_3: DocumentTest
export const recommendedTest_6_2_56_1: DocumentTest
export const recommendedTest_6_2_56_2: DocumentTest
export const recommendedTest_6_2_56_3: DocumentTest
export const recommendedTest_6_2_56_4: DocumentTest
export const recommendedTest_6_2_56_5: DocumentTest
export const recommendedTest_6_2_57: DocumentTest
```

[(back to top)](#bsi-csaf-validator-lib)

#### Module `csaf_2_1/informativeTests.js`

```typescript
export const informativeTest_6_3_1: DocumentTest
export const informativeTest_6_3_2: DocumentTest
export const informativeTest_6_3_3: DocumentTest
export const informativeTest_6_3_4: DocumentTest
export const informativeTest_6_3_5: DocumentTest
export const informativeTest_6_3_6: DocumentTest
export const informativeTest_6_3_7: DocumentTest
export const informativeTest_6_3_8: DocumentTest
export const informativeTest_6_3_9: DocumentTest
export const informativeTest_6_3_10: DocumentTest
export const informativeTest_6_3_11: DocumentTest
export const informativeTest_6_3_12: DocumentTest
export const informativeTest_6_3_14: DocumentTest
export const informativeTest_6_3_15: DocumentTest
export const informativeTest_6_3_16: DocumentTest
export const informativeTest_6_3_17: DocumentTest
export const informativeTest_6_3_18: DocumentTest
export const informativeTest_6_3_19_1: DocumentTest
export const informativeTest_6_3_19_2: DocumentTest
export const informativeTest_6_3_19_3: DocumentTest
export const informativeTest_6_3_19_4: DocumentTest
export const informativeTest_6_3_19_5: DocumentTest
export const informativeTest_6_3_20: DocumentTest
export const informativeTest_6_3_21_1: DocumentTest
export const informativeTest_6_3_21_3: DocumentTest
export const informativeTest_6_3_21_4: DocumentTest
export const informativeTest_6_3_21_5: DocumentTest
export const informativeTest_6_3_21_6: DocumentTest
export const informativeTest_6_3_21_7: DocumentTest
export const informativeTest_6_3_21_8: DocumentTest
export const informativeTest_6_3_21_9: DocumentTest
export const informativeTest_6_3_22: DocumentTest
export const informativeTest_6_3_23_1: DocumentTest
export const informativeTest_6_3_23_2: DocumentTest
export const informativeTest_6_3_24: DocumentTest
export const informativeTest_6_3_25: DocumentTest
export const informativeTest_6_3_26_1: DocumentTest
export const informativeTest_6_3_26_2: DocumentTest
export const informativeTest_6_3_26_3: DocumentTest
export const informativeTest_6_3_26_4: DocumentTest
```

[(back to top)](#bsi-csaf-validator-lib)

#### Module `csaf_2_1/basic.js`

This module exports the strict schema test and all mandatory tests except `6.1.8`.

[(back to top)](#bsi-csaf-validator-lib)

#### Module `csaf_2_1/extended.js`

This module exports all tests included in `basic.js` and all optional tests.

[(back to top)](#bsi-csaf-validator-lib)

#### Module `csaf_2_1/full.js`

This module exports all tests included in `extended.js` and all informative tests.

[(back to top)](#bsi-csaf-validator-lib)

#### Module `csaf_2_1/nonExternalRequestFree.js`

This module exports the implemented tests in the `non-external-request-free` preset defined in [CSAF 2.1 §6.4.3](https://github.com/oasis-tcs/csaf/blob/55bcf04835f4a08cd5ee0ae534106c5f1692d993/csaf_2.1/prose/share/csaf-v2.1-draft.md#643-additional-presets). It contains the tests implemented by this library only; see [Known Issues](#known-issues).

[(back to top)](#bsi-csaf-validator-lib)

#### Module `csaf_2_1/externalRequestFree.js`

This module exports the implemented tests in `full.js` except for the tests in the `non-external-request-free` preset defined in [CSAF 2.1 §6.4.3](https://github.com/oasis-tcs/csaf/blob/55bcf04835f4a08cd5ee0ae534106c5f1692d993/csaf_2.1/prose/share/csaf-v2.1-draft.md#643-additional-presets). It contains the tests implemented by this library only; see [Known Issues](#known-issues).

[(back to top)](#bsi-csaf-validator-lib)

#### Module `csaf_2_1/validateStrict.js`

Same signature and behavior as [`validateStrict.js`](#module-validatestrictjs),
but the allowlist consists of the exports of `csaf_2_1/schemaTests.js`,
`csaf_2_1/mandatoryTests.js`, `csaf_2_1/recommendedTests.js` and
`csaf_2_1/informativeTests.js`. Any test function that is not an export of
these modules is rejected. Tests shared between CSAF 2.0 and 2.1 are accepted
by both validators. See [Strict Mode](#strict-mode) for more details.

[(back to top)](#bsi-csaf-validator-lib)

### Module `validate.js`

This function validates the given document against the given tests.

### Module `validateStrict.js`

This function validates the given document against the given tests. It throws
an error if an unknown test function was passed. See [Strict Mode](#strict-mode)
for more details.

[(back to top)](#bsi-csaf-validator-lib)

### Module `strip.js`

This function strips empty nodes and nodes with errors. The `strict` option (default `true`) throws an error if an unknown test function was passed. See [Strict Mode](#strict-mode) for more details.

```typescript
type StripFn = (
  tests: DocumentTest[],
  document: any,
  options?: { strict?: boolean }
) => Promise<{
  document: any
  strippedPaths: {
    instancePath: string
    message: string
    error: boolean
  }[]
}>

export default StripFn
```

[(back to top)](#bsi-csaf-validator-lib)

### Module `cwe.js`

```typescript
export const weaknesses: Array<{ id: string; name: string }>
```

[(back to top)](#bsi-csaf-validator-lib)

## Testing

Tests are implemented using [vitest](https://vitest.dev/). The minimal supported Node.js version is **22**. They can be run using the following command:

```sh
npm test
```

[(back to top)](#bsi-csaf-validator-lib)

## Contributing

You can find our guidelines here [CONTRIBUTING.md](https://github.com/secvisogram/secvisogram/blob/main/CONTRIBUTING.md)

[(back to top)](#bsi-csaf-validator-lib)

## Dependencies

For the complete list of dependencies please take a look at [package.json](https://github.com/secvisogram/csaf-validator-lib/blob/main/package.json)

- [Ajv JSON schema validator](https://github.com/ajv-validator/ajv)
- [JSON Schema formats for Ajv](https://github.com/ajv-validator/ajv-formats)
- [bcp47](https://github.com/gagle/node-bcp47)
- [cvss2js](https://github.com/sparticvs/cvss2js)
- [json-pointer](https://github.com/manuelstofer/json-pointer)
- [lodash](https://lodash.com/)
- [packageurl-js](https://github.com/package-url/packageurl-js)
- [semver](https://github.com/npm/node-semver)
- [undici](https://undici.nodejs.org)

[(back to top)](#bsi-csaf-validator-lib)
