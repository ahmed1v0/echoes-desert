import * as THREE from 'three';
import { DDSLoader } from 'three/addons/loaders/DDSLoader.js';
import { asset, groundHeight } from './world.js';
import world from '../data/world.json';

const sunDirection = new THREE.Vector3(-.76, .39, .51).normalize();
const dayFog = new THREE.Color('#a8b5c8');
const nightFog = new THREE.Color('#334667');
const warmSun = new THREE.Color('#ffd3a0');
const coolMoon = new THREE.Color('#aebfe9');
const stormFog = new THREE.Color('#bf8c65');
const stonePatches = world.stoneFooting.map(({ position, radii }) => {
  const vec2 = pair => 'vec2(' + pair.map(value => value.toFixed(3)).join(', ') + ')';
  const local = '(site - ' + vec2(position) + ') / ' + vec2(radii);
  return 'exposedStone = max(exposedStone, 1. - smoothstep(.44, 1.07, length(' + local + ')));';
}).join('\n');
const sandstoneFragment = `
  vec3 p = vSurfaceWorld;
  float erosion = texture2D(grainMap, vec2(p.x * .17 + p.z * .12, p.y * .15)).r - .61;
  float weathering = sin(p.x * .10 + p.z * .063) * sin(p.z * .087 - p.y * .23) + erosion * 1.8;
  float bedding = p.y + .27 * sin(p.x * .09 + p.z * .15) - .030 * p.z + .020 * p.x + erosion * 1.45;
  float grain = mix(texture2D(grainMap, p.xy * .39).r, texture2D(grainMap, p.zy * .45).r, .5) - .61;
  float bands = sin(bedding * 1.55 + .93 * weathering) + .30 * sin(bedding * 3.72 + weathering);
  float seamPhase = bedding * 7.3 + 1.7 * weathering;
  float seams = (1. - smoothstep(.035, .26, abs(sin(seamPhase)))) * (1. - smoothstep(.46, 1.8, fwidth(seamPhase)));
  float mineral = .5 + .5 * sin(p.x * .126 + p.z * .069) * cos(p.y * .63 - p.z * .057);
  float wash = smoothstep(-.55, .82, bands + grain * .81);
  vec3 tint = mix(vec3(.74, .76, .83), vec3(1.22, 1.13, 1.03), wash);
  float rockRelief = grain * .67 + erosion * .32 - seams * .019;
  diffuseColor.rgb *= (tint + grain * .87 + erosion * .70 - seams * .065) * mix(vec3(.91,.88,.91), vec3(1.10,1.01,.93), mineral);
`;
const sandstoneLighting = `
  vec3 rockDx = dFdx(-vViewPosition);
  vec3 rockDy = dFdy(-vViewPosition);
  vec3 rockX = cross(rockDy, normal);
  vec3 rockY = cross(normal, rockDx);
  float rockDet = dot(rockDx, rockX);
  vec3 rockGradient = dFdx(rockRelief) * rockX + dFdy(rockRelief) * rockY;
  normal = normalize(max(abs(rockDet), 1e-9) * normal - sign(rockDet) * .14 * rockGradient);
`;
const wovenFabric = `
  vec3 p = vSurfaceLocal;
  vec2 weave = vec2(p.x + p.z * .48, p.y + p.z * .41);
  vec2 threads = weave * 94.;
  float readable = 1. - smoothstep(.21, .86, max(fwidth(threads.x), fwidth(threads.y)));
  float yarn = sin(threads.x * 6.2832) * sin(threads.y * 6.2832) * readable;
  float grain = texture2D(grainMap, weave * 5.9).r - .86;
  diffuseColor.rgb *= .98 + yarn * .055 + grain * .52;
`;
const wovenWrap = `
  vec3 p = vSurfaceLocal;
  vec2 weave = vec2(p.x + p.z * .39, p.y + p.z * .51);
  vec2 pattern = (weave + vec2(weave.y, -weave.x)) * 24.;
  vec2 footprint = fwidth(pattern);
  float threads = step(.49, fract(pattern.x)) * step(.46, fract(pattern.y));
  float herringbone = mix(threads, .275, smoothstep(.25, .82, max(footprint.x, footprint.y)));
  float stitch = .90 + .15 * texture2D(grainMap, weave * 6.2).r;
  diffuseColor.rgb *= mix(vec3(1.), vec3(.55,.40,.37), herringbone) * stitch;
`;

export function makeLighting(scene) {
  scene.fog = new THREE.FogExp2(dayFog, .0074);
  const skyLight = new THREE.HemisphereLight('#a9ceff', '#b98976', 1.42);
  scene.add(skyLight);
  const sun = new THREE.DirectionalLight(warmSun, 3.15);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -23, right: 23, top: 23, bottom: -23, near: 1, far: 130 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = .047;
  sun.shadow.bias = -.0002;
  scene.add(sun, sun.target);

  const target = new THREE.Vector3(Infinity, Infinity, Infinity);
  const next = new THREE.Vector3();
  let direction = sunDirection;
  function follow(position) {
    // Keep the shadow projection stable between small camera and player movements.
    next.copy(position).multiplyScalar(4).round().multiplyScalar(.25);
    if (target.equals(next)) return;
    target.copy(next);
    sun.target.position.copy(target);
    sun.position.copy(target).addScaledVector(direction, 64);
  }
  return {
    follow,
    setDirection(nextDirection = sunDirection) {
      direction = nextDirection;
      target.setScalar(Infinity);
    },
    setNight(amount, storm = 0) {
      skyLight.intensity = THREE.MathUtils.lerp(1.42, .65, amount) * (1 - storm * .26);
      sun.intensity = THREE.MathUtils.lerp(3.15, .43, amount) * (1 - storm * .55);
      sun.color.copy(warmSun).lerp(coolMoon, amount);
      scene.fog.color.copy(dayFog).lerp(nightFog, amount).lerp(stormFog, storm * .85);
      scene.fog.density = .0074 + storm * .041;
    }
  };
}

export function addSky(scene) {
  const night = { value: 0 };
  const storm = { value: 0 };
  const direction = { value: sunDirection.clone() };
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      horizon: { value: new THREE.Color('#b6bbc8') },
      zenith: { value: new THREE.Color('#3b729f') },
      sunDirection: direction,
      night, storm
    },
    vertexShader: `
      varying vec3 vSky;
      void main() {
        vSky = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }
    `,
    fragmentShader: `
      varying vec3 vSky;
      uniform vec3 horizon, zenith, sunDirection;
      uniform float night, storm;

      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        vec2 u = f*f*(3.-2.*f);
        return mix(mix(hash(i), hash(i+vec2(1,0)), u.x),
                   mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), u.x), u.y);
      }

      void main() {
        vec3 ray = normalize(vSky);
        float elevation = clamp(ray.y, 0., 1.);
        float sunward = max(0., dot(ray.xz, sunDirection.xz));
        float haze = exp(-elevation * 10.8);
        vec3 color = mix(horizon, zenith, smoothstep(-.02, .58, elevation));
        color += vec3(.55, .23, .076) * pow(sunward, 2.3) * haze;
        float sunlight = max(0., dot(ray, sunDirection));
        color += vec3(1., .47, .18) * (.25 * pow(sunlight, 9.) + .44 * pow(sunlight, 50.));
        color += vec3(2.9, 1.70, .82) * smoothstep(.9993, .99965, sunlight);
        vec2 cloudUV = vec2(ray.x + ray.z * .6, ray.z - ray.x * .6) / (elevation + .23) * vec2(1.5, 7.2);
        float clouds = noise(cloudUV) * .58 + noise(cloudUV * 2.17) * .27 + noise(cloudUV * 4.13) * .15;
        float wisps = smoothstep(.48, .76, clouds) * smoothstep(.045, .19, elevation);
        vec3 cloudLight = mix(vec3(.72,.75,.82), vec3(1.,.75,.56), sunward);
        color = mix(color, cloudLight, wisps * .43);
        if (night > 0.) {
          vec2 band = vec2(atan(ray.x, ray.z), elevation) * vec2(145., 180.);
          float point = 1. - smoothstep(.04, .18, length(fract(band) - .5));
          float star = step(.982, hash(floor(band))) * point * smoothstep(.03, .23, elevation);
          vec3 afterDark = mix(vec3(.042, .070, .13), vec3(.009, .019, .055), smoothstep(0., .57, elevation));
          color = mix(color, afterDark + vec3(.43,.52,.73) * star, night);
        }
        color = mix(color, mix(vec3(.59, .32, .16), vec3(.38, .24, .17), elevation), storm * .85);
        gl_FragColor = vec4(color, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(232, 32, 20), material);
  sky.frustumCulled = false;
  sky.renderOrder = -1;
  sky.onBeforeRender = (_, __, camera) => {
    sky.position.copy(camera.position);
    sky.updateMatrixWorld();
  };
  scene.add(sky);
  return { night, storm, direction };
}

export async function loadSurfaceMaterials(renderer) {
  const pngLoader = new THREE.TextureLoader();
  const compressedLoader = renderer.extensions.has('WEBGL_compressed_texture_s3tc') ? new DDSLoader() : null;
  const results = await Promise.allSettled(['sand', 'sandstone', 'woven_cloth'].map(async name => {
    try {
      const loadPng = () => pngLoader.loadAsync(asset(`textures/${name}.png`));
      const texture = compressedLoader
        ? await compressedLoader.loadAsync(asset(`textures/${name}.dds`)).catch(loadPng)
        : await loadPng();
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
      return texture;
    } catch (error) {
      throw new Error(`Unable to load surface texture ${name}.`, { cause: error });
    }
  }));
  const failure = results.find(result => result.status === 'rejected');
  if (failure) {
    results.forEach(result => { if (result.status === 'fulfilled') result.value.dispose(); });
    throw failure.reason;
  }
  const [sand, stone, fabric] = results.map(result => result.value);
  return {
    ground: surface('#c69771', sand, 'ground', `
      vec2 site = vSurfaceWorld.xz;
      float dune = sin(site.x * .16 + site.y * .21) * .07
                 + sin(site.y * .36 + site.x * .04) * .047;
      float phase = site.y * 16. + site.x * 7. + 4.5 * sin(site.x * .43 + site.y * .28);
      float ripple = (.7 * sin(phase) + .3 * sin(phase * 2.)) * (1. - smoothstep(.55, 2.5, fwidth(phase)));
      float fine = texture2D(grainMap, site * .78).r - .75;
      float coarse = texture2D(grainMap, site * .15).r - .75;
      vec3 slopeNormal = normalize(cross(dFdx(vSurfaceWorld), dFdy(vSurfaceWorld)));
      float bank = smoothstep(.025, .16, 1. - abs(slopeNormal.y));
      float windwash = .5 + .5 * sin(site.y * .096 + sin(site.x * .085) * 2.1);
      vec3 sandTone = mix(vec3(1.08,1.04,.99), vec3(.86,.82,.82), bank * .83);
      diffuseColor.rgb *= (.93 + dune + windwash * .09 + fine * .61 + coarse * .9 + ripple * .055) * sandTone;
      float exposedStone = 0.;
      ${stonePatches}
      vec3 stoneTint = vec3(.72, .65, .64) * (.94 + coarse * .64);
      diffuseColor.rgb *= mix(vec3(1.), stoneTint, exposedStone * .78);
    `),
    sandstone: surface('#9f6757', stone, 'rock', sandstoneFragment),
    distantRock: surface('#8a8391', stone, 'rock', sandstoneFragment),
    scarf: surface('#ad4439', fabric, 'wrap', wovenWrap, true),
    playerWrap: surface('#c8b28e', fabric, 'wrap', wovenWrap, true),
    guideWrap: surface('#e1c8a6', fabric, 'wrap', wovenWrap, true),
    playerCloth: surface('#395f68', fabric, 'cloth', wovenFabric),
    guideCloth: surface('#98573d', fabric, 'cloth', wovenFabric),
    tentCloth: surface('#59423a', fabric, 'cloth', wovenFabric, true)
  };
}

function surface(color, texture, key, fragment, doubleSided = false) {
  const material = new THREE.MeshStandardMaterial({
    color, roughness: .94,
    side: doubleSided ? THREE.DoubleSide : THREE.FrontSide
  });
  material.map = texture;
  material.customProgramCacheKey = () => key;
  material.onBeforeCompile = shader => {
    shader.uniforms.grainMap = { value: texture };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSurfaceWorld, vSurfaceLocal;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 surfacePoint = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
          surfacePoint = instanceMatrix * surfacePoint;
        #endif
        vSurfaceWorld = (modelMatrix * surfacePoint).xyz;
        vSurfaceLocal = position;
      `);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSurfaceWorld, vSurfaceLocal; uniform sampler2D grainMap;')
      .replace('#include <map_fragment>', fragment);
    if (key === 'rock') {
      shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\n' + sandstoneLighting);
    }
  };
  return material;
}

export function scatterScrub(scene, obstacles) {
  const geometry = new THREE.BufferGeometry();
  const blades = [];
  for (let i = 0; i < 6; i++) {
    const angle = i * 2.4;
    const x = Math.cos(angle);
    const z = Math.sin(angle);
    const y = .25 + (i % 3) * .09;
    blades.push(-z * .055, 0, x * .055, z * .048, .10, -x * .048, x * .23, y, z * .23);
  }
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(blades, 3));
  geometry.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({
    color: '#8a8061', roughness: .95, side: THREE.DoubleSide
  });
  const random = THREE.MathUtils.seededRandom;
  random(1967);
  const matrix = new THREE.Object3D();
  const color = new THREE.Color();
  for (const [offsetX, offsetZ] of [[-50, 14], [0, 14], [50, 14], [-50, -52], [0, -52], [50, -52]]) {
    const cluster = new THREE.InstancedMesh(geometry, material, 32);
    let count = 0;
    for (let i = 0; i < 32; i++) {
      const x = offsetX + (random() - .5) * 52;
      const z = offsetZ + (random() - .5) * 64;
      if (obstacles.some(o => Math.hypot(x - o.x, z - o.z) < o.radius + .4)) continue;
      matrix.position.set(x, groundHeight(x, z) - .035, z);
      matrix.rotation.y = random() * Math.PI * 2;
      matrix.scale.setScalar(.65 + random() * 1.4);
      matrix.updateMatrix();
      cluster.setMatrixAt(count, matrix.matrix);
      color.setScalar(.61 + random() * .4);
      cluster.setColorAt(count++, color);
    }
    cluster.count = count;
    cluster.computeBoundingSphere();
    cluster.receiveShadow = true;
    scene.add(cluster);
  }
}

export function scatterTrailEdges(scene, edges, obstacles) {
  const geometry = new THREE.IcosahedronGeometry(1);
  const material = new THREE.MeshStandardMaterial({ color: '#a9846d', roughness: .95, flatShading: true });
  const transform = new THREE.Object3D();
  const color = new THREE.Color();
  const light = new THREE.Color('#f5d5b0');
  const dark = new THREE.Color('#99725a');
  const random = THREE.MathUtils.seededRandom;
  random(1971);
  for (const { name, points, spread, stoneSize } of edges) {
    const segments = points.slice(1).map(([x, z], index) => {
      const [startX, startZ] = points[index];
      const dx = x - startX;
      const dz = z - startZ;
      return { startX, startZ, dx, dz, samples: Math.ceil(Math.hypot(dx, dz) / .93) };
    });
    const capacity = segments.reduce((sum, segment) => sum + segment.samples, 0);
    const stones = new THREE.InstancedMesh(geometry, material, capacity);
    stones.name = name;
    let count = 0;
    for (const { startX, startZ, dx, dz, samples } of segments) {
      for (let i = 0; i < samples; i++) {
        const t = (i + .12 + .76 * random()) / samples;
        const x = startX + dx * t + (random() - .5) * spread;
        const z = startZ + dz * t + (random() - .5) * spread;
        if (obstacles.some(({ x: cx, z: cz, radius }) => (x - cx) ** 2 + (z - cz) ** 2 < radius ** 2)) continue;
        const size = .07 + random() ** 2 * stoneSize;
        transform.position.set(x, groundHeight(x, z) - size * .08, z);
        transform.rotation.set(0, random() * Math.PI * 2, 0);
        transform.scale.set(size * 1.65, size * .36, size);
        transform.updateMatrix();
        stones.setMatrixAt(count, transform.matrix);
        stones.setColorAt(count++, color.copy(dark).lerp(light, random()));
      }
    }
    stones.count = count;
    stones.computeBoundingSphere();
    stones.receiveShadow = true;
    scene.add(stones);
  }
}
