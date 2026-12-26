// A house never hides you. Whatever stands between the camera and the walker is drawn with an arch cut in it over her feet,
// dithered at the edge like the pixels around it. What's lower on the screen than her feet hides nothing, so a bench in front
// of her stays whole. One uniform for the whole place, so nothing has to be drawn on its own to fade.
import { MeshDepthMaterial, RGBADepthPacking, Vector4, type Material, type WebGLProgramParametersWithUniforms, type WebGLRenderer } from 'three'

/** Where her feet are on the screen, in the canvas's own pixels from its bottom left; how far away; and how big the arch is. None at 0. */
export const SEE_AT = { value: new Vector4(0, 0, 0, 0) }

const HOLE = `
  if (seeAt.w > 0.0 && 1.0 / gl_FragCoord.w < seeAt.z) {
    vec2 seeOff = (gl_FragCoord.xy - seeAt.xy) / seeAt.w;
    float seeEdge = max(smoothstep(0.66, 1.0, length(seeOff)), 1.0 - smoothstep(0.0, 0.14, seeOff.y));
    vec2 seeA = mod(floor(gl_FragCoord.xy), 4.0), seeB = floor(seeA * 0.5);
    float seeDot = fract(seeA.x * 0.5 + seeA.y * seeA.y * 0.75) + 0.25 * fract(seeB.x * 0.5 + seeB.y * seeB.y * 0.75) + 0.03;
    if (seeDot > seeEdge) discard;
  }
`

/** Makes a material see-through where she's behind it. Safe to call twice, and after another patch. */
export function seeThrough(material: Material): void {
  const was = material.onBeforeCompile, key = material.customProgramCacheKey()
  if (key.includes('see-through')) return
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms, renderer: WebGLRenderer) => {
    was.call(material, shader, renderer)
    shader.uniforms.seeAt = SEE_AT
    shader.fragmentShader = `uniform vec4 seeAt;\n${shader.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n${HOLE}`)}`
  }
  material.customProgramCacheKey = () => `${key}|see-through`
  material.needsUpdate = true
}

/** The same hole for the depth-of-field pass, so what shows through it is in focus. */
export function seeThroughDepth(): MeshDepthMaterial {
  const m = new MeshDepthMaterial({ depthPacking: RGBADepthPacking })
  seeThrough(m)
  m.allowOverride = false
  return m
}
