import * as THREE from 'three';
import { DDSLoader } from 'three/addons/loaders/DDSLoader.js';
import { asset, groundHeight } from './world.js';

const sunDirection = new THREE.Vector3(-.36, .63, .69).normalize();

export function makeLighting(scene) {
  scene.fog = new THREE.FogExp2('#cfada0', .0074);
  scene.add(new THREE.HemisphereLight('#dce6fc', '#a2765e', 1.75));
  const sun = new THREE.DirectionalLight('#ffdbab', 2.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -23, right: 23, top: 23, bottom: -23, near: 1, far: 130 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = .055;
  sun.shadow.bias = -.0002;
  scene.add(sun, sun.target);

  const target = new THREE.Vector3(Infinity, Infinity, Infinity);
  function follow(position) {
    if (target.distanceToSquared(position) < 36) return;
    target.copy(position);
    sun.target.position.copy(position);
    sun.position.copy(position).addScaledVector(sunDirection, 64);
  }
  return { follow };
}

export function addSky(scene) {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      horizon: { value: new THREE.Color('#e7bd9f') },
      zenith: { value: new THREE.Color('#6d9fbc') },
      sunDirection: { value: sunDirection }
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
        vec3 color = mix(horizon, zenith, smoothstep(-.015, .48, elevation));
        float sunlight = max(0., dot(ray, sunDirection));
        color += vec3(1., .48, .20) * (.34 * pow(sunlight, 8.) + .32 * pow(sunlight, 44.));
        color += vec3(2.8, 1.65, .75) * smoothstep(.9988, .9995, sunlight);
        vec2 cloudUV = ray.xz / (elevation + .20) * vec2(2.3, 4.1);
        float clouds = noise(cloudUV) * .57 + noise(cloudUV * 2.11) * .27 + noise(cloudUV * 4.23) * .16;
        float wisps = smoothstep(.54, .78, clouds) * smoothstep(.065, .24, elevation);
        color = mix(color, vec3(.93, .72, .61), wisps * .37);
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
    ground: surface('#b77d5d', sand, 'ground', `
      vec2 site = vSurfaceWorld.xz;
      float dune = sin(site.x * .16 + site.y * .21) * .07
                 + sin(site.y * .36 + site.x * .04) * .047;
      float phase = site.y * 14. + site.x * 6. + 4.*sin(site.x*.53 + site.y*.25);
      float ripple = sin(phase) * (1. - smoothstep(.58, 2.8, fwidth(phase)));
      float fine = texture2D(grainMap, site * .67).r - .75;
      float coarse = texture2D(grainMap, site * .13).r - .75;
      vec3 slopeNormal = normalize(cross(dFdx(vSurfaceWorld), dFdy(vSurfaceWorld)));
      float bank = smoothstep(.025, .16, 1. - abs(slopeNormal.y));
      vec3 sandTone = mix(vec3(1.03,1.02,.97), vec3(.9,.84,.78), bank * .82);
      diffuseColor.rgb *= (.97 + dune + fine * .53 + coarse * .94 + ripple * .018) * sandTone;
    `),
    sandstone: surface('#a66048', stone, 'rock', `
      vec3 p = vSurfaceWorld;
      float tilted = p.y + .38*sin(.17*p.x + .25*p.z) + .028*p.z;
      float bands = sin(tilted*2.7 + .7*sin(p.y*.41))+.39*sin(tilted*8.4)+.18*sin(tilted*21.);
      float mineral = smoothstep(-.24,.84,bands);
      float grain = mix(texture2D(grainMap, p.xy*.31).r, texture2D(grainMap, p.zy*.37).r, .5) - .61;
      float pigment = .5 + .5 * sin(p.x*.058 + p.z*.072) * cos(p.y*.24 - p.z*.043);
      vec3 tone = mix(vec3(.87,.95,1.06), vec3(1.16,1.01,.88), pigment);
      diffuseColor.rgb *= (mix(vec3(.79,.72,.69), vec3(1.2,1.14,1.07), mineral) + grain*.65) * tone;
    `),
    scarf: surface('#f1e0ce', fabric, 'scarf', `
      vec3 p = vSurfaceLocal;
      vec2 weave = vec2(p.x + p.z*.38, p.y + p.z*.55);
      vec2 pattern = (weave + vec2(weave.y, -weave.x)) * 30.;
      float herringbone = step(.43, fract(pattern.x)) * step(.40, fract(pattern.y));
      float stitches = .91 + .16 * texture2D(grainMap, weave * 5.2).r;
      diffuseColor.rgb *= mix(vec3(1.), vec3(.49,.047,.042), herringbone) * stitches;
    `, true)
  };
}

function surface(color, texture, key, fragment, doubleSided = false) {
  const material = new THREE.MeshStandardMaterial({
    color, roughness: .94, flatShading: key !== 'ground',
    side: doubleSided ? THREE.DoubleSide : THREE.FrontSide
  });
  material.map = texture;
  material.customProgramCacheKey = () => key;
  material.onBeforeCompile = shader => {
    shader.uniforms.grainMap = { value: texture };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSurfaceWorld, vSurfaceLocal;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vSurfaceWorld = (modelMatrix * vec4(position, 1.)).xyz;
        vSurfaceLocal = position;
      `);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSurfaceWorld, vSurfaceLocal; uniform sampler2D grainMap;')
      .replace('#include <map_fragment>', fragment);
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

export function scatterScree(scene, landmarks, obstacles) {
  const geometry = new THREE.IcosahedronGeometry(1);
  const material = new THREE.MeshStandardMaterial({ color: '#a9846d', roughness: .95, flatShading: true });
  const transform = new THREE.Object3D();
  const color = new THREE.Color();
  const light = new THREE.Color('#f5d5b0');
  const dark = new THREE.Color('#99725a');
  const random = THREE.MathUtils.seededRandom;
  random(1971);
  for (const { position: [centerX, centerZ] } of landmarks) {
    const stones = new THREE.InstancedMesh(geometry, material, 46);
    let count = 0;
    for (let i = 0; i < 46; i++) {
      const angle = random() * Math.PI * 2;
      const distance = 2 + Math.sqrt(random()) * 7;
      const x = centerX + Math.cos(angle) * distance;
      const z = centerZ + Math.sin(angle) * distance;
      if (obstacles.some(({ x: cx, z: cz, radius }) => (x - cx) ** 2 + (z - cz) ** 2 < radius ** 2)) continue;
      const size = .07 + random() ** 2 * .32;
      transform.position.set(x, groundHeight(x, z) - size * .08, z);
      transform.rotation.set(0, random() * Math.PI * 2, 0);
      transform.scale.set(size * 1.3, size * .47, size);
      transform.updateMatrix();
      stones.setMatrixAt(count, transform.matrix);
      stones.setColorAt(count++, color.copy(dark).lerp(light, random()));
    }
    stones.count = count;
    stones.computeBoundingSphere();
    stones.receiveShadow = true;
    scene.add(stones);
  }
}
