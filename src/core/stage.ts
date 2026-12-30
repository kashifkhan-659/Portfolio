import { PCFShadowMap, PerspectiveCamera, Scene, WebGLRenderer } from 'three'

/** The canvas, its 3D scene and the clock that draws it. */
export const createStage = () => {
  const canvas = document.createElement('canvas'), context = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' })
  if (!context) throw new Error('This browser has no WebGL 2.')
  const gl = new WebGLRenderer({ canvas, context }), scene = new Scene(), lens = new PerspectiveCamera(50, 1, 2, 420)
  gl.shadowMap.enabled = true
  gl.shadowMap.type = PCFShadowMap
  gl.setPixelRatio(Math.min(devicePixelRatio || 1, 2))
  let request = 0, last = 0
  const self = {
    gl, scene, lens, canvas,
    /** Runs before every frame, with the milliseconds since the last one. */
    onFrame: (_ms: number) => {},
    /** Canvas pixels per CSS pixel. */
    get sharpness() { return gl.getPixelRatio() },
    set sharpness(value: number) { gl.setPixelRatio(value) },
    resize(w: number, h: number) { gl.setSize(w, h) },
    render() { gl.render(scene, lens) },
    /** Prepares the graphics chip's programs in the background. Without this, the first frame holds up the page.
     *  A very busy chip may not answer for long, so it waits three seconds at most. */
    compile: () => Promise.race([gl.compileAsync(scene, lens), new Promise((done) => setTimeout(done, 3000))]),
    start() {
      if (request) return
      const frame = (now: number) => {
        request = requestAnimationFrame(frame)
        self.onFrame(Math.min(100, now - last))
        last = now
        self.render()
      }
      last = performance.now()
      request = requestAnimationFrame(frame)
    },
    stop() { cancelAnimationFrame(request); request = 0 },
  }
  return self
}
export type Stage = ReturnType<typeof createStage>
