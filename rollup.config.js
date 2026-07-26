import typescript from '@rollup/plugin-typescript'
import { nodeResolve } from '@rollup/plugin-node-resolve'
import terser from '@rollup/plugin-terser'
import { rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const xmlRuntimeModules = {
  'fast-xml-parser': {
    id: '\0lmlrc-fast-xml-parser',
    entry: fileURLToPath(new URL(
      './xmlparser/XMLParser.js',
      import.meta.resolve('fast-xml-parser')
    )),
    exportName: 'XMLParser'
  },
  'fast-xml-validator': {
    id: '\0lmlrc-fast-xml-validator',
    entry: fileURLToPath(new URL(
      './SyntaxValidator.js',
      import.meta.resolve('fast-xml-validator')
    )),
    exportName: 'SyntaxValidator'
  }
}

const xmlRuntimeEntries = {
  name: 'xml-runtime-entries',
  resolveId(source) {
    return xmlRuntimeModules[source]?.id
  },
  load(id) {
    const module = Object.values(xmlRuntimeModules).find((module) => module.id === id)
    if (!module) return null
    return `export { default as ${module.exportName} } from ${JSON.stringify(module.entry)}`
  }
}

const bundleSizeLimit = {
  name: 'bundle-size-limit',
  generateBundle(_options, bundle) {
    const maxBytes = 110_000
    for (const output of Object.values(bundle)) {
      if (output.type !== 'chunk') continue
      const bytes = Buffer.byteLength(output.code)
      if (bytes > maxBytes) {
        this.error(`${output.fileName} is ${bytes} bytes; browser chunks must not exceed ${maxBytes} bytes.`)
      }
    }
  }
}

const clean = {
  name: 'clean',
  buildStart() {
    rmSync('dist', { recursive: true, force: true })
  }
}

export default {
  input: 'src/index.ts',
  onwarn(warning, warn) {
    const isKnownXmlDependencyCycle = warning.code === 'CIRCULAR_DEPENDENCY'
      && warning.ids?.every((id) => id
        .replaceAll('\\', '/')
        .includes('/@nodable/base-output-builder/'))

    if (isKnownXmlDependencyCycle) return
    warn(warning)
  },
  output: {
    dir: 'dist',
    format: 'es'
  },
  plugins: [
    clean,
    xmlRuntimeEntries,
    nodeResolve(),
    typescript({ tsconfig: './tsconfig.build.json' }),
    terser(),
    bundleSizeLimit
  ]
}
