/**
 * 驾驶舱美术资产结构自检（纯 Node，无外部依赖）。
 *
 * 运行：node scripts/verify-glb-assets.mjs
 *
 * 校验美术交付的 GLB 是否符合 ThreeScene.vue 的实例化装配约定：
 * 恰好 6 个按材质命名的节点、单 primitive、必需属性、Uint16 索引、包围盒上限、无动画/外部资源；
 * 同时检查 4 套 PBR 贴图与环境贴图是否齐备。
 */

import { readFileSync, existsSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const MODELS = resolve(ROOT, 'public/models')
const TEXTURES = resolve(ROOT, 'public/textures/machines')
const SLOTS = ['DARK', 'BODY', 'TOP', 'METAL', 'SCREEN', 'LIGHT']
const PBR_SLOTS = ['DARK', 'BODY', 'TOP', 'METAL']
const FILES = ['machine-a.glb', 'machine-b.glb', 'machine-c.glb']

// 槽距 3.257 / 行距 3.7 / 厂房顶梁局部 y=3.2；Y 下限允许底座轻微陷入台面
const BOUNDS = { min: [-1.65, -0.06, -1.3], max: [1.65, 3.0, 1.3] }
const MAX_TRIS = 6000
const MAX_BYTES = 600 * 1024

const errors = []
const warn = (file, msg) => errors.push(`${file}: ${msg}`)

function readGltf(buf) {
  if (buf.readUInt32LE(0) !== 0x46546c67) throw new Error('不是合法 GLB（magic 错误）')
  if (buf.readUInt32LE(4) !== 2) throw new Error('glTF 版本不是 2.0')
  if (buf.readUInt32LE(8) !== buf.length) throw new Error('GLB 声明长度与实际不符')
  const jsonLen = buf.readUInt32LE(12)
  if (buf.readUInt32LE(16) !== 0x4e4f534a) throw new Error('缺少 JSON chunk')
  return JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'))
}

console.log('=== GLB 结构自检 ===')
FILES.forEach((file) => {
  const path = resolve(MODELS, file)
  if (!existsSync(path)) { warn(file, '文件缺失'); return }
  const buf = readFileSync(path)
  let g
  try { g = readGltf(buf) } catch (e) { warn(file, e.message); return }

  const names = (g.nodes || []).map((n) => n.name)
  const missing = SLOTS.filter((s) => !names.includes(s))
  const extra = names.filter((n) => !SLOTS.includes(n))
  if (missing.length) warn(file, `缺少节点 ${missing.join(',')}`)
  if (extra.length) warn(file, `多余节点 ${extra.join(',')}`)
  if (names.length !== SLOTS.length) warn(file, `节点数 ${names.length}，应为 ${SLOTS.length}`)
  if (g.animations?.length) warn(file, '含动画（实例化装配不支持）')
  if (g.skins?.length) warn(file, '含骨骼')
  if (g.cameras?.length) warn(file, '含相机')
  if ((g.buffers || []).some((b) => b.uri)) warn(file, '含外部 buffer URI')
  if ((g.images || []).length) warn(file, '嵌入了贴图（应由运行时按槽加载）')

  let tris = 0
  const bounds = [[Infinity, Infinity, Infinity], [-Infinity, -Infinity, -Infinity]]
  ;(g.nodes || []).forEach((n) => {
    const mesh = g.meshes?.[n.mesh]
    if (!mesh) return
    if (mesh.name !== n.name) warn(file, `mesh 名 ${mesh.name} 与节点名 ${n.name} 不一致`)
    if (mesh.primitives.length !== 1) warn(file, `${n.name} 有 ${mesh.primitives.length} 个 primitive，应为 1`)
    const p = mesh.primitives[0]
    ;['POSITION', 'NORMAL', 'TEXCOORD_0'].forEach((a) => {
      if (p.attributes?.[a] === undefined) warn(file, `${n.name} 缺少属性 ${a}`)
    })
    if (p.indices === undefined) warn(file, `${n.name} 缺少索引`)
    else {
      const acc = g.accessors[p.indices]
      if (acc.componentType !== 5123) warn(file, `${n.name} 索引不是 Uint16 (5123)`)
      tris += acc.count / 3
    }
    const mat = g.materials?.[p.material]
    if (mat && mat.name !== n.name) warn(file, `${n.name} 材质名 ${mat.name} 不一致`)
    const pos = g.accessors[p.attributes.POSITION]
    if (pos?.min && pos?.max) {
      for (let k = 0; k < 3; k++) {
        bounds[0][k] = Math.min(bounds[0][k], pos.min[k])
        bounds[1][k] = Math.max(bounds[1][k], pos.max[k])
      }
    }
  })

  for (let k = 0; k < 3; k++) {
    if (bounds[0][k] < BOUNDS.min[k] - 0.01 || bounds[1][k] > BOUNDS.max[k] + 0.01) {
      warn(file, `包围盒 ${'XYZ'[k]} = [${bounds[0][k].toFixed(2)}, ${bounds[1][k].toFixed(2)}] 超出 [${BOUNDS.min[k]}, ${BOUNDS.max[k]}]`)
    }
  }
  if (tris > MAX_TRIS) warn(file, `三角形 ${tris} 超过预算 ${MAX_TRIS}`)
  if (buf.length > MAX_BYTES) warn(file, `体积 ${(buf.length / 1024).toFixed(0)}KB 超过 ${MAX_BYTES / 1024}KB`)

  console.log(`  ${file.padEnd(14)} ${(buf.length / 1024).toFixed(0).padStart(4)}KB  ${String(Math.round(tris)).padStart(5)} 三角形  节点 ${names.length}  bbox ` +
    `[${bounds[0].map((v) => v.toFixed(2)).join(',')}] ~ [${bounds[1].map((v) => v.toFixed(2)).join(',')}]`)
})

console.log('=== 贴图 / 环境贴图 ===')
PBR_SLOTS.forEach((s) => ['normal', 'orm'].forEach((k) => {
  const p = resolve(TEXTURES, `${s}_${k}.png`)
  if (!existsSync(p)) warn('textures', `缺少 ${s}_${k}.png`)
  else console.log(`  ${s}_${k}.png`.padEnd(24) + `${(statSync(p).size / 1024).toFixed(0)} KB`)
}))
const hdr = resolve(ROOT, 'public/env/studio_env.hdr')
if (!existsSync(hdr)) warn('env', '缺少 studio_env.hdr')
else console.log('  studio_env.hdr'.padEnd(24) + `${(statSync(hdr).size / 1024).toFixed(0)} KB`)

if (errors.length) {
  console.error('\n❌ 自检未通过：')
  errors.forEach((e) => console.error('  - ' + e))
  process.exit(1)
}
console.log('\n✅ 全部符合运行时装配约定')
