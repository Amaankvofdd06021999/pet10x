/*
 * Runs the Spline hero scene without Spline.
 *
 * "Landing Page update/pet10xspline.spline" holds one HTML object whose script
 * builds the whole park in code and only asks Spline for five things: create a
 * mesh, give it a material, move it, build a material, and say when it is
 * ready. This file provides those five on top of three.js, so the scene runs
 * from our own site with no Spline export, account or network request.
 * scene.js is that script, unchanged. See build.sh.
 */
import * as three from "three/webgpu"
import * as tsl from "three/tsl"

const DEG = Math.PI / 180
const api = { ...three, tsl }
const tell = (type) => parent.postMessage({ source: "pet10x-hero", type }, location.origin)

const stage = new three.Scene()
const camera = new three.PerspectiveCamera(35, innerWidth / Math.max(1, innerHeight), 10, 40000)
const renderer = new three.WebGPURenderer({ antialias: true, forceWebGL: true })
// The scene's materials already output sRGB, so the renderer must not convert again.
renderer.outputColorSpace = three.LinearSRGBColorSpace
renderer.toneMapping = three.NoToneMapping
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))
renderer.setSize(innerWidth, innerHeight)
renderer.setClearColor(0xffffff, 1)
renderer.domElement.addEventListener("webglcontextlost", () => tell("lost"))
document.body.prepend(renderer.domElement)

const objects = { Camera: camera }
function place(object, { position: p, rotation: r, scale: s, visible }) {
  if (p) object.position.set(p.x, p.y, p.z)
  if (r) object.rotation.set(r.x * DEG, r.y * DEG, r.z * DEG)
  if (s) object.scale.set(s.x, s.y, s.z)
  if (visible !== undefined) object.visible = visible
}

globalThis.spline = {
  ready: renderer.init(),
  async createObject(_kind, o) {
    const geometry = new three.BufferGeometry()
    geometry.setAttribute("position", new three.BufferAttribute(Float32Array.from(o.vertices), 3))
    geometry.setAttribute("normal", new three.BufferAttribute(Float32Array.from(o.normals), 3))
    geometry.setAttribute("uv", new three.BufferAttribute(Float32Array.from(o.uvs), 2))
    geometry.setIndex(new three.BufferAttribute(Uint32Array.from(o.indices), 1))
    const mesh = new three.Mesh(geometry, new three.MeshBasicNodeMaterial({ visible: false }))
    mesh.frustumCulled = false // The vertex shaders move meshes out of their resting bounds.
    place(mesh, o)
    objects[o.name] = mesh
    stage.add(mesh)
  },
  async setMaterial(name, material) {
    objects[name].material = material
  },
  async createCustomMaterial(make) {
    return make(api)
  },
  async updateObject(name, change) {
    if (objects[name]) place(objects[name], change)
  },
}

/* Pause everything while the hero is scrolled out of view: the scene's own
   loop waits in `queue`, and nothing is drawn. */
let visible = true
let queue = []
const nextFrame = window.requestAnimationFrame.bind(window)
window.requestAnimationFrame = (run) => (visible ? nextFrame(run) : queue.push(run))
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting
  if (visible) queue.splice(0).forEach((run) => nextFrame(run))
}).observe(document.documentElement)

addEventListener("resize", () => {
  camera.aspect = innerWidth / Math.max(1, innerHeight)
  camera.updateProjectionMatrix()
  renderer.setSize(innerWidth, innerHeight)
})
spline.ready.then(() =>
  renderer.setAnimationLoop(() => {
    if (visible) renderer.render(stage, camera)
  }),
)

/* The scene fades its "veil" out once everything is built. Our page fades the
   frame in over the still picture instead, so the veil is only the signal. */
new MutationObserver((_changes, observer) => {
  observer.disconnect()
  tell(window.__err ? "lost" : "ready")
}).observe(document.getElementById("veil"), { attributes: true })
