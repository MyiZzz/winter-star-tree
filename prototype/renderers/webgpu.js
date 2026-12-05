const shader = /* wgsl */ `
@group(0) @binding(0) var<uniform> viewport: vec4f;
@group(0) @binding(1) var atlas: texture_2d<f32>;
@group(0) @binding(2) var atlasSampler: sampler;

const corners = array<vec2f, 6>(
  vec2f(-.5, -.5), vec2f(.5, -.5), vec2f(-.5, .5),
  vec2f(-.5, .5), vec2f(.5, -.5), vec2f(.5, .5)
);

struct ParticleVertex {
  @builtin(position) position: vec4f,
  @location(0) local: vec2f,
  @location(1) tint: vec4f,
}

struct GiftVertex {
  @builtin(position) position: vec4f,
  @location(0) uv: vec2f,
  @location(1) @interpolate(flat) tile: vec2f,
  @location(2) @interpolate(flat) appearance: vec2f,
}

fn project(geometry: vec4f, corner: vec2f) -> vec4f {
  let depth = clamp(.5 - geometry.z * .24, 0.0, 1.0);
  return vec4f(geometry.xy + corner * geometry.w * viewport.xy, depth, 1.0);
}

@vertex
fn particleVertex(
  @builtin(vertex_index) vertex: u32,
  @location(0) geometry: vec4f,
  @location(1) tint: vec4f,
) -> ParticleVertex {
  let corner = corners[vertex];
  let pixelSized = vec4f(geometry.xyz, max(geometry.w, 1.0 / viewport.z));
  return ParticleVertex(project(pixelSized, corner), corner * 2.0, tint);
}

@fragment
fn particleFragment(input: ParticleVertex) -> @location(0) vec4f {
  let radius = length(input.local);
  let glow = max(0.0, 1.0 - radius);
  let core = 1.0 - smoothstep(.04, .52, radius);
  let alpha = clamp(input.tint.a * (glow * glow * .76 + core * .52), 0.0, 1.0);
  return vec4f(clamp(input.tint.rgb, vec3f(0.0), vec3f(1.0)) * alpha, alpha);
}

@vertex
fn giftVertex(
  @builtin(vertex_index) vertex: u32,
  @location(0) geometry: vec4f,
  @location(1) style: vec4f,
) -> GiftVertex {
  let corner = corners[vertex];
  let c = cos(style.y);
  let s = sin(style.y);
  let rotated = vec2f(c * corner.x - s * corner.y, s * corner.x + c * corner.y);
  let id = clamp(floor(style.x + .5), 0.0, 23.0);
  let tile = vec2f(id - floor(id / 6.0) * 6.0, floor(id / 6.0));
  return GiftVertex(project(geometry, rotated), vec2f(corner.x + .5, .5 - corner.y), tile, style.zw);
}

@fragment
fn giftFragment(input: GiftVertex) -> @location(0) vec4f {
  let tilePixels = vec2f(textureDimensions(atlas)) / vec2f(6.0, 4.0);
  let pixel = input.tile * tilePixels + vec2f(1.5) + input.uv * (tilePixels - vec2f(3.0));
  let art = textureSample(atlas, atlasSampler, pixel / vec2f(textureDimensions(atlas)));
  let alpha = art.a * clamp(input.appearance.x, 0.0, 1.0);
  if (alpha < .13) { discard; }
  let tint = clamp(art.rgb * input.appearance.y, vec3f(0.0), vec3f(1.0));
  return vec4f(tint * alpha, alpha);
}
`;

const depthFormat = 'depth24plus';
const floatsPerInstance = 8;
const instanceLayout = {
  arrayStride: floatsPerInstance * Float32Array.BYTES_PER_ELEMENT,
  stepMode: 'instance',
  attributes: [
    { shaderLocation: 0, offset: 0, format: 'float32x4' },
    { shaderLocation: 1, offset: 16, format: 'float32x4' },
  ],
};
const premultipliedBlend = { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' };

export async function createRenderer(canvas, atlas) {
  const gpu = globalThis.navigator?.gpu;
  if (!gpu) throw new Error('当前浏览器环境不提供 WebGPU。');
  const adapter = await gpu.requestAdapter();
  if (!adapter) throw new Error('当前设备没有可用的 WebGPU 适配器。');
  const context = canvas.getContext('webgpu');
  if (!context) throw new Error('无法为画布创建 WebGPU 上下文。');
  const device = await adapter.requestDevice();
  try {
    return await createSurface(device, context, canvas, atlas, gpu.getPreferredCanvasFormat());
  } catch (error) {
    context.unconfigure();
    device.destroy();
    throw error;
  }
}

async function createSurface(device, context, canvas, atlas, format) {
  device.pushErrorScope('validation');
  const module = device.createShaderModule({ code: shader });
  const viewportBuffer = device.createBuffer({ size: 16, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  const atlasSize = [atlas.width, atlas.height];
  const texture = device.createTexture({
    size: atlasSize,
    format: 'rgba8unorm',
    usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT,
  });
  device.queue.copyExternalImageToTexture({ source: atlas }, { texture }, atlasSize);
  const sampler = device.createSampler({ minFilter: 'linear', magFilter: 'linear' });
  const targets = [{ format, blend: { color: premultipliedBlend, alpha: premultipliedBlend } }];

  const makePipeline = (kind, depthWriteEnabled) => device.createRenderPipelineAsync({
    label: `冬夜星树 · ${kind}`,
    layout: 'auto',
    vertex: { module, entryPoint: `${kind}Vertex`, buffers: [instanceLayout] },
    fragment: { module, entryPoint: `${kind}Fragment`, targets },
    depthStencil: { format: depthFormat, depthWriteEnabled, depthCompare: 'less-equal' },
  });
  const [gifts, particles] = await Promise.all([makePipeline('gift', true), makePipeline('particle', false)]);
  const viewport = { binding: 0, resource: { buffer: viewportBuffer } };
  const giftGroup = device.createBindGroup({
    layout: gifts.getBindGroupLayout(0),
    entries: [viewport, { binding: 1, resource: texture.createView() }, { binding: 2, resource: sampler }],
  });
  const particleGroup = device.createBindGroup({ layout: particles.getBindGroupLayout(0), entries: [viewport] });
  context.configure({ device, format, alphaMode: 'premultiplied' });
  const initializationError = await device.popErrorScope();
  if (initializationError) throw new Error(`WebGPU 初始化失败：${initializationError.message}`);

  const giftInstances = { capacity: 0, buffer: undefined };
  const particleInstances = { capacity: 0, buffer: undefined };
  const viewportData = new Float32Array(4);
  let depth;
  let depthView;
  let disposed = false;
  let lost;
  device.lost.then((info) => { if (!disposed) lost = info.message || info.reason; });

  function resize(width, height, dpr = 1) {
    if (disposed) return;
    width = Math.max(1, width);
    height = Math.max(1, height);
    const limit = device.limits.maxTextureDimension2D;
    const targetWidth = Math.max(1, Math.min(limit, Math.round(width * dpr)));
    const targetHeight = Math.max(1, Math.min(limit, Math.round(height * dpr)));
    if (!depth || targetWidth !== canvas.width || targetHeight !== canvas.height) {
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      depth?.destroy();
      depth = device.createTexture({
        size: [targetWidth, targetHeight],
        format: depthFormat,
        usage: GPUTextureUsage.RENDER_ATTACHMENT,
      });
      depthView = depth.createView();
    }
    viewportData[0] = 2 / width;
    viewportData[1] = 2 / height;
    viewportData[2] = Math.min(targetWidth / width, targetHeight / height);
    device.queue.writeBuffer(viewportBuffer, 0, viewportData);
  }

  function upload(slot, data) {
    const bytes = data.byteLength;
    if (!bytes) return;
    if (bytes > slot.capacity) {
      slot.buffer?.destroy();
      slot.capacity = Math.max(256, 2 ** Math.ceil(Math.log2(bytes)));
      slot.buffer = device.createBuffer({ size: slot.capacity, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST });
    }
    device.queue.writeBuffer(slot.buffer, 0, data);
  }

  function render(frame) {
    if (disposed) return;
    if (lost) throw new Error(`WebGPU 设备已断开：${lost}`);
    upload(giftInstances, frame.gifts);
    upload(particleInstances, frame.particles);
    const encoder = device.createCommandEncoder();
    const pass = encoder.beginRenderPass({
      colorAttachments: [{
        view: context.getCurrentTexture().createView(),
        loadOp: 'clear',
        clearValue: { r: 0, g: 0, b: 0, a: 0 },
        storeOp: 'store',
      }],
      depthStencilAttachment: { view: depthView, depthLoadOp: 'clear', depthClearValue: 1, depthStoreOp: 'discard' },
    });
    if (frame.gifts.length) {
      pass.setPipeline(gifts);
      pass.setBindGroup(0, giftGroup);
      pass.setVertexBuffer(0, giftInstances.buffer);
      pass.draw(6, frame.gifts.length / floatsPerInstance);
    }
    if (frame.particles.length) {
      pass.setPipeline(particles);
      pass.setBindGroup(0, particleGroup);
      pass.setVertexBuffer(0, particleInstances.buffer);
      pass.draw(6, frame.particles.length / floatsPerInstance);
    }
    pass.end();
    device.queue.submit([encoder.finish()]);
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    context.unconfigure();
    depth?.destroy();
    texture.destroy();
    viewportBuffer.destroy();
    giftInstances.buffer?.destroy();
    particleInstances.buffer?.destroy();
    device.destroy();
  }

  resize(canvas.clientWidth || canvas.width, canvas.clientHeight || canvas.height);
  return { resize, render, dispose };
}
