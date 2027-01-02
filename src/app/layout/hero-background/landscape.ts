// Copyright 2027 Leon Xia. MIT License.
import { type Season, type Sky, toSky } from './conditions';
import { Canopy, Lightning } from './weather-motion';
import { Density } from './density';
import { prepareOptics } from './develop';
import { Flight } from './flock';
import { meteorClock } from './meteor';
import type { Light } from './light';
import { mountain } from './mountain';
import { isCatalogue, StarField } from './stars';

type Scene = {
  season: Season;
  shot: number;
  previewing: boolean;
  halloween: boolean;
} & Sky &
  Light;
interface Plate {
  season: Season;
  portrait: boolean;
  texture: GPUTexture;
  fixed: { house: GPUTexture; guard: GPUTexture };
}
const blend: GPUBlendState = {
  color: {
    operation: 'add',
    srcFactor: 'src-alpha',
    dstFactor: 'one-minus-src-alpha',
  },
  alpha: {
    operation: 'add',
    srcFactor: 'one',
    dstFactor: 'one-minus-src-alpha',
  },
};
const clamp = (x: number): number => Math.min(1, Math.max(0, x));
const ease = (x: number): number => x * x * (3 - 2 * x);

type Optics = ReturnType<typeof prepareOptics>;

async function expose(
  device: GPUDevice,
  optics: Optics,
  src: string,
  abort: AbortSignal,
  mipLevelCount = 5
): Promise<GPUTexture> {
  const response = await fetch(src, { signal: abort, priority: 'low' });
  if (!response.ok) {
    throw new Error('Missing exposure ' + src);
  }
  const blob = await response.blob();
  abort.throwIfAborted();
  const bitmap = await createImageBitmap(blob, {
    premultiplyAlpha: 'premultiply',
  });
  try {
    const prepare = await optics;
    abort.throwIfAborted();
    const size = [bitmap.width, bitmap.height];
    const texture = device.createTexture({
      label: src,
      size,
      mipLevelCount,
      format: 'rgba8unorm',
      usage:
        GPUTextureUsage.TEXTURE_BINDING |
        GPUTextureUsage.COPY_DST |
        GPUTextureUsage.RENDER_ATTACHMENT |
        GPUTextureUsage.STORAGE_BINDING,
    });
    device.queue.copyExternalImageToTexture(
      { source: bitmap },
      { texture, premultipliedAlpha: true },
      size
    );
    if (mipLevelCount > 1) {
      prepare(texture);
    }
    return texture;
  } finally {
    bitmap.close();
  }
}

async function load(
  device: GPUDevice,
  optics: Optics,
  season: Season,
  portrait: boolean,
  abort: AbortSignal,
  previous?: Plate
): Promise<Plate> {
  const suffix = portrait ? '-portrait.webp' : '.webp';
  const asset = (name: string, levels = 5): Promise<GPUTexture> =>
    expose(device, optics, '/masters/' + name + suffix, abort, levels);
  const seasonal = asset(season.toLowerCase());
  if (previous?.portrait === portrait) {
    return { texture: await seasonal, fixed: previous.fixed, season, portrait };
  }
  // A rotation can be cancelled after one texture is already on the device.
  // Release partial results without touching the current framing's bindings.
  const textures = await Promise.allSettled([
    seasonal,
    asset('timber'),
    asset('lock', 1),
  ]);
  const [texture, house, guard] = textures;
  if (
    texture.status === 'rejected' ||
    house.status === 'rejected' ||
    guard.status === 'rejected'
  ) {
    for (const entry of textures) {
      if (entry.status === 'fulfilled') {
        entry.value.destroy();
      }
    }
    abort.throwIfAborted();
    throw new Error('Incomplete cabin layers');
  }
  return {
    texture: texture.value,
    fixed: { house: house.value, guard: guard.value },
    season,
    portrait,
  };
}

// Seasonal changes reuse the same cabin and displacement envelope.
// Only a rotation replaces those resources.
function discard(plate: Plate, keep: Plate): void {
  plate.texture.destroy();
  if (plate.fixed !== keep.fixed) {
    plate.fixed.house.destroy();
    plate.fixed.guard.destroy();
  }
}

export async function runScene(
  canvas: HTMLCanvasElement,
  read: () => Scene,
  owner: AbortSignal,
  notify: (label: string) => void
): Promise<void> {
  if (owner.aborted) {
    return;
  }
  const adapter = await navigator.gpu?.requestAdapter({
    powerPreference: 'high-performance',
  });
  if (owner.aborted) {
    return;
  }
  if (!adapter) {
    notify('Photograph');
    return;
  }
  const device = await adapter.requestDevice();
  if (owner.aborted) {
    device.destroy();
    return;
  }
  const context = canvas.getContext('webgpu');
  if (!context || !('getCurrentTexture' in context)) {
    notify('Photograph');
    device.destroy();
    return;
  }
  // Device loss ends the GPU session but leaves the live photograph and
  // weather controls in the host component running.
  const session = new AbortController();
  const abort = session.signal;
  let stop = false;
  let raf = 0;
  const release = (): void => {
    if (stop) {
      return;
    }
    stop = true;
    session.abort();
    cancelAnimationFrame(raf);
    context.unconfigure();
    device.destroy();
  };
  owner.addEventListener('abort', release, { once: true, signal: abort });
  const fallback = (error: unknown): void => {
    if (stop) {
      return;
    }
    release();
    notify('Photograph');
    console.warn('Landscape switched to photograph.', error);
  };
  void device.lost.then((reason) => fallback(reason.message));
  device.addEventListener('uncapturederror', (e) => fallback(e.error.message), {
    signal: abort,
  });
  try {
    const format = navigator.gpu.getPreferredCanvasFormat();
    context.configure({ device, format, alphaMode: 'opaque' });
    const module = device.createShaderModule({ code: mountain() });
    const first = read().season;
    const optics = prepareOptics(device);
    // Compilation may fail before the first bitmap has finished decoding.
    void optics.catch(fallback);
    const vertical = matchMedia('(max-aspect-ratio: 111/100)');
    const slots = device.createBindGroupLayout({
      entries: [
        { binding: 0, visibility: 3, buffer: { type: 'uniform' } },
        { binding: 1, visibility: 2, sampler: {} },
        { binding: 2, visibility: 2, texture: {} },
        { binding: 3, visibility: 2, texture: {} },
        { binding: 4, visibility: 2, texture: {} },
        { binding: 5, visibility: 2, sampler: {} },
        ...Array.from({ length: 5 }, (_, i) => ({
          binding: 6 + i,
          visibility: 2,
          texture: {},
        })),
      ],
    });
    const layout = device.createPipelineLayout({ bindGroupLayouts: [slots] });
    // At large sizes draw directly into the canvas, avoiding a transient
    // 506 MiB 4x multisampled 8K colour attachment and full-frame resolve.
    const msaa = Math.max(innerWidth, innerHeight) * devicePixelRatio < 3800;
    const pipeline = (vert: string, frag: string): Promise<GPURenderPipeline> =>
      device.createRenderPipelineAsync({
        layout,
        vertex: {
          module,
          entryPoint: vert,
          buffers:
            vert === 'starVertex'
              ? [
                  {
                    arrayStride: 16,
                    stepMode: 'instance',
                    attributes: [
                      { shaderLocation: 0, offset: 0, format: 'float32x4' },
                    ],
                  },
                ]
              : vert === 'swift'
                ? [
                    {
                      arrayStride: 8,
                      attributes: [
                        { shaderLocation: 0, offset: 0, format: 'float32x2' },
                      ],
                    },
                  ]
                : [],
        },
        fragment: {
          module,
          entryPoint: frag,
          targets: [{ format, blend: vert === 'ground' ? undefined : blend }],
        },
        primitive: { topology: 'triangle-list', cullMode: 'none' },
        multisample: { count: msaa ? 4 : 1 },
      });
    const [ground, birds, rain, stars, plate, study, boards] =
      await Promise.all([
        pipeline('ground', 'scenery'),
        pipeline('swift', 'bird'),
        pipeline('drop', 'rainPixel'),
        pipeline('starVertex', 'starLight'),
        load(device, optics, first, vertical.matches, abort),
        expose(device, optics, '/porch/room.webp', abort, 6),
        expose(device, optics, '/porch/boards.webp', abort, 4),
      ]);
    if (stop) {
      return;
    }
    // The final uniform block holds the optional October 31 layer.
    const frame = new Float32Array(44);
    const canopy = new Canopy();
    const lightning = new Lightning();
    const uniforms = device.createBuffer({
      size: frame.byteLength,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });
    let skyMap: StarField | undefined;
    let catalog: GPUBuffer | undefined;
    // Loading the catalogue must not block the first frame of the landscape.
    void fetch('/stars/hyg-v41-v6.json', { signal: abort })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error('HYG star catalogue unavailable');
        }
        if (stop) {
          return;
        }
        const rows: unknown = await response.json();
        if (stop) {
          return;
        }
        if (!isCatalogue(rows)) {
          throw new Error('Invalid HYG star catalogue');
        }
        const starField = new StarField(rows);
        catalog = device.createBuffer({
          size: starField.points.byteLength,
          usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
        });
        skyMap = starField;
        invalidate();
      })
      .catch((error: unknown) => {
        if (!abort.aborted) {
          console.warn('Star field unavailable.', error);
        }
      });
    const vertices = new Float32Array(1024);
    const flight = device.createBuffer({
      size: vertices.byteLength,
      usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
    });
    const field = device.createTexture({
      size: [256, 256],
      format: 'r8unorm',
      usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
    });
    let seed = 64217;
    const pixels = Uint8Array.from({ length: 65536 }, () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed >>> 24;
    });
    device.queue.writeTexture(
      { texture: field },
      pixels,
      { bytesPerRow: 256 },
      [256, 256]
    );
    const sampler = device.createSampler({
      magFilter: 'linear',
      minFilter: 'linear',
      mipmapFilter: 'linear',
    });
    const repeat = device.createSampler({
      magFilter: 'linear',
      minFilter: 'linear',
      addressModeU: 'repeat',
      addressModeV: 'repeat',
    });
    let lanterns: GPUTexture | undefined;
    const group = (a: Plate, b: Plate): GPUBindGroup =>
      device.createBindGroup({
        layout: slots,
        entries: [
          { binding: 0, resource: { buffer: uniforms } },
          { binding: 1, resource: sampler },
          { binding: 2, resource: a.texture.createView() },
          { binding: 3, resource: b.texture.createView() },
          { binding: 4, resource: field.createView() },
          { binding: 5, resource: repeat },
          ...[
            a.fixed.guard,
            a.fixed.house,
            study,
            boards,
            lanterns ?? boards,
          ].map((tex, i) => ({
            binding: 6 + i,
            resource: tex.createView(),
          })),
        ],
      });
    let active = plate;
    let pending: Plate | undefined;
    let binding = group(active, active);
    let loading:
      | { season: Season; portrait: boolean; controller: AbortController }
      | undefined;
    let progress = 0;
    let clock = 0,
      windTime = 0,
      cloudTravel = 0,
      oldTime = 0;
    let x = 0,
      y = 0,
      eyeX = 0,
      eyeY = 0;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const flock = new Flight();
    const meteor = meteorClock();
    let manual: ReturnType<typeof meteorClock> | undefined;
    let lastShot = 0;
    let restoring = 0;
    let wasPreviewing = false;
    let surface: GPUTexture | undefined;
    const state = read();
    // Match the rendered still on arrival and ease into live observations.
    if (!state.previewing && !reduced.matches) {
      Object.assign(state, toSky(null));
    }
    let last = '';
    let invalidated = true;
    let ready = false;
    const density = new Density();
    const invalidate = (): void => {
      invalidated = true;
    };
    const pan = (event: PointerEvent): void => {
      if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') {
        return;
      }
      x = (2 * event.clientX) / innerWidth - 1;
      y = (2 * event.clientY) / innerHeight - 1;
    };
    window.addEventListener('pointermove', pan, {
      signal: abort,
      passive: true,
    });
    document.documentElement.addEventListener(
      'pointerleave',
      () => {
        x = 0;
        y = 0;
      },
      { signal: abort }
    );
    window.addEventListener('resize', invalidate, { signal: abort });
    reduced.addEventListener('change', invalidate, { signal: abort });

    // Ordinary dates reuse the plank binding, with no extra image request.
    // A late response cannot light the porch after a date change.
    let festival = false;
    let request: AbortController | undefined;
    function setLanterns(show: boolean): void {
      if (show === festival) {
        return;
      }
      festival = show;
      request?.abort();
      request = undefined;
      if (!show) {
        if (lanterns) {
          lanterns.destroy();
          lanterns = undefined;
          binding = group(active, pending ?? active);
        }
        invalidate();
        return;
      }
      request = new AbortController();
      const signal = AbortSignal.any([abort, request.signal]);
      void expose(device, optics, '/porch/lanterns.webp', signal, 6)
        .then((image) => {
          if (signal.aborted || stop) {
            image.destroy();
            return;
          }
          lanterns = image;
          binding = group(active, pending ?? active);
          invalidate();
        })
        .catch((error: unknown) => {
          if (!signal.aborted) {
            console.warn('Porch lanterns unavailable.', error);
          }
        });
    }

    function updatePlate(season: Season): void {
      const portrait = vertical.matches;
      if (
        loading &&
        (loading.season !== season || loading.portrait !== portrait)
      ) {
        loading.controller.abort();
        loading = undefined;
      }
      if (
        pending &&
        (pending.season !== season || pending.portrait !== portrait)
      ) {
        discard(pending, active);
        pending = undefined;
        progress = 0;
        binding = group(active, active);
        invalidate();
      }
      if (
        pending ||
        loading ||
        (active.season === season && active.portrait === portrait)
      ) {
        return;
      }
      const controller = new AbortController();
      loading = { season, portrait, controller };
      const signal = AbortSignal.any([abort, controller.signal]);
      void load(device, optics, season, portrait, signal, active)
        .then((incoming) => {
          if (
            signal.aborted ||
            read().season !== season ||
            portrait !== vertical.matches
          ) {
            discard(incoming, active);
            return;
          }
          // Never blend a portrait and a landscape against one shared UV crop.
          if (active.portrait !== portrait) {
            discard(active, incoming);
            active = incoming;
            binding = group(active, active);
          } else {
            pending = incoming;
            binding = group(active, pending);
          }
          invalidated = true;
        })
        .catch((error: unknown) => {
          if (
            !signal.aborted &&
            read().season === season &&
            vertical.matches === portrait
          ) {
            fallback(error);
          }
        })
        .finally(() => {
          if (loading?.controller === controller) {
            loading = undefined;
          }
        });
    }

    const tick = (time: number): void => {
      try {
        draw(time);
      } catch (error) {
        fallback(error);
      }
    };
    const draw = (time: number): void => {
      if (stop || document.hidden) {
        return;
      }
      raf = requestAnimationFrame(tick);
      const width = canvas.clientWidth,
        height = canvas.clientHeight;
      if (!width || !height) {
        return;
      }
      const next = read();
      const quiet = reduced.matches;
      const dt = oldTime === 0 ? 0 : Math.min(0.066, (time - oldTime) * 0.001);
      oldTime = time;
      updatePlate(next.season);
      setLanterns(next.halloween);
      if (quiet) {
        const key = [
          next.season,
          Math.floor(next.instant / 60000),
          next.wind,
          next.cloud,
          next.rain,
          next.cyclone,
          next.daylight,
          next.warmth,
          next.elevation,
          next.morning,
          next.solarProgress,
        ].join(',');
        if (!invalidated && key === last) {
          return;
        }
        last = key;
      }
      invalidated = false;
      if (pending) {
        progress = quiet ? 1 : clamp(progress + dt / 1.03);
        if (progress === 1) {
          discard(active, pending);
          active = pending;
          pending = undefined;
          binding = group(active, active);
          progress = 0;
        }
      }
      const smooth = quiet ? 1 : 1 - Math.exp(-dt * (next.shot ? 4.6 : 1.55));
      for (const k of ['wind', 'rain', 'gust', 'cloud'] as const) {
        state[k] += (next[k] - state[k]) * smooth;
      }
      // A time scrub should move the light and star field in the same frame.
      // Fade into the temporary meteor sky and back to the user's clock.
      if (next.shot !== lastShot) {
        manual = next.shot ? meteorClock('single') : undefined;
        if (next.shot) {
          // End a passing natural meteor without advancing its cooldown.
          meteor(0, state, true, frame);
        }
        lastShot = next.shot;
        restoring = next.shot ? 0 : 1.4;
      }
      if (wasPreviewing && !next.previewing) {
        restoring = 1.4;
      } else if (!wasPreviewing && next.previewing && !next.shot) {
        restoring = 0;
      }
      wasPreviewing = next.previewing;
      const lightMix = quiet
        ? 1
        : next.shot || restoring > 0
          ? 1 - Math.exp(-dt * 5.5)
          : next.previewing
            ? 1
            : smooth;
      restoring = Math.max(0, restoring - dt);
      for (const k of [
        'daylight',
        'warmth',
        'morning',
        'elevation',
        'solarProgress',
        'solarEast',
        'solarNorth',
        'solarUp',
      ] as const) {
        state[k] += (next[k] - state[k]) * lightMix;
      }
      if (!quiet) {
        clock += dt;
        windTime += dt * (0.79 + 2.75 * state.wind + state.gust * 0.71);
        cloudTravel +=
          dt * (0.037 + state.wind * 0.29 + (state.cyclone ?? 0) * 0.45);
        eyeX +=
          (x * 0.85 + 0.1 * Math.sin(0.39 * clock) - eyeX) *
          (1 - Math.exp(-dt * 4.3));
        eyeY +=
          (y * 0.79 + 0.08 * Math.sin(0.44 * clock) - eyeY) *
          (1 - Math.exp(-dt * 4.3));
      } else {
        eyeX = 0;
        eyeY = 0;
      }
      density.update(dt, quiet);
      const { w, h } = density.size(
        width,
        height,
        devicePixelRatio,
        device.limits.maxTextureDimension2D
      );
      if ((msaa && !surface) || canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        surface?.destroy();
        if (msaa) {
          surface = device.createTexture({
            size: [w, h],
            sampleCount: 4,
            format,
            usage: GPUTextureUsage.RENDER_ATTACHMENT,
          });
        }
      }
      state.cyclone =
        (state.cyclone ?? 0) +
        ((next.cyclone ?? 0) - (state.cyclone ?? 0)) * smooth;
      canopy.update(dt, state, quiet, frame);
      lightning.update(dt, !quiet && !!next.thunder, frame);
      const fade = ease(progress);
      const winter =
        (active.season === 'Winter' ? 1 - fade : 0) +
        (pending?.season === 'Winter' ? fade : 0);
      frame.set([
        width / height,
        active.texture.width / active.texture.height,
        clock,
        fade,
        eyeX,
        eyeY,
        windTime,
        cloudTravel,
        state.cloud,
        state.wind,
        state.gust,
        state.rain,
        state.daylight,
        state.warmth,
        state.morning,
        state.elevation,
        width,
        height,
        state.solarProgress,
        winter,
      ]);
      (manual ?? meteor)(dt, state, quiet, frame);
      const count = flock.update(dt, width / height, state, quiet, vertices);
      frame[24] = flock.opacity;
      frame[25] = Math.max(
        0,
        Math.log2(
          0.964 * Math.min(active.texture.width / w, active.texture.height / h)
        ) - 0.55
      );
      frame[26] = w;
      frame[27] = h;
      // During a large clock change the blended vector may briefly shorten.
      // Avoid normalizing a near-zero vector and extinguish direct light there.
      const norm = Math.hypot(state.solarEast, state.solarNorth, state.solarUp);
      const scale = 1 / Math.max(0.001, norm);
      frame[36] = state.solarEast * scale;
      frame[37] = state.solarNorth * scale;
      frame[38] = state.solarUp * scale;
      frame[39] =
        ease(clamp((frame[38] + 0.008) / 0.115)) *
        (1 - 0.94 * state.cloud * state.cloud) *
        (1 - 0.94 * state.rain) *
        clamp(norm);
      frame[40] = lanterns ? 1 : 0;
      device.queue.writeBuffer(uniforms, 0, frame);
      if (count) {
        device.queue.writeBuffer(flight, 0, vertices, 0, count * 2);
      }
      let visibleStars = 0;
      if (
        skyMap &&
        catalog &&
        state.daylight < 0.32 &&
        state.rain < 0.23 &&
        state.cloud < 0.95
      ) {
        if (skyMap.project(next.instant, frame[1]) && skyMap.count) {
          device.queue.writeBuffer(
            catalog,
            0,
            skyMap.points,
            0,
            skyMap.count * 4
          );
        }
        visibleStars = skyMap.count;
      }
      const command = device.createCommandEncoder();
      const pass = command.beginRenderPass({
        colorAttachments: [
          {
            view: (surface ?? context.getCurrentTexture()).createView(),
            resolveTarget: msaa
              ? context.getCurrentTexture().createView()
              : undefined,
            clearValue: [0, 0, 0, 1],
            loadOp: 'clear',
            storeOp: msaa ? 'discard' : 'store',
          },
        ],
      });
      pass.setPipeline(ground);
      pass.setBindGroup(0, binding);
      pass.draw(3);
      if (visibleStars && catalog) {
        pass.setPipeline(stars);
        pass.setVertexBuffer(0, catalog);
        pass.draw(6, visibleStars);
      }
      if (count) {
        pass.setPipeline(birds);
        pass.setVertexBuffer(0, flight);
        pass.draw(count);
      }
      if (state.rain > 0.005 && !quiet) {
        const drops = Math.min(
          15500,
          Math.ceil(
            Math.min(15500, (width * height) / 184) * Math.pow(state.rain, 1.33)
          )
        );
        pass.setPipeline(rain);
        pass.draw(6, drops);
      }
      pass.end();
      device.queue.submit([command.finish()]);
      if (!ready) {
        ready = true;
        // Only the first frame needs a fence. Leave the animation loop running.
        void device.queue
          .onSubmittedWorkDone()
          .then(() => {
            if (!stop && !abort.aborted) {
              notify('WebGPU');
            }
          })
          .catch(fallback);
      }
    };
    document.addEventListener(
      'visibilitychange',
      () => {
        cancelAnimationFrame(raf);
        if (!document.hidden && !stop) {
          oldTime = 0;
          invalidated = true;
          raf = requestAnimationFrame(tick);
        }
      },
      { signal: abort }
    );
    raf = requestAnimationFrame(tick);
  } catch (error) {
    fallback(error);
  }
}

// The TypeScript 6 DOM library includes GPUDevice but omits the usage namespaces.
declare const GPUTextureUsage: {
  readonly TEXTURE_BINDING: number;
  readonly COPY_DST: number;
  readonly RENDER_ATTACHMENT: number;
  readonly STORAGE_BINDING: number;
};
declare const GPUBufferUsage: {
  readonly VERTEX: number;
  readonly COPY_DST: number;
  readonly UNIFORM: number;
};
