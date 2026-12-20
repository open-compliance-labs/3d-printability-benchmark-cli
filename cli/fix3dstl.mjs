#!/usr/bin/env node
/**
 * Fix3DSTL Zero-Dependency Print-Farm CLI
 * Usage:
 *   node cli/fix3dstl.mjs inspect <model.stl>
 *   node cli/fix3dstl.mjs route <model.stl> [--endpoint http://127.0.0.1:4173] [--color]
 *   node cli/fix3dstl.mjs repair <model.stl> [--out repaired.3mf] [--endpoint http://127.0.0.1:4173]
 *   node cli/fix3dstl.mjs mcp-tools [--endpoint http://127.0.0.1:4173]
 */
import fs from 'node:fs'
import path from 'node:path'

const args = process.argv.slice(2)
const cmd = args[0]

function getFlag(name, fallback = null) {
  const idx = args.indexOf(name)
  if (idx !== -1 && args[idx + 1]) return args[idx + 1]
  return fallback
}

function inspectStlBuffer(buf, fileName) {
  const sizeBytes = buf.length
  const sizeMb = Number((sizeBytes / (1024 * 1024)).toFixed(3))
  let triangles = 0
  let format = 'binary-stl'

  if (sizeBytes >= 84) {
    const claimed = buf.readUInt32LE(80)
    if (84 + claimed * 50 === sizeBytes) {
      triangles = claimed
    } else {
      const head = buf.subarray(0, Math.min(256, sizeBytes)).toString('utf8')
      if (head.trimStart().startsWith('solid')) {
        format = 'ascii-stl'
        const matches = buf.toString('utf8').match(/\bfacet\s+normal\b/g)
        triangles = matches ? matches.length : 0
      } else {
        triangles = Math.max(0, Math.floor((sizeBytes - 84) / 50))
      }
    }
  }

  return {
    fileName,
    format,
    sizeMb,
    triangles,
    tinkercadReady: sizeMb <= 25 && triangles <= 300000,
    estimatedBinaryMb: Number(((84 + triangles * 50) / (1024 * 1024)).toFixed(3)),
  }
}

const endpoint = (getFlag('--endpoint', process.env.FIX3DSTL_ENDPOINT || 'http://127.0.0.1:4173')).replace(/\/$/, '')

async function main() {
  if (!cmd || cmd === '--help' || cmd === '-h') {
    console.log([
      'Fix3DSTL CLI — Deterministic 3D Print Preflight & Cloud CPU Repair',
      '',
      'Commands:',
      '  inspect <file.stl>                       Local zero-upload triangle & Tinkercad check',
      '  route <file.stl> [--color]               Query /api/jobs/preflight-route for CPU tier & credits',
      '  repair <file.stl> [--out out.3mf]        Submit to /api/jobs/repair (PyMeshLab + Manifold3D)',
      '  mcp-tools                                List exposed Streamable HTTP /mcp tools',
    ].join('\n'))
    return
  }

  if (cmd === 'inspect') {
    const filePath = args[1]
    if (!filePath || !fs.existsSync(filePath)) {
      console.error('Error: pass a valid .stl file path')
      process.exit(1)
    }
    const info = inspectStlBuffer(fs.readFileSync(filePath), path.basename(filePath))
    console.log(JSON.stringify(info, null, 2))
    return
  }

  if (cmd === 'route') {
    const filePath = args[1]
    if (!filePath || !fs.existsSync(filePath)) {
      console.error('Error: pass a valid .stl file path')
      process.exit(1)
    }
    const info = inspectStlBuffer(fs.readFileSync(filePath), path.basename(filePath))
    const resp = await fetch(`${endpoint}/api/jobs/preflight-route`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fileSizeMb: info.sizeMb,
        triangles: info.triangles,
        hasColor: args.includes('--color'),
        nonManifoldEdges: Number(getFlag('--non-manifold', '0')),
      }),
    })
    const data = await resp.json()
    console.log(JSON.stringify({ localInspection: info, routingDecision: data }, null, 2))
    return
  }

  if (cmd === 'repair') {
    const filePath = args[1]
    if (!filePath || !fs.existsSync(filePath)) {
      console.error('Error: pass a valid .stl / .obj / .glb / .3mf file path')
      process.exit(1)
    }
    const outPath = getFlag('--out', `fixed-${path.basename(filePath).replace(/\.[^.]+$/, '')}.3mf`)
    const form = new FormData()
    form.append('file', new Blob([fs.readFileSync(filePath)]), path.basename(filePath))
    form.append('target_format', outPath.endsWith('.stl') ? 'stl' : '3mf')
    form.append('preserve_colors', 'true')
    const resp = await fetch(`${endpoint}/api/jobs/repair`, { method: 'POST', body: form })
    const ct = resp.headers.get('content-type') || ''
    if (resp.ok && !ct.includes('application/json')) {
      const ab = await resp.arrayBuffer()
      fs.writeFileSync(outPath, Buffer.from(ab))
      console.log(JSON.stringify({ ok: true, savedTo: outPath, bytes: ab.byteLength, engineMode: resp.headers.get('x-engine-mode') }, null, 2))
    } else {
      console.log(JSON.stringify(await resp.json(), null, 2))
    }
    return
  }

  if (cmd === 'mcp-tools') {
    const resp = await fetch(`${endpoint}/mcp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'MCP-Protocol-Version': '2025-11-25' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
    })
    console.log(JSON.stringify(await resp.json(), null, 2))
    return
  }

  console.error(`Unknown command: ${cmd}`)
  process.exit(1)
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
