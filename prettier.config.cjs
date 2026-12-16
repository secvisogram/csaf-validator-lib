/** @type {import('prettier').Config} */
module.exports = {
  bracketSpacing: true,
  singleQuote: true,
  trailingComma: 'es5',
  semi: false,
  endOfLine: process.platform === 'win32' ? 'auto' : 'lf',
}
