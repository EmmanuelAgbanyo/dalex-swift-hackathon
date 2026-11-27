struct Uniforms {
  time: f32,
};

@group(0) @binding(0) var<uniform> u: Uniforms;

@fragment
fn fs_main(@builtin(position) pos: vec4f) -> @location(0) vec4f {
  let uv = pos.xy * 0.0018;
  let t = u.time * 0.22;

  let waveA = sin(uv.x * 3.2 + t) * cos(uv.y * 2.6 - t * 0.8);
  let waveB = sin((uv.x + uv.y) * 2.1 - t * 0.6);
  let blend = clamp(0.5 + 0.35 * waveA + 0.15 * waveB, 0.0, 1.0);

  // OPENPATH Deep Forest (#183D32) to Muted Amber (#C4934D) subtle ambient glow
  let forest = vec3f(0.094, 0.239, 0.196);
  let amber = vec3f(0.769, 0.576, 0.302);
  let col = mix(forest, amber, blend * 0.32);

  return vec4f(col, 0.28);
}
