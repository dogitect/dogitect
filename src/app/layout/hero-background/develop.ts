// Copyright 2027 Leon Xia. MIT License.
// Premultiplied RGBA throughout. The native image is level zero. Generate
// progressively smaller levels on the GPU once, never scale up an exposure.
const reduction = /* wgsl */ `
@group(0) @binding(0) var previous: texture_2d<f32>;
@group(0) @binding(1) var outputImage: texture_storage_2d<rgba8unorm,write>;
@group(0) @binding(2) var linearFilter:sampler;
@compute @workgroup_size(8,8) fn reduce(@builtin(global_invocation_id) id:vec3u) {
  let size=textureDimensions(outputImage);
  if(any(id.xy>=size)){return;}
  let uv=(vec2f(id.xy)+.5)/vec2f(size);
  textureStore(outputImage,vec2i(id.xy),textureSampleLevel(previous,linearFilter,uv,0.));
}
`;

export async function prepareOptics(
  device: GPUDevice
): Promise<(image: GPUTexture) => void> {
  const pipeline = await device.createComputePipelineAsync({
    layout: 'auto',
    compute: {
      module: device.createShaderModule({ code: reduction }),
      entryPoint: 'reduce',
    },
  });
  const sampler = device.createSampler({
    minFilter: 'linear',
    magFilter: 'linear',
  });
  return (image) => {
    const commands = device.createCommandEncoder();
    const mip = (level: number): GPUTextureView =>
      image.createView({ baseMipLevel: level, mipLevelCount: 1 });
    for (let level = 1; level < image.mipLevelCount; level++) {
      const pass = commands.beginComputePass();
      pass.setPipeline(pipeline);
      pass.setBindGroup(
        0,
        device.createBindGroup({
          layout: pipeline.getBindGroupLayout(0),
          entries: [
            { binding: 0, resource: mip(level - 1) },
            { binding: 1, resource: mip(level) },
            { binding: 2, resource: sampler },
          ],
        })
      );
      pass.dispatchWorkgroups(
        Math.ceil((image.width >> level) / 8),
        Math.ceil((image.height >> level) / 8)
      );
      pass.end();
    }
    device.queue.submit([commands.finish()]);
  };
}
