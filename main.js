import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const palette = {
  ground: 0x555a58,
  groundLight: 0x77766f,
  lane: 0xb9a864,
  container: [0x874238, 0x35536d, 0x526447, 0x9a5c3a, 0x746645, 0x555e63, 0x395b64],
};
const yardBlocks = Array.from({ length: 4 }, (_, index) => {
  const firstLane = -32 + index * 22;
  return {
    lanes: [firstLane, firstLane + 9],
    center: firstLane + 4.5,
  };
});
const yardBlockEdgeInset = 4.4;
const yardGapRoadWidth = 4.2;
const yardGapLaneOffset = 0.9;
const yardGapXs = yardBlocks.slice(0, -1).map((yard, index) => {
  const leftEdge = yard.lanes[1] + yardBlockEdgeInset;
  const rightEdge = yardBlocks[index + 1].lanes[0] - yardBlockEdgeInset;
  return (leftEdge + rightEdge) * 0.5;
});
const laneCenters = yardBlocks.flatMap((yard) => yard.lanes);
const roadLanes = {
  westSpineSouthbound: -49.3,
  westSpineSouthboundPassing: -46.8,
  westSpineNorthbound: -52.7,
  westSpineNorthboundPassing: -55.2,
  transferEastbound: -8.5,
  transferEastboundPassing: -10.8,
  transferWestbound: -5.5,
  transferWestboundPassing: -3.2,
  northAisleEastbound: 27.5,
  northAisleEastboundPassing: 25.2,
  northAisleWestbound: 31.5,
  northAisleWestboundPassing: 33.8,
  shedRoadEastbound: 43.5,
  shedRoadEastboundPassing: 41.2,
  shedRoadWestbound: 47.5,
  shedRoadWestboundPassing: 49.8,
  eastSpineNorthbound: 49.1,
  eastSpineSouthbound: 50.9,
};
const roadRows = {
  transfer: -6.95,
  north: 29.5,
  shed: 45.5,
};
const crossAisleStartX = -55;
const northAisleEndX = 52.2;
const shedAccessEndX = 75;
const eastSpineX = 50;
const eastSpineWidth = 4.4;
const roadGridColumns = [-51, ...yardGapXs, eastSpineX];
const roadGridRows = [
  { id: "transfer", z: roadRows.transfer },
  { id: "north", z: roadRows.north },
  { id: "shed", z: roadRows.shed },
];
const shedOffsetX = 20;
const shedOffsetZ = -5;
const containerFootprints = [];
const containerRoot = document.getElementById("scene-container");
const mount = document.getElementById("scene-canvas");
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x64777d);
scene.fog = new THREE.Fog(0x64777d, 72, 165);

const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 180);
const cameraPositions = {
  orbit: new THREE.Vector3(55, 51, 70),
  top: new THREE.Vector3(0, 96, 8),
  side: new THREE.Vector3(3, 22, 101),
};
camera.position.copy(cameraPositions.orbit);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.17;
renderer.domElement.setAttribute("aria-label", "Interactive 3D view of autonomous container terminal");
renderer.domElement.setAttribute("role", "img");
mount.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 1.3, -1.7);
controls.enableDamping = true;
controls.dampingFactor = 0.065;
controls.minDistance = 16;
controls.maxDistance = 110;
controls.maxPolarAngle = Math.PI * 0.46;
controls.minPolarAngle = 0.2;
controls.maxAzimuthAngle = 1.35;
controls.minAzimuthAngle = -1.35;

scene.add(new THREE.HemisphereLight(0xe4edf4, 0x65645b, 2.25));
const sun = new THREE.DirectionalLight(0xffe6c6, 3.4);
sun.position.set(-12, 27, 16);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -33;
sun.shadow.camera.right = 33;
sun.shadow.camera.top = 33;
sun.shadow.camera.bottom = -33;
sun.shadow.bias = -0.00035;
scene.add(sun);
const fill = new THREE.DirectionalLight(0xb8d1df, 1.2);
fill.position.set(17, 15, -12);
scene.add(fill);

const mat = (color, roughness = 0.88, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });
const mats = {
  concrete: mat(palette.ground),
  concreteLight: mat(palette.groundLight),
  road: mat(0x454b4d),
  roadLine: mat(0xd0b85e),
  parkGrass: mat(0x45684b),
  parkPath: mat(0x929285),
  parkWood: mat(0x644d38),
  parkFoliage: mat(0x4f8053),
  rail: mat(0x92958f, 0.56, 0.42),
  steel: mat(0x7b898e, 0.55, 0.28),
  darkSteel: mat(0x3d474b, 0.64, 0.24),
  black: mat(0x282e31, 0.68, 0.12),
  tire: mat(0x1d2427, 0.96),
  white: mat(0xe1dfd4, 0.8),
  glass: new THREE.MeshStandardMaterial({ color: 0xa2c5d4, roughness: 0.33, metalness: 0.18 }),
  container: palette.container.map((color) => mat(color)),
  shipHull: mat(0x344b58, 0.52, 0.25),
  water: mat(0x2c6878, 0.43, 0.2),
  craneYellow: mat(0xe1a62e, 0.65, 0.18),
  light: new THREE.MeshStandardMaterial({ color: 0xffc45f, emissive: 0xb86a18, emissiveIntensity: 1.2, roughness: 0.38 }),
  agvGreen: mat(0x4c9f77, 0.46, 0.22),
};
const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
const cylinderGeometry = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);
const sphereGeometry = new THREE.SphereGeometry(0.5, 10, 8);

function box(parent, name, position, size, material, cast = true, receive = true) {
  const mesh = new THREE.Mesh(boxGeometry, material);
  mesh.name = name;
  mesh.position.set(...position);
  mesh.scale.set(...size);
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  parent.add(mesh);
  return mesh;
}

function cylinder(parent, name, position, radius, length, material, axis = "y") {
  const mesh = new THREE.Mesh(cylinderGeometry, material);
  mesh.name = name;
  mesh.position.set(...position);
  mesh.scale.set(radius * 2, length, radius * 2);
  if (axis === "x") mesh.rotation.z = Math.PI / 2;
  else if (axis === "z") mesh.rotation.x = Math.PI / 2;
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function line(parent, points, material, radius = 0.035) {
  for (let i = 0; i < points.length - 1; i += 1) {
    const start = new THREE.Vector3(...points[i]);
    const end = new THREE.Vector3(...points[i + 1]);
    const direction = new THREE.Vector3().subVectors(end, start);
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, direction.length(), 7),
      material,
    );
    mesh.position.copy(start).add(end).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
    mesh.castShadow = true;
    parent.add(mesh);
  }
}

function addDashedLaneDivider(axis, fixed, start, end) {
  for (let position = start; position < end; position += 4.4) {
    const length = Math.min(2.1, end - position);
    const markerPosition = axis === "x"
      ? [position + length / 2, 0.035, fixed]
      : [fixed, 0.035, position + length / 2];
    const markerSize = axis === "x"
      ? [length, 0.025, 0.09]
      : [0.09, 0.025, length];
    box(scene, "multilane-divider", markerPosition, markerSize, mats.roadLine, false, false);
  }
}

function addTerminalPark() {
  const centerX = 62;
  const centerZ = 12;
  box(scene, "terminal-park-lawn", [centerX, 0.015, centerZ], [8, 0.06, 14], mats.parkGrass, false, false);
  box(scene, "terminal-park-path", [centerX, 0.06, centerZ], [1.1, 0.04, 12], mats.parkPath, false, false);
  for (const [x, z, width, depth] of [
    [centerX, 5, 8, 0.08],
    [centerX, 19, 8, 0.08],
    [centerX - 4, centerZ, 0.08, 14],
    [centerX + 4, centerZ, 0.08, 14],
  ]) {
    box(scene, "terminal-park-border", [x, 0.07, z], [width, 0.035, depth], mats.roadLine, false, false);
  }
  for (const [x, z] of [[59.2, 6.5], [64.8, 6.5], [59.2, 17.5], [64.8, 17.5]]) {
    cylinder(scene, "terminal-park-tree-trunk", [x, 0.65, z], 0.12, 1.3, mats.parkWood);
    const canopy = new THREE.Mesh(sphereGeometry, mats.parkFoliage);
    canopy.name = "terminal-park-tree-canopy";
    canopy.position.set(x, 1.65, z);
    canopy.scale.set(0.75, 0.95, 0.75);
    canopy.castShadow = true;
    scene.add(canopy);
  }
  for (const x of [60.5, 63.5]) {
    box(scene, "terminal-park-bench-seat", [x, 0.42, centerZ], [1.4, 0.14, 0.42], mats.parkWood);
    for (const dx of [-0.5, 0.5]) {
      box(scene, "terminal-park-bench-leg", [x + dx, 0.22, centerZ], [0.09, 0.4, 0.09], mats.darkSteel);
    }
  }
}

const harborRipples = [];
const harborBeacons = [];
const yardCranes = [];
const shedBayIndicators = [];

function createControlTower() {
  const tower = new THREE.Group();
  tower.name = "terminal-control-tower";
  tower.position.set(62, 0, -2.5);
  box(tower, "tower-base", [0, 1.2, 0], [5.4, 2.4, 4.6], mats.concreteLight);
  box(tower, "tower-shaft", [0, 5.2, 0], [2.6, 5.8, 2.4], mats.darkSteel);
  box(tower, "tower-deck", [0, 8.6, 0], [4.4, 1.5, 3.8], mats.steel);
  box(tower, "tower-glass", [0, 8.75, 0], [4.5, 0.85, 3.9], mats.glass, false);
  box(tower, "tower-roof", [0, 9.55, 0], [4.8, 0.28, 4.2], mats.darkSteel);
  cylinder(tower, "tower-mast", [0, 11.2, 0], 0.08, 3.1, mats.steel);
  const beacon = new THREE.Mesh(sphereGeometry, mats.light);
  beacon.position.set(0, 12.85, 0);
  beacon.scale.set(0.24, 0.24, 0.24);
  tower.add(beacon);
  harborBeacons.push(beacon);
  scene.add(tower);
}

function createGatehouse() {
  const gate = new THREE.Group();
  gate.name = "terminal-gatehouse";
  gate.position.set(-51, 0, 48.5);
  box(gate, "gate-canopy", [0, 4.2, 0], [13.5, 0.45, 3.4], mats.steel);
  for (const x of [-6.2, 0, 6.2]) {
    box(gate, "gate-pillar", [x, 2.1, 0], [0.45, 4.2, 0.55], mats.darkSteel);
  }
  box(gate, "gate-booth", [-3.1, 1.4, 0], [1.6, 2.8, 2.1], mats.concreteLight);
  box(gate, "gate-booth-glass", [-3.1, 1.85, 1.07], [1.1, 0.7, 0.04], mats.glass, false);
  box(gate, "gate-sign", [0, 4.8, 1.6], [6.4, 0.7, 0.16], mats.darkSteel);
  scene.add(gate);
}

function createYardCranes() {
  const gantrySpecs = [
    { name: "ASC-01", centerX: -14.5, span: 39, baseZ: 7.5, range: 6.5, speed: 0.45, phase: 0 },
    { name: "ASC-02", centerX: 27.5, span: 39, baseZ: 9.5, range: 6.5, speed: 0.38, phase: Math.PI * 0.7 },
  ];
  for (const spec of gantrySpecs) {
    const gantry = new THREE.Group();
    gantry.name = spec.name;
    const halfSpan = spec.span * 0.5;
    for (const x of [-halfSpan, halfSpan]) {
      box(gantry, "asc-leg", [x, 3.3, -1.2], [0.42, 6.6, 0.42], mats.steel);
      box(gantry, "asc-leg", [x, 3.3, 1.2], [0.42, 6.6, 0.42], mats.steel);
      box(gantry, "asc-sill", [x, 0.32, 0], [0.65, 0.55, 3.2], mats.darkSteel);
    }
    box(gantry, "asc-bridge-front", [0, 6.75, -1.2], [spec.span + 1.2, 0.52, 0.45], mats.craneYellow);
    box(gantry, "asc-bridge-back", [0, 6.75, 1.2], [spec.span + 1.2, 0.52, 0.45], mats.craneYellow);
    const trolley = new THREE.Group();
    box(trolley, "asc-trolley", [0, 7.05, 0], [2.4, 0.34, 2.9], mats.darkSteel);
    box(trolley, "asc-spreader", [0, 5.2, 0], [1.6, 0.18, 2.2], mats.craneYellow);
    for (const dx of [-0.65, 0.65]) {
      for (const dz of [-0.9, 0.9]) {
        box(trolley, "asc-cable", [dx, 6.1, dz], [0.035, 1.8, 0.035], mats.black);
      }
    }
    gantry.add(trolley);
    gantry.position.set(spec.centerX, 0, spec.baseZ);
    scene.add(gantry);
    yardCranes.push({ group: gantry, trolley, ...spec });
  }
}

function addGround() {
  box(scene, "terminal-apron", [2, -0.38, 7], [156, 0.7, 86], mats.concrete, false);
  box(scene, "quay-apron", [0, -0.2, -16.1], [144, 0.42, 5], mats.concreteLight, false);
  box(scene, "waterfront-edge", [0, -0.13, -18.7], [144, 0.42, 0.3], mats.darkSteel, false);
  box(scene, "harbor-water", [0, -0.58, -31], [144, 0.25, 24], mats.water, false, false);
  for (let i = -58; i < 60; i += 3) {
    const ripple = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.025, 0.035), mat(0x547176, 0.35));
    const baseX = i + (i % 2);
    ripple.position.set(baseX, -0.43, -22 - ((Math.abs(i) * 3) % 12));
    harborRipples.push({ mesh: ripple, baseX, phase: i * 0.4 });
    scene.add(ripple);
  }
  for (const [bx, bz] of [[-42, -23.5], [42, -23.5]]) {
    const buoy = new THREE.Group();
    buoy.position.set(bx, -0.35, bz);
    cylinder(buoy, "buoy-body", [0, 0.25, 0], 0.38, 0.5, mats.craneYellow);
    cylinder(buoy, "buoy-mast", [0, 0.7, 0], 0.06, 0.5, mats.darkSteel);
    const beacon = new THREE.Mesh(sphereGeometry, mats.light);
    beacon.position.set(0, 1.0, 0);
    beacon.scale.set(0.16, 0.16, 0.16);
    buoy.add(beacon);
    harborBeacons.push(beacon);
    scene.add(buoy);
  }

  box(scene, "yard-west-spine", [-51, -0.03, 13], [12, 0.12, 68], mats.road, false);
  const crossAisleCenterX = (crossAisleStartX + northAisleEndX) * 0.5;
  const crossAisleLength = northAisleEndX - crossAisleStartX;
  const shedAccessCenterX = (crossAisleStartX + shedAccessEndX) * 0.5;
  const shedAccessLength = shedAccessEndX - crossAisleStartX;
  box(scene, "quay-transfer-road", [crossAisleCenterX, -0.025, roadRows.transfer], [crossAisleLength, 0.1, 10.1], mats.road, false);
  box(scene, "yard-north-aisle", [crossAisleCenterX, -0.025, roadRows.north], [crossAisleLength, 0.1, 12], mats.road, false);
  box(scene, "shed-access-road", [shedAccessCenterX, -0.025, roadRows.shed], [shedAccessLength, 0.1, 12], mats.road, false);

  for (const x of [-57, -45]) {
    box(scene, "yard-spine-marker", [x, 0.035, 13], [0.08, 0.025, 66], mats.roadLine, false, false);
  }
  for (const [z, x, width] of [
    [-12, crossAisleCenterX, crossAisleLength], [-1.9, crossAisleCenterX, crossAisleLength],
    [23.5, crossAisleCenterX, crossAisleLength], [35.5, crossAisleCenterX, crossAisleLength],
    [39.5, shedAccessCenterX, shedAccessLength], [51.5, shedAccessCenterX, shedAccessLength],
  ]) {
    box(scene, "yard-cross-aisle-marker", [x, 0.035, z], [width, 0.025, 0.08], mats.roadLine, false, false);
  }
  for (const x of [-53.95, -51, -48.05]) addDashedLaneDivider("z", x, -19, 45);
  for (const z of [-9.65, roadRows.transfer, -4.35]) addDashedLaneDivider("x", z, crossAisleStartX, northAisleEndX);
  for (const z of [26.35, roadRows.north, 32.65]) addDashedLaneDivider("x", z, crossAisleStartX, northAisleEndX);
  for (const z of [42.35, roadRows.shed, 48.65]) addDashedLaneDivider("x", z, crossAisleStartX, shedAccessEndX);
  const gapRoadStartZ = roadRows.transfer + 5.05;
  const gapRoadEndZ = roadRows.shed - 6;
  for (const x of yardGapXs) {
    const gapRoadLength = gapRoadEndZ - gapRoadStartZ;
    const gapRoadCenterZ = (gapRoadStartZ + gapRoadEndZ) * 0.5;
    box(scene, "yard-gap-access-road", [x, -0.025, gapRoadCenterZ], [yardGapRoadWidth, 0.1, gapRoadLength], mats.road, false);
    addDashedLaneDivider("z", x, gapRoadStartZ + 0.1, gapRoadEndZ - 0.1);
    for (const side of [-1, 1]) {
      box(scene, "yard-gap-road-edge", [x + side * 2.05, 0.035, gapRoadCenterZ], [0.07, 0.025, gapRoadLength], mats.roadLine, false, false);
    }
  }
  const eastRoadStartZ = roadRows.transfer + 5.05;
  const eastRoadEndZ = roadRows.shed - 6;
  const eastRoadLength = eastRoadEndZ - eastRoadStartZ;
  const eastRoadCenterZ = (eastRoadStartZ + eastRoadEndZ) * 0.5;
  box(scene, "east-spine-road", [eastSpineX, -0.025, eastRoadCenterZ], [eastSpineWidth, 0.1, eastRoadLength], mats.road, false);
  addDashedLaneDivider("z", eastSpineX, eastRoadStartZ + 0.1, eastRoadEndZ - 0.1);
  for (const side of [-1, 1]) {
    box(scene, "east-spine-edge", [eastSpineX + side * (eastSpineWidth * 0.5 - 0.05), 0.035, eastRoadCenterZ], [0.07, 0.025, eastRoadLength], mats.roadLine, false, false);
  }
  const shedCenterX = 43 + shedOffsetX;
  const shedSouthEdgeZ = 40.5 + shedOffsetZ;
  const shedDrivewayEndZ = roadLanes.shedRoadEastbound;
  box(
    scene,
    "shed-access-apron",
    [shedCenterX, -0.025, (shedSouthEdgeZ + shedDrivewayEndZ) * 0.5],
    [21.4, 0.1, shedDrivewayEndZ - shedSouthEdgeZ],
    mats.concreteLight,
    false,
  );
  for (const yard of yardBlocks) {
    const minX = yard.lanes[0] - yardBlockEdgeInset;
    const maxX = yard.lanes[1] + yardBlockEdgeInset;
    for (const x of [minX, maxX]) {
      box(scene, "yard-block-edge", [x, 0.045, 8.25], [0.08, 0.025, 20.1], mats.roadLine, false, false);
    }
    for (const z of [-1.8, 18.3]) {
      box(scene, "yard-block-edge", [yard.center, 0.045, z], [maxX - minX, 0.025, 0.08], mats.roadLine, false, false);
    }
  }
  for (const z of [-17.85, -13.15]) {
    box(scene, "crane-runway-rail", [0, 0.065, z], [114, 0.13, 0.17], mats.rail, false);
  }
  for (let x = -48; x <= 48; x += 6) {
    box(scene, "quay-safety-stripe", [x, 0.045, -7.5], [0.14, 0.025, 2], mats.roadLine, false, false);
  }
  for (let x = -52; x <= 52; x += 3) {
    box(scene, "quay-fender", [x, -0.1, -15.72], [0.18, 0.43, 0.22], mats.black, false);
  }
  for (const x of [-44, -33, -22, -11, 0, 11, 22, 33, 44]) {
    const bollard = new THREE.Group();
    bollard.position.set(x, 0, -16);
    cylinder(bollard, "bollard-base", [0, 0.13, 0], 0.14, 0.26, mats.steel);
    cylinder(bollard, "bollard-cap", [0, 0.29, 0], 0.085, 0.1, mats.darkSteel);
    scene.add(bollard);
  }

  addTerminalPark();
  createControlTower();
  createGatehouse();
  createYardCranes();
  const grid = new THREE.GridHelper(156, 78, 0x344040, 0x404b49);
  grid.position.y = 0.012;
  grid.material.transparent = true;
  grid.material.opacity = 0.14;
  grid.name = "yard-grid";
  scene.add(grid);
}

function addContainer(x, z, colorIndex, level = 0, options = {}) {
  const { width = 3.65, length = 1.7, height = 1.35 } = options;
  const group = new THREE.Group();
  group.position.set(x, 0.03 + height * 0.5 + level * height, z);
  const material = mats.container[colorIndex % mats.container.length];
  box(group, "container-body", [0, 0, 0], [length, height, width], material);
  for (let zLocal = -width * 0.43; zLocal <= width * 0.43; zLocal += 0.25) {
    box(group, "container-rib", [-length * 0.507, 0, zLocal], [0.045, height * 0.91, 0.035], mats.darkSteel);
  }
  for (const xLocal of [-length * 0.48, length * 0.48]) {
    for (const zLocal of [-width * 0.47, width * 0.47]) {
      box(group, "corner-casting", [xLocal, 0, zLocal], [0.1, height * 0.94, 0.1], mats.steel);
    }
  }
  for (const zLocal of [-width * 0.3, width * 0.3]) {
    box(group, "container-end-bar", [length * 0.51, 0, zLocal], [0.045, height * 0.9, 0.035], mats.steel);
  }
  let footprint = containerFootprints.find((entry) => entry.x === x && entry.z === z);
  if (!footprint) {
    footprint = { x, z, halfX: length * 0.5 + 0.04, halfZ: width * 0.5 };
    containerFootprints.push(footprint);
  }
  group.userData.containerFootprint = footprint;
  scene.add(group);
  return group;
}

function createShip() {
  const ship = new THREE.Group();
  ship.position.set(-1.3, 0, -31);
  box(ship, "vessel-hull", [0, 0.65, 0], [52, 1.15, 5], mats.shipHull);
  box(ship, "vessel-bow", [26.3, 0.64, 0], [2, 1.1, 3.3], mats.shipHull).rotation.y = -0.25;
  box(ship, "vessel-deck", [-0.1, 1.27, 0], [47, 0.13, 4.7], mat(0x3c514f));
  box(ship, "vessel-bridge", [-22.4, 2.15, 0], [2, 1.8, 3], mat(0x61736a));
  box(ship, "vessel-bridge-window", [-22.4, 2.35, 1.52], [1.25, 0.48, 0.045], mats.glass, false);
  box(ship, "vessel-funnel", [-24.1, 2.4, 0], [0.9, 1.4, 1.1], mats.craneYellow);
  cylinder(ship, "vessel-radar-mast", [-22.4, 3.55, 0], 0.07, 1.1, mats.steel);
  for (const bx of [-22, 0, 22]) {
    line(scene, [[bx, 0.3, -16], [bx - 1.3, 1.25, -28.6]], mats.darkSteel, 0.025);
  }
  for (let x = -19; x <= 19; x += 5) {
    box(ship, "vessel-stack-base", [x, 1.95, 0.3], [4.7, 1.2, 3.6], mats.container[(x + 25) % mats.container.length]);
    if (x % 2 !== 0) box(ship, "vessel-stack-upper", [x, 3.15, 0.3], [4.7, 1.2, 3.6], mats.container[(x + 27) % mats.container.length]);
  }
  scene.add(ship);
}

function createCrane(railZ, index) {
  const crane = new THREE.Group();
  crane.name = `STS-0${index}`;
  crane.position.set(index === 1 ? -20 : 20, 0, railZ);

  const supportZ = [-2.35, 2.35];
  for (const z of supportZ) {
    for (const x of [-2.35, 2.35]) {
      box(crane, "crane-leg", [x, 4.05, z], [0.56, 8.1, 0.58], mats.craneYellow);
      box(crane, "crane-foot", [x, 0.38, z], [1.12, 0.72, 1.05], mats.darkSteel);
      cylinder(crane, "crane-wheel", [x, 0.27, z], 0.23, 0.66, mats.black, "z");
    }
    box(crane, "portal-crossbeam", [0, 8.27, z], [5.5, 0.55, 0.76], mats.craneYellow);
    box(crane, "portal-crossbeam-shadow", [0, 7.91, z], [5.65, 0.13, 0.85], mats.darkSteel);
    line(crane, [[-2.35, 1.2, z], [2.35, 7.8, z]], mats.darkSteel, 0.07);
    line(crane, [[2.35, 1.2, z], [-2.35, 7.8, z]], mats.darkSteel, 0.07);
    for (let x = -2; x <= 2; x += 0.5) {
      box(crane, "girder-rib", [x, 8.27, z + 0.39], [0.075, 0.4, 0.035], mats.darkSteel);
    }
  }

  box(crane, "waterside-boom", [0, 8.68, -8.35], [5.5, 0.46, 12.35], mats.craneYellow);
  box(crane, "landside-boom", [0, 8.68, 4.2], [5.5, 0.46, 13.1], mats.craneYellow);
  for (const x of [-2.4, 2.4]) {
    box(crane, "trolley-rail", [x, 8.99, -2.3], [0.18, 0.17, 23.8], mats.darkSteel);
    line(crane, [[x, 7.95, -2.25], [x, 9.1, -13.9]], mats.darkSteel, 0.065);
    line(crane, [[x, 7.95, 2], [x, 9.1, 10.1]], mats.darkSteel, 0.065);
  }
  box(crane, "gantry-bridge", [0, 8.68, 0], [5.5, 0.46, 4.7], mats.craneYellow);
  box(crane, "gantry-counterweight", [0, 8.64, 3.25], [2.6, 0.88, 1.05], mats.darkSteel);
  box(crane, "crane-operator-cab", [-2.8, 6.95, -1.9], [0.95, 1.25, 1.12], mats.steel);
  box(crane, "crane-cab-window", [-2.8, 7.08, -1.31], [0.67, 0.48, 0.045], mats.glass, false);
  for (const x of [-2.5, 2.5]) {
    line(crane, [[x, 7.75, -2.2], [x, 9.1, -13.9]], mats.darkSteel, 0.075);
  }
  for (const x of [-2, 0, 2]) {
    box(crane, "crane-warning-light", [x, 9.03, -13.95], [0.26, 0.13, 0.25], mats.light, false);
  }

  const trolley = new THREE.Group();
  trolley.name = `Crane ${index} trolley`;
  box(trolley, "trolley-body", [0, 0, 0], [4.3, 0.36, 1.1], mats.steel);
  for (const x of [-2.1, 2.1]) {
    for (const z of [-0.42, 0.42]) {
      cylinder(trolley, "trolley-wheel", [x, -0.23, z], 0.14, 0.14, mats.black, "z");
    }
  }
  const lift = new THREE.Group();
  lift.position.y = -0.2;
  const spreaderMaterial = mat(index === 1 ? 0x93d7c9 : 0xd5b06d, 0.55, 0.3);
  for (const x of [-1.25, 1.25]) {
    for (const z of [-0.58, 0.58]) {
      box(lift, "lift-cable", [x, -2.62, z], [0.035, 5.2, 0.035], mats.black);
      box(lift, "spreader-lock", [x, -5.3, z], [0.12, 0.16, 0.12], mats.light);
    }
  }
  box(lift, "spreader-beam", [0, -5.24, 0], [1.58, 0.2, 3.1], spreaderMaterial);
  const carriedContainer = new THREE.Group();
  carriedContainer.visible = false;
  const carryBody = box(carriedContainer, "lifted-container", [0, -6.05, 0], [1.7, 1.35, 3.5], mats.container[index + 1]);
  for (let z = -1.55; z <= 1.56; z += 0.24) {
    for (const x of [-0.87, 0.87]) {
      box(carriedContainer, "lifted-container-rib", [x, -6.05, z], [0.035, 1.21, 0.035], mats.darkSteel);
    }
  }
  lift.add(carriedContainer);
  trolley.add(lift);
  crane.add(trolley);

  const task = {
    group: crane,
    trolley,
    lift,
    carriedContainer,
    carryBody,
    index,
    railZ,
    phase: index === 1 ? 0.08 : 0.58,
    progress: 0,
  };
  task.onDeck = new THREE.Vector3(0, 0, 0);
  task.onShip = new THREE.Vector3(0, 0, 0);
  task.startX = 1.7;
  task.endX = -13.5;
  task.cycle = 13 + index * 2;
  task.busy = false;
  task.trolley.position.set(0, 9.25, 7);
  task.sourceLoad = new THREE.Group();
  box(task.sourceLoad, "staged-container", [0, 0, 0], [1.7, 1.35, 3.5], mats.container[index]);
  for (let z = -1.55; z <= 1.56; z += 0.24) {
    for (const x of [-0.87, 0.87]) {
      box(task.sourceLoad, "staged-container-rib", [x, 0, z], [0.035, 1.21, 0.035], mats.darkSteel);
    }
  }
  task.sourceLoad.position.set(0, 0.7, 2);
  containerFootprints.push({
    x: crane.position.x,
    z: railZ + 2,
    halfX: 0.89,
    halfZ: 1.75,
    groups: [task.sourceLoad, task.carriedContainer],
  });
  crane.add(task.sourceLoad);
  scene.add(crane);
  return task;
}

function createAgv(index, options = {}) {
  const group = new THREE.Group();
  group.name = `AGV-${String(index).padStart(2, "0")}`;
  const bodyMaterial = index === 7 ? mat(0x879391) : mats.agvGreen;
  box(group, "agv-chassis", [0, 0.28, 0], [1.38, 0.42, 2.35], mats.darkSteel);
  box(group, "agv-lower-frame", [0, 0.48, 0], [1.24, 0.34, 2.16], bodyMaterial);
  box(group, "agv-upper-deck", [0, 0.68, 0], [1.34, 0.13, 2.25], mat(0x31464a));
  box(group, "agv-nose", [0, 0.45, 1.11], [1.2, 0.3, 0.12], bodyMaterial);
  for (const x of [-0.48, 0.48]) {
    for (const z of [-0.72, 0.72]) {
      cylinder(group, "agv-wheel", [x, 0.25, z], 0.22, 0.13, mats.tire, "x");
      cylinder(group, "agv-wheel-hub", [x > 0 ? x + 0.07 : x - 0.07, 0.25, z], 0.095, 0.018, mats.steel, "x");
    }
    box(group, "agv-front-light", [x * 0.78, 0.51, 1.19], [0.14, 0.07, 0.035], mats.light, false);
  }
  for (const x of [-0.47, 0.47]) {
    box(group, "agv-sensor", [x, 0.66, -1.02], [0.16, 0.16, 0.14], mats.white);
  }
  const beacon = new THREE.Mesh(sphereGeometry, mats.light);
  beacon.position.set(0, 0.8, 0);
  beacon.scale.set(0.12, 0.12, 0.12);
  group.add(beacon);

  let cargo = null;
  if (options.hasCargo !== false) {
    cargo = new THREE.Group();
    box(cargo, "agv-cargo", [0, 1.42, 0], [1.7, 1.35, 3.5], mats.container[options.cargoColor ?? index]);
    for (let z = -1.3; z <= 1.31; z += 0.24) {
      box(cargo, "agv-cargo-rib", [-0.87, 1.42, z], [0.035, 1.21, 0.035], mats.darkSteel);
    }
    cargo.visible = false;
    group.add(cargo);
  }

  const shedPosition = options.shedPosition;
  const agv = {
    group,
    index,
    speed: 8.5,
    cargo,
    shedPosition,
    shedExitZ: roadLanes.shedRoadEastbound,
    mission: null,
  };
  scene.add(group);
  group.position.copy(shedPosition);
  group.rotation.y = Math.PI;
  return agv;
}

function createShed(bays) {
  const shed = new THREE.Group();
  const shedSteel = mat(0x718078, 0.72, 0.15);
  const canopy = new THREE.MeshStandardMaterial({ color: 0x536960, roughness: 0.58, metalness: 0.3, transparent: true, opacity: 0.5 });
  const shedCenterX = 43 + shedOffsetX;
  const shedWestX = 32.5 + shedOffsetX;
  const shedEastX = 53.5 + shedOffsetX;
  box(shed, "shed-floor", [shedCenterX, 0.04, 35], [21, 0.12, 11], mats.road, false);
  for (const x of [shedWestX, shedEastX]) {
    for (const z of [29.8, 40.2]) box(shed, "shed-post", [x, 3.1, z], [0.34, 6.2, 0.34], shedSteel);
    box(shed, "shed-roof-beam", [x, 6.2, 35], [0.42, 0.35, 10.4], shedSteel);
  }
  for (const z of [29.8, 40.2]) box(shed, "shed-roof-beam", [shedCenterX, 6.2, z], [21.4, 0.35, 0.42], shedSteel);
  box(shed, "shed-canopy", [shedCenterX, 6.18, 35], [20.8, 0.18, 10.8], canopy, false);
  box(shed, "shed-sign", [shedCenterX, 4.2, 29.2], [8, 1, 0.24], mats.darkSteel);
  for (const bay of bays) {
    box(shed, "shed-bay-divider", [bay.x - 1.9, 0.11, bay.z], [0.055, 0.025, 3.4], mats.roadLine, false, false);
    box(shed, "shed-bay-divider", [bay.x + 1.9, 0.11, bay.z], [0.055, 0.025, 3.4], mats.roadLine, false, false);
    const exitDirection = bay.z < 35 ? -1 : 1;
    box(shed, "shed-bay-stop", [bay.x, 0.11, bay.z - exitDirection * 1.7], [3.8, 0.025, 0.055], mats.roadLine, false, false);
    const led = box(shed, "shed-bay-led", [bay.x, 5.85, bay.z], [0.45, 0.1, 0.16], mat(0x65d8b0), false, false);
    shedBayIndicators.push(led);
  }
  box(shed, "charging-station", [52.2 + shedOffsetX, 0.65, 38], [1.2, 1.3, 0.7], mats.darkSteel);
  box(shed, "charging-station-indicator", [52.2 + shedOffsetX, 0.75, 37.63], [0.5, 0.14, 0.035], mats.agvGreen, false);
  shed.position.z = shedOffsetZ;
  scene.add(shed);
}

addGround();
createShip();

const stacks = laneCenters.flatMap((centerX, lane) =>
  [-2.7, -0.9, 0.9, 2.7].flatMap((offsetX, column) =>
    [0.5, 4, 10, 16].map((z, slot) => [
      centerX + offsetX,
      z,
      (lane + column + slot) % palette.container.length,
    ]),
  ),
);
stacks.forEach(([x, z, color], index) => {
  addContainer(x, z, color);
  if (index % 3 === 0) addContainer(x, z, (color + 2) % palette.container.length, 1);
  if (index % 13 === 0) addContainer(x, z, (color + 4) % palette.container.length, 2);
});
for (let index = 0; index < laneCenters.length; index += 1) {
  const centerX = laneCenters[index];
  for (const x of [centerX - 3.3, centerX + 3.3]) {
    box(scene, "delivery-pad-edge", [x, 0.045, 21], [0.07, 0.025, 4.2], mats.roadLine, false, false);
  }
  for (const z of [18.9, 23.1]) {
    box(scene, "delivery-pad-edge", [centerX, 0.045, z], [6.6, 0.025, 0.07], mats.roadLine, false, false);
  }
}

for (const x of [-51, 48]) {
  box(scene, "yard-light-pole", [x, 5.4, 17], [0.16, 10.8, 0.16], mats.darkSteel);
  box(scene, "yard-light-crossbar", [x, 10.75, 17], [2.2, 0.14, 0.16], mats.steel);
  for (const dx of [-0.8, 0, 0.8]) {
    box(scene, "yard-floodlight", [x + dx, 10.6, 17], [0.25, 0.11, 0.18], mats.light, false);
  }
}

const cranes = [createCrane(-15.5, 1), createCrane(-15.5, 2)];
const shedBays = Array.from({ length: 8 }, (_, index) => ({
  x: 35.5 + shedOffsetX + (index % 4) * 5,
  z: index < 4 ? 32.5 : 37.5,
}));
createShed(shedBays);
const agvs = [];
for (let i = 1; i <= 8; i += 1) {
  agvs.push(createAgv(i, {
    shedPosition: new THREE.Vector3(shedBays[i - 1].x, 0, shedBays[i - 1].z + shedOffsetZ),
    hasCargo: true,
    cargoColor: i - 1,
  }));
}
const missions = [];
const simulatedObstacles = [];
const deliveredByLane = Array.from({ length: laneCenters.length }, () => 0);
let nextJobNumber = 843;
let nextContainerNumber = 730000;

cranes.forEach((crane) => {
  crane.containerId = crane.index === 1 ? "MSCU 482901" : "TCLU 730184";
  crane.sourceLoad.name = `selectable-container-${crane.containerId}`;
  const marker = new THREE.Group();
  const markerMaterial = new THREE.MeshStandardMaterial({
    color: 0xf0bf70,
    emissive: 0x9b6227,
    emissiveIntensity: 0.8,
    transparent: true,
    opacity: 0.58,
  });
  box(marker, "container-pick-marker-edge", [-1.04, 0, 0], [0.07, 0.035, 3.8], markerMaterial, false, false);
  box(marker, "container-pick-marker-edge", [1.04, 0, 0], [0.07, 0.035, 3.8], markerMaterial, false, false);
  box(marker, "container-pick-marker-edge", [0, 0, -1.87], [2.15, 0.035, 0.07], markerMaterial, false, false);
  box(marker, "container-pick-marker-edge", [0, 0, 1.87], [2.15, 0.035, 0.07], markerMaterial, false, false);
  marker.position.set(crane.group.position.x, 0.11, crane.railZ + 2);
  marker.name = `container-pick-marker-${crane.index}`;
  crane.containerPickMarker = marker;
  scene.add(marker);
});

const selectableEquipment = [
  ...cranes.map((crane) => ({ object: crane.group, title: crane.group.name, type: "Quay crane", detail: "Available · Autonomous mode" })),
  ...agvs.map((agv) => ({ object: agv.group, title: agv.group.name, type: "Autonomous guided vehicle", detail: "Standby · AGV shed" })),
];
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let containerPickMode = false;
let containerPickMessage = "";
let selectedCrane = null;
let pointerDownPosition = null;
const tooltip = document.createElement("div");
tooltip.className = "equipment-tooltip";
tooltip.setAttribute("role", "status");
containerRoot.appendChild(tooltip);
const containerTargetLabels = cranes.map((crane) => {
  const label = document.createElement("button");
  label.type = "button";
  label.className = "container-target-label";
  label.textContent = crane.containerId;
  label.setAttribute("aria-label", `Select container ${crane.containerId} at ${crane.group.name}`);
  label.addEventListener("click", () => selectCraneContainer(crane));
  containerRoot.appendChild(label);
  return {
    crane,
    element: label,
    position: new THREE.Vector3(crane.group.position.x, 2.4, crane.railZ + 2),
  };
});
let tooltipTimer = 0;
renderer.domElement.addEventListener("pointerup", (event) => {
  if (event.button !== 0 || !pointerDownPosition
    || Math.hypot(event.clientX - pointerDownPosition.x, event.clientY - pointerDownPosition.y) > 5) {
    pointerDownPosition = null;
    return;
  }
  pointerDownPosition = null;
  const bounds = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
  pointer.y = -((event.clientY - bounds.top) / bounds.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const availableCraneContainers = cranes.filter((crane) => !crane.busy && crane.sourceLoad.visible);
  const containerHits = raycaster.intersectObjects(availableCraneContainers.map((crane) => crane.sourceLoad), true);
  if (containerHits.length) {
    let root = containerHits[0].object;
    while (root.parent && !availableCraneContainers.some((crane) => crane.sourceLoad === root)) root = root.parent;
    const crane = availableCraneContainers.find((candidate) => candidate.sourceLoad === root);
    if (crane) selectCraneContainer(crane);
    if (crane) return;
  }
  if (containerPickMode) return;
  const hits = raycaster.intersectObjects(selectableEquipment.map((item) => item.object), true);
  if (!hits.length) return;
  let root = hits[0].object;
  while (root.parent && !selectableEquipment.some((item) => item.object === root)) root = root.parent;
  const item = selectableEquipment.find((entry) => entry.object === root);
  if (!item) return;
  const agv = agvs.find((candidate) => candidate.group === item.object);
  const status = agv?.mission ? `${agv.mission.id} · ${agv.mission.status}` : agv ? "Standby · AGV shed" : item.detail;
  tooltip.innerHTML = `<strong>${item.title}</strong><span>${item.type}</span><small>${status}</small>`;
  tooltip.style.left = `${Math.max(12, Math.min(event.offsetX + 14, bounds.width - 190))}px`;
  tooltip.style.top = `${Math.max(12, Math.min(event.offsetY + 12, bounds.height - 81))}px`;
  tooltip.classList.add("visible");
  clearTimeout(tooltipTimer);
  tooltipTimer = window.setTimeout(() => tooltip.classList.remove("visible"), 2600);
});
renderer.domElement.style.cursor = "grab";
renderer.domElement.addEventListener("pointerdown", (event) => {
  pointerDownPosition = { x: event.clientX, y: event.clientY };
  renderer.domElement.style.cursor = containerPickMode ? "crosshair" : "grabbing";
});
window.addEventListener("pointerup", () => { renderer.domElement.style.cursor = containerPickMode ? "crosshair" : "grab"; });

let simulationRunning = true;
let simSpeed = 1;
let gridVisible = true;
let obstacleSimulationEnabled = false;
let obstacleSpawnTimer = 0;
let obstacleSpawnInterval = 0.8;
let worldTime = 0;
let previousTime = 0;
let lastMoveUpdate = 0;
let lastUiRefreshTime = 0;
let followedMission = null;
let followDampingWasEnabled = null;
const followCameraOffset = new THREE.Vector3(16, 11, -22);
const maxSimulatedObstacles = 12;
const obstacleSlowdownDistance = 14;
const obstacleAvoidanceDistance = 14;
const avoidanceSpeedFactor = 0.95;
const obstacleBrakingDeceleration = 3.2;
const agvPassingSpeedMargin = 1.5;
const maxAgvPassingSpeedFactor = 1.25;
const totalDuration = Math.max(...cranes.map((crane) => crane.cycle));
const grid = scene.getObjectByName("yard-grid");

function stopFollowingMission() {
  followedMission = null;
  if (followDampingWasEnabled !== null) {
    controls.enableDamping = followDampingWasEnabled;
    followDampingWasEnabled = null;
  }
}

function createRectilinearRoute(points) {
  const routePoints = [points[0].clone()];
  for (let index = 1; index < points.length; index += 1) {
    const previous = routePoints[routePoints.length - 1];
    const next = points[index];
    if (previous.x !== next.x && previous.z !== next.z) {
      routePoints.push(new THREE.Vector3(next.x, previous.y, previous.z));
    }
    routePoints.push(next.clone());
  }

  const route = new THREE.CurvePath();
  const segments = [];
  let length = 0;
  for (let index = 1; index < routePoints.length; index += 1) {
    const start = routePoints[index - 1];
    const end = routePoints[index];
    const segmentLength = start.distanceTo(end);
    if (!segmentLength) continue;
    route.add(new THREE.LineCurve3(start, end));
    segments.push({
      start,
      end,
      routePointIndex: index,
      length: segmentLength,
      startDistance: length,
      endDistance: length + segmentLength,
      direction: end.clone().sub(start).normalize(),
    });
    length += segmentLength;
  }
  return { route, routePoints, segments, length };
}

function setMissionRoute(mission, phase, points) {
  mission.phase = phase;
  mission.phaseElapsed = 0;
  mission.avoidance = null;
  const routeData = createRectilinearRoute(points);
  mission.route = routeData.route;
  mission.routePoints = routeData.routePoints;
  mission.routeSegments = routeData.segments;
  mission.routeLength = routeData.length;
  mission.distance = 0;
  mission.routeProgressOffset = 0;
  updateMissionRouteVisual(mission);
  mission.status = phase === "to-crane"
    ? "TO CRANE"
    : phase === "to-lane"
      ? `TO LANE ${String(mission.lane + 1).padStart(2, "0")}`
      : "RETURNING";
  renderOperationalUi();
}

function updateMissionRouteVisual(mission, route = mission.route) {
  if (mission.routeVisual) {
    scene.remove(mission.routeVisual);
    mission.routeVisual.geometry.dispose();
    mission.routeVisual.material.dispose();
  }
  const routeColor = route === mission.route
    ? [0x62f0d0, 0xffc66d, 0x7dc7ff, 0xe7a5ff][(mission.agv.index - 1) % 4]
    : 0xff8a55;
  const routeMaterial = new THREE.MeshStandardMaterial({
    color: routeColor,
    emissive: routeColor,
    emissiveIntensity: 1.15,
    roughness: 0.3,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  });
  mission.routeVisual = new THREE.Mesh(
    new THREE.TubeGeometry(route, 180, 0.09, 7, false),
    routeMaterial,
  );
  mission.routeVisual.position.y = 0.16;
  mission.routeVisual.renderOrder = 2;
  mission.routeVisual.name = `${mission.id} highlighted ${route === mission.route ? "AGV route" : "alternate corridor"}`;
  scene.add(mission.routeVisual);
}

function routePositionAtDistance(route, routeLength, distance) {
  return route.getPointAt(routeLength ? THREE.MathUtils.clamp(distance / routeLength, 0, 1) : 1);
}

function routeHeadingAtDistance(route, routeLength, distance) {
  const startDistance = Math.max(0, distance - 0.12);
  const endDistance = Math.min(routeLength, distance + 0.12);
  const start = routePositionAtDistance(route, routeLength, startDistance);
  const end = routePositionAtDistance(route, routeLength, endDistance);
  return Math.atan2(end.x - start.x, end.z - start.z);
}

function getHorizontalRoadLane(rowId, direction) {
  const lanes = rowId === "transfer"
    ? [roadLanes.transferWestbound, roadLanes.transferEastbound]
    : rowId === "north"
      ? [roadLanes.northAisleWestbound, roadLanes.northAisleEastbound]
      : [roadLanes.shedRoadWestbound, roadLanes.shedRoadEastbound];
  return direction > 0 ? lanes[1] : lanes[0];
}

function getVerticalRoadLane(x, direction) {
  const gapX = yardGapXs.find((candidate) => Math.abs(candidate - x) < 0.001);
  if (gapX !== undefined) return gapX + (direction > 0 ? -yardGapLaneOffset : yardGapLaneOffset);
  if (Math.abs(x - eastSpineX) < 0.001) {
    return direction > 0 ? roadLanes.eastSpineNorthbound : roadLanes.eastSpineSouthbound;
  }
  if (Math.abs(x + 51) < 0.001) {
    return direction > 0 ? roadLanes.westSpineNorthbound : roadLanes.westSpineSouthbound;
  }
  throw new Error(`No vertical road lane is defined at x=${x}.`);
}

function createShortestRoadRoute(start, end, startRowId, endRowId) {
  const startRowIndex = roadGridRows.findIndex((row) => row.id === startRowId);
  const endRowIndex = roadGridRows.findIndex((row) => row.id === endRowId);
  if (startRowIndex < 0 || endRowIndex < 0) {
    throw new Error(`Unknown road row: ${startRowId} or ${endRowId}.`);
  }

  const columnCount = roadGridColumns.length;
  const nodeCount = roadGridRows.length * columnCount;
  const nodeIndex = (row, column) => row * columnCount + column;
  const nodes = roadGridRows.flatMap((row, rowIndex) =>
    roadGridColumns.map((x, columnIndex) => ({
      rowIndex,
      columnIndex,
      x,
      z: row.z,
    })),
  );
  const neighbors = Array.from({ length: nodeCount }, () => []);
  const connectNodes = (first, second, cost) => {
    neighbors[first].push({ node: second, cost });
    neighbors[second].push({ node: first, cost });
  };

  for (let row = 0; row < roadGridRows.length; row += 1) {
    for (let column = 0; column < columnCount - 1; column += 1) {
      connectNodes(
        nodeIndex(row, column),
        nodeIndex(row, column + 1),
        roadGridColumns[column + 1] - roadGridColumns[column],
      );
    }
  }
  for (let row = 0; row < roadGridRows.length - 1; row += 1) {
    for (let column = 0; column < columnCount; column += 1) {
      connectNodes(
        nodeIndex(row, column),
        nodeIndex(row + 1, column),
        roadGridRows[row + 1].z - roadGridRows[row].z,
      );
    }
  }

  const distances = Array(nodeCount).fill(Number.POSITIVE_INFINITY);
  const previous = Array(nodeCount).fill(-1);
  const visited = Array(nodeCount).fill(false);
  for (let column = 0; column < columnCount; column += 1) {
    const node = nodeIndex(startRowIndex, column);
    distances[node] = Math.abs(start.x - nodes[node].x) + Math.abs(start.z - nodes[node].z);
  }

  for (let step = 0; step < nodeCount; step += 1) {
    let current = -1;
    for (let node = 0; node < nodeCount; node += 1) {
      if (!visited[node] && (current < 0 || distances[node] < distances[current])) current = node;
    }
    if (current < 0 || !Number.isFinite(distances[current])) break;
    visited[current] = true;
    for (const neighbor of neighbors[current]) {
      const candidateDistance = distances[current] + neighbor.cost;
      if (candidateDistance < distances[neighbor.node]) {
        distances[neighbor.node] = candidateDistance;
        previous[neighbor.node] = current;
      }
    }
  }

  let destinationNode = -1;
  let shortestDistance = Number.POSITIVE_INFINITY;
  for (let column = 0; column < columnCount; column += 1) {
    const node = nodeIndex(endRowIndex, column);
    const candidateDistance = distances[node]
      + Math.abs(end.x - nodes[node].x)
      + Math.abs(end.z - nodes[node].z);
    if (candidateDistance < shortestDistance) {
      shortestDistance = candidateDistance;
      destinationNode = node;
    }
  }
  if (destinationNode < 0 || !Number.isFinite(shortestDistance)) {
    throw new Error("No road route connects the selected mission endpoints.");
  }

  const path = [];
  for (let node = destinationNode; node >= 0; node = previous[node]) path.push(node);
  path.reverse();
  const buildRoutePoints = (centerPath) => {
    const routePoints = [start.clone()];
    const appendPoint = (point) => {
      if (routePoints[routePoints.length - 1].distanceToSquared(point) > 0.000001) {
        routePoints.push(point.clone());
      }
    };

    for (let index = 0; index < centerPath.length - 1; index += 1) {
      const from = centerPath[index];
      const to = centerPath[index + 1];
      let laneStart;
      let laneEnd;
      if (Math.abs(from.z - to.z) < 0.001) {
        const row = roadGridRows.find((candidate) => Math.abs(candidate.z - from.z) < 0.001);
        if (!row) throw new Error(`No horizontal road row is defined at z=${from.z}.`);
        const laneZ = getHorizontalRoadLane(row.id, Math.sign(to.x - from.x));
        laneStart = new THREE.Vector3(from.x, 0, laneZ);
        laneEnd = new THREE.Vector3(to.x, 0, laneZ);
      } else {
        const laneX = getVerticalRoadLane(from.x, Math.sign(to.z - from.z));
        laneStart = new THREE.Vector3(laneX, 0, from.z);
        laneEnd = new THREE.Vector3(laneX, 0, to.z);
      }

      if (routePoints[routePoints.length - 1].distanceToSquared(laneStart) > 0.000001) {
        if (index > 0) appendPoint(from);
        appendPoint(laneStart);
      }
      appendPoint(laneEnd);
    }
    appendPoint(end);
    return routePoints;
  };

  const centerPaths = [];
  if (startRowIndex === endRowIndex) {
    centerPaths.push([
      new THREE.Vector3(start.x, 0, roadGridRows[startRowIndex].z),
      new THREE.Vector3(end.x, 0, roadGridRows[endRowIndex].z),
    ]);
  } else {
    for (let column = 0; column < columnCount; column += 1) {
      const x = roadGridColumns[column];
      const candidateDistance = Math.abs(start.x - x)
        + Math.abs(start.z - roadGridRows[startRowIndex].z)
        + Math.abs(end.x - x)
        + Math.abs(end.z - roadGridRows[endRowIndex].z)
        + Math.abs(roadGridRows[endRowIndex].z - roadGridRows[startRowIndex].z);
      if (Math.abs(candidateDistance - shortestDistance) > 0.001) continue;
      const rowStep = startRowIndex < endRowIndex ? 1 : -1;
      const roadNodes = [];
      for (let row = startRowIndex; row !== endRowIndex + rowStep; row += rowStep) {
        roadNodes.push(nodeIndex(row, column));
      }
      centerPaths.push([
        new THREE.Vector3(start.x, 0, roadGridRows[startRowIndex].z),
        ...roadNodes.map((node) => new THREE.Vector3(nodes[node].x, 0, nodes[node].z)),
        new THREE.Vector3(end.x, 0, roadGridRows[endRowIndex].z),
      ]);
    }
  }
  if (!centerPaths.length) {
    centerPaths.push([
      new THREE.Vector3(start.x, 0, roadGridRows[startRowIndex].z),
      ...path.map((node) => new THREE.Vector3(nodes[node].x, 0, nodes[node].z)),
      new THREE.Vector3(end.x, 0, roadGridRows[endRowIndex].z),
    ]);
  }

  let shortestRoute = null;
  let shortestRouteLength = Number.POSITIVE_INFINITY;
  for (const centerPath of centerPaths) {
    const routePoints = buildRoutePoints(centerPath);
    const routeLength = createRectilinearRoute(routePoints).length;
    if (routeLength < shortestRouteLength) {
      shortestRoute = routePoints;
      shortestRouteLength = routeLength;
    }
  }
  return shortestRoute;
}

function getFootprintPosition(footprint) {
  if (footprint.groups) {
    const activeGroup = footprint.groups.find((group) => group.visible);
    return activeGroup ? activeGroup.getWorldPosition(new THREE.Vector3()) : null;
  }
  if (footprint.group && !footprint.group.visible) return null;
  return footprint;
}

function isContainerPositionClear(mission, position, heading) {
  const hasCargo = mission.agv.cargo?.visible;
  const halfWidth = hasCargo ? 0.89 : 0.69;
  const halfLength = hasCargo ? 1.75 : 1.25;
  const margin = 0.01;
  const cosine = Math.cos(heading);
  const sine = Math.sin(heading);

  return containerFootprints.every((container) => {
    const containerPosition = getFootprintPosition(container);
    if (!containerPosition) return true;
    if (container === mission.deliveryFootprint && mission.phase === "return" && mission.distance < 4) {
      return true;
    }
    const dx = position.x - containerPosition.x;
    const dz = position.z - containerPosition.z;
    const containerX = container.halfX;
    const containerZ = container.halfZ;
    if (Math.abs(dx) > containerX + halfWidth * Math.abs(cosine) + halfLength * Math.abs(sine) + margin
      || Math.abs(dz) > containerZ + halfWidth * Math.abs(sine) + halfLength * Math.abs(cosine) + margin) return true;
    if (Math.abs(dx * cosine - dz * sine)
      > halfWidth + containerX * Math.abs(cosine) + containerZ * Math.abs(sine) + margin) return true;
    return Math.abs(dx * sine + dz * cosine)
      > halfLength + containerX * Math.abs(sine) + containerZ * Math.abs(cosine) + margin;
  });
}

function getRoadCorridor(segment) {
  const isAlongZ = Math.abs(segment.direction.x) < 0.001;
  const isAlongX = Math.abs(segment.direction.z) < 0.001;
  const midpointX = (segment.start.x + segment.end.x) * 0.5;
  const midpointZ = (segment.start.z + segment.end.z) * 0.5;

  if (isAlongZ && midpointX >= -57 && midpointX <= -45) {
    return {
      id: "west-spine",
      axis: "x",
      center: -51,
      halfWidth: 6,
      laneGroups: [
        [roadLanes.westSpineNorthbound, roadLanes.westSpineNorthboundPassing],
        [roadLanes.westSpineSouthbound, roadLanes.westSpineSouthboundPassing],
      ],
    };
  }
  if (isAlongX && (
    [
      roadLanes.transferEastbound,
      roadLanes.transferEastboundPassing,
      roadLanes.transferWestbound,
      roadLanes.transferWestboundPassing,
    ].some((lane) => Math.abs(midpointZ - lane) < 0.2)
  )) {
    return {
      id: "transfer",
      axis: "z",
      center: roadRows.transfer,
      halfWidth: 5.05,
      laneGroups: [
        [roadLanes.transferEastbound, roadLanes.transferEastboundPassing],
        [roadLanes.transferWestbound, roadLanes.transferWestboundPassing],
      ],
    };
  }
  if (isAlongX && (
    [
      roadLanes.northAisleEastbound,
      roadLanes.northAisleEastboundPassing,
      roadLanes.northAisleWestbound,
      roadLanes.northAisleWestboundPassing,
    ].some((lane) => Math.abs(midpointZ - lane) < 0.2)
  )) {
    return {
      id: "north-aisle",
      axis: "z",
      center: roadRows.north,
      halfWidth: 6,
      laneGroups: [
        [roadLanes.northAisleEastbound, roadLanes.northAisleEastboundPassing],
        [roadLanes.northAisleWestbound, roadLanes.northAisleWestboundPassing],
      ],
    };
  }
  if (isAlongX && (
    [
      roadLanes.shedRoadEastbound,
      roadLanes.shedRoadEastboundPassing,
      roadLanes.shedRoadWestbound,
      roadLanes.shedRoadWestboundPassing,
    ].some((lane) => Math.abs(midpointZ - lane) < 0.2)
  )) {
    return {
      id: "shed-road",
      axis: "z",
      center: roadRows.shed,
      halfWidth: 6,
      laneGroups: [
        [roadLanes.shedRoadEastbound, roadLanes.shedRoadEastboundPassing],
        [roadLanes.shedRoadWestbound, roadLanes.shedRoadWestboundPassing],
      ],
    };
  }
  if (isAlongZ && Math.abs(midpointX - eastSpineX) <= eastSpineWidth * 0.5) {
    return {
      id: "east-spine",
      axis: "x",
      center: eastSpineX,
      halfWidth: eastSpineWidth * 0.5,
      laneGroups: [
        [roadLanes.eastSpineNorthbound, roadLanes.eastSpineSouthbound],
      ],
    };
  }
  if (isAlongZ) {
    const gapX = yardGapXs.find((x) => Math.abs(midpointX - x) <= yardGapRoadWidth * 0.5);
    if (gapX !== undefined) {
      return {
        id: "yard-gap",
        axis: "x",
        center: gapX,
        halfWidth: yardGapRoadWidth * 0.5,
        laneGroups: [
          [gapX - yardGapLaneOffset, gapX + yardGapLaneOffset],
        ],
      };
    }
  }
  return null;
}

function getOppositeRoadLane(corridor, lateralPosition) {
  const laneGroup = corridor.laneGroups.find((group) =>
    group.some((lane) => Math.abs(lane - lateralPosition) <= 0.2));
  if (!laneGroup) return null;
  const currentLane = laneGroup.reduce((nearestLane, lane) =>
    Math.abs(lane - lateralPosition) < Math.abs(nearestLane - lateralPosition) ? lane : nearestLane,
  laneGroup[0]);
  return {
    currentLane,
    targetLane: laneGroup.find((lane) => lane !== currentLane),
  };
}

function isLaneChangeClear(mission, route, routeLength, corridor, routeSpeed) {
  const sampleCount = Math.max(2, Math.ceil(routeLength / 0.4));
  const agvHalfWidth = mission.agv.cargo?.visible ? 0.89 : 0.69;
  for (let index = 0; index <= sampleCount; index += 1) {
    const distance = routeLength * index / sampleCount;
    const position = routePositionAtDistance(route, routeLength, distance);
    const heading = routeHeadingAtDistance(route, routeLength, distance);
    const lateralPosition = corridor.axis === "x" ? position.x : position.z;
    if (Math.abs(lateralPosition - corridor.center) + agvHalfWidth + 0.2 > corridor.halfWidth) return false;
    if (!isAgvPositionClear(mission, position, heading, distance / routeSpeed)) return false;
  }
  return true;
}

function createLaneChangeRoute(mission, endDistance, lateral) {
  const startDistance = mission.distance;
  const changeLength = Math.min(4, endDistance - startDistance);
  const smoothstep = (value) => {
    const clamped = THREE.MathUtils.clamp(value, 0, 1);
    return clamped * clamped * (3 - 2 * clamped);
  };
  const route = new THREE.Curve();
  route.getPoint = (t, target) => {
    const distance = THREE.MathUtils.lerp(startDistance, endDistance, t);
    const laneOffset = smoothstep((distance - startDistance) / changeLength);
    const position = routePositionAtDistance(mission.route, mission.routeLength, distance)
      .addScaledVector(lateral, laneOffset);
    return target ? target.copy(position) : position;
  };
  return route;
}

function findObstacleAhead(mission) {
  const segment = mission.routeSegments.find((candidate) =>
    mission.distance >= candidate.startDistance - 0.001
    && mission.distance < candidate.endDistance - 0.001);
  if (!segment) return null;

  const direction = new THREE.Vector2(segment.direction.x, segment.direction.z);
  const lateralDirection = new THREE.Vector2(-direction.y, direction.x);
  const isAlongX = Math.abs(segment.direction.z) < 0.001;
  const agvHalfWidth = mission.agv.cargo?.visible ? 0.89 : 0.69;
  let closest = null;
  const considerObstacle = (obstacle, position, alongHalfExtent, lateralHalfExtent) => {
    const offset = new THREE.Vector2(
      position.x - segment.start.x,
      position.z - segment.start.z,
    );
    const alongSegment = offset.dot(direction);
    const lateralDistance = Math.abs(offset.dot(lateralDirection));
    const aheadDistance = segment.startDistance + alongSegment - mission.distance;
    if (alongSegment < -alongHalfExtent || alongSegment > segment.length + alongHalfExtent
      || lateralDistance > lateralHalfExtent + agvHalfWidth + 0.2
    || aheadDistance < 0.1
      || aheadDistance > obstacleSlowdownDistance) return;

    if (!closest || aheadDistance < closest.aheadDistance) {
      closest = { obstacle, segment, aheadDistance, alongHalfExtent };
    }
  };
  const considerVehicle = (obstacle, position, direction, halfWidth, halfLength) => {
    const lateral = new THREE.Vector2(-direction.y, direction.x);
    const alongHalfExtent = halfLength * Math.abs(direction.dot(segment.direction))
      + halfWidth * Math.abs(lateral.dot(segment.direction));
    const lateralHalfExtent = halfLength * Math.abs(direction.dot(lateralDirection))
      + halfWidth * Math.abs(lateral.dot(lateralDirection));
    considerObstacle(obstacle, position, alongHalfExtent, lateralHalfExtent);
  };

  for (const footprint of containerFootprints) {
    const footprintPosition = getFootprintPosition(footprint);
    if (!footprintPosition) continue;
    considerObstacle(
      footprint,
      footprintPosition,
      isAlongX ? footprint.halfX : footprint.halfZ,
      isAlongX ? footprint.halfZ : footprint.halfX,
    );
  }

  for (const obstacle of simulatedObstacles) {
    const obstaclePosition = obstacle.group.position;
    const obstacleDirection = new THREE.Vector2(obstacle.direction.x, obstacle.direction.z);
    const halfWidth = obstacle.kind === "pedestrian" ? 0.3 : 0.78;
    const halfLength = obstacle.kind === "pedestrian" ? 0.3 : 1.275;
    considerVehicle(obstacle, obstaclePosition, obstacleDirection, halfWidth, halfLength);
  }

  for (const otherAgv of agvs) {
    if (otherAgv === mission.agv || !otherAgv.mission || otherAgv.mission.done) continue;
    const heading = otherAgv.group.rotation.y;
    const obstacleDirection = new THREE.Vector2(Math.sin(heading), Math.cos(heading));
    const obstacleSpeed = otherAgv.mission.currentSpeed ?? 0;
    const obstacle = {
      isAgv: true,
      velocity: new THREE.Vector3(
        obstacleDirection.x * obstacleSpeed,
        0,
        obstacleDirection.y * obstacleSpeed,
      ),
    };
    const hasCargo = otherAgv.cargo?.visible;
    considerVehicle(
      obstacle,
      otherAgv.group.position,
      obstacleDirection,
      hasCargo ? 0.89 : 0.69,
      hasCargo ? 1.75 : 1.25,
    );
  }
  return closest;
}

function createSwerveAvoidanceRoute(mission, endDistance, lateral, returnToLane) {
  const startDistance = mission.distance;
  const totalSpan = Math.max(0.1, endDistance - startDistance);
  const changeLength = Math.min(3.4, totalSpan * (returnToLane ? 0.35 : 0.6));
  const smoothstep = (value) => {
    const clamped = THREE.MathUtils.clamp(value, 0, 1);
    return clamped * clamped * (3 - 2 * clamped);
  };
  const route = new THREE.Curve();
  route.getPoint = (t, target) => {
    const distance = THREE.MathUtils.lerp(startDistance, endDistance, t);
    let laneFactor;
    if (!returnToLane) {
      laneFactor = smoothstep((distance - startDistance) / changeLength);
    } else if (distance - startDistance < changeLength) {
      laneFactor = smoothstep((distance - startDistance) / changeLength);
    } else if (endDistance - distance < changeLength) {
      laneFactor = smoothstep((endDistance - distance) / changeLength);
    } else {
      laneFactor = 1;
    }
    const position = routePositionAtDistance(mission.route, mission.routeLength, distance)
      .addScaledVector(lateral, laneFactor);
    return target ? target.copy(position) : position;
  };
  return route;
}

function beginAgvAvoidance(mission, candidate) {
  const { obstacle, segment, aheadDistance } = candidate;
  const corridor = getRoadCorridor(segment);
  if (!corridor) return false;
  const current = routePositionAtDistance(mission.route, mission.routeLength, mission.distance);
  const currentLateral = corridor.axis === "x" ? current.x : current.z;
  const lanePair = getOppositeRoadLane(corridor, currentLateral);
  if (!lanePair) return false;
  const { currentLane, targetLane } = lanePair;

  const laneChangeOffset = targetLane - currentLane;
  const obstacleSpeedAlongRoute = obstacle.velocity
    ? obstacle.velocity.dot(segment.direction)
    : 0;
  const avoidanceSpeed = Math.max(
    mission.agv.speed * avoidanceSpeedFactor,
    Math.min(
      mission.agv.speed * maxAgvPassingSpeedFactor,
      Math.max(mission.agv.speed, obstacleSpeedAlongRoute + 3.5),
    ),
  );
  const relativeSpeed = avoidanceSpeed - obstacleSpeedAlongRoute;
  if (relativeSpeed <= 0.2) return false;

  const agvHalfLength = mission.agv.cargo?.visible ? 1.75 : 1.25;
  const clearance = candidate.alongHalfExtent + agvHalfLength + 2.2;
  const timeToPass = (aheadDistance + clearance) / relativeSpeed;
  const passDistance = Math.max(6, timeToPass * avoidanceSpeed + 2.5);
  const remainingInSegment = segment.endDistance - mission.distance;
  if (remainingInSegment < 4.5) return false;

  const lateral = corridor.axis === "x"
    ? new THREE.Vector3(laneChangeOffset, 0, 0)
    : new THREE.Vector3(0, 0, laneChangeOffset);

  const canReturnInSegment = passDistance + 1.5 <= remainingInSegment;
  const endDistance = canReturnInSegment
    ? mission.distance + passDistance
    : segment.endDistance;

  const detourRoute = createSwerveAvoidanceRoute(mission, endDistance, lateral, canReturnInSegment);
  const detourLength = detourRoute.getLength();
  if (!isLaneChangeClear(mission, detourRoute, detourLength, corridor, avoidanceSpeed)) {
    return false;
  }

  let continuationPoints = null;
  if (!canReturnInSegment) {
    const remainingRoutePoints = mission.routePoints.slice(segment.routePointIndex + 1);
    if (remainingRoutePoints.length) {
      continuationPoints = [
        routePositionAtDistance(mission.route, mission.routeLength, endDistance).add(lateral),
        ...remainingRoutePoints,
      ];
    }
  }

  mission.avoidance = {
    route: detourRoute,
    length: detourLength,
    distance: 0,
    resumeDistance: endDistance,
    speed: avoidanceSpeed,
    continuationPoints,
  };
  updateMissionRouteVisual(mission, mission.avoidance.route);
  return true;
}

function getPredictedAgvPosition(otherAgv, secondsAhead) {
  const mission = otherAgv.mission;
  if (!mission || secondsAhead <= 0 || !mission.currentSpeed) return otherAgv.group.position;
  const route = mission.avoidance?.route ?? mission.route;
  const distance = mission.avoidance?.distance ?? mission.distance;
  const routeLength = mission.avoidance?.length ?? mission.routeLength;
  return routePositionAtDistance(
    route,
    routeLength,
    Math.min(routeLength, distance + mission.currentSpeed * secondsAhead),
  );
}

function getPredictedObstaclePosition(obstacle, secondsAhead) {
  if (secondsAhead <= 0) return obstacle.group.position;
  const predictedDistance = obstacle.distance + obstacle.speed * secondsAhead;
  if (predictedDistance >= obstacle.length) return null;
  return obstacle.start.clone().addScaledVector(obstacle.direction, predictedDistance);
}

function isAgvPositionClear(mission, position, heading, secondsAhead = 0) {
  if (!isContainerPositionClear(mission, position, heading)) return false;

  const agvHasCargo = mission.agv.cargo?.visible;
  const agvHalfWidth = agvHasCargo ? 0.89 : 0.69;
  const agvHalfLength = agvHasCargo ? 1.75 : 1.25;
  const agvForward = new THREE.Vector2(Math.sin(heading), Math.cos(heading));
  const agvRight = new THREE.Vector2(Math.cos(heading), -Math.sin(heading));

  const isFootprintClear = (obstaclePosition, obstacleHeading, obstacleHalfWidth, obstacleHalfLength) => {
    const obstacleForward = new THREE.Vector2(Math.sin(obstacleHeading), Math.cos(obstacleHeading));
    const obstacleRight = new THREE.Vector2(Math.cos(obstacleHeading), -Math.sin(obstacleHeading));
    const offset = new THREE.Vector2(
      position.x - obstaclePosition.x,
      position.z - obstaclePosition.z,
    );
    const axes = [agvForward, agvRight, obstacleForward, obstacleRight];

    return axes.some((axis) => {
      const agvRadius = Math.abs(axis.dot(agvForward)) * agvHalfLength
        + Math.abs(axis.dot(agvRight)) * agvHalfWidth;
      const obstacleRadius = Math.abs(axis.dot(obstacleForward)) * obstacleHalfLength
        + Math.abs(axis.dot(obstacleRight)) * obstacleHalfWidth;
      return Math.abs(offset.dot(axis)) >= agvRadius + obstacleRadius + 0.2;
    });
  };

  return simulatedObstacles.every((obstacle) => {
    const obstaclePosition = getPredictedObstaclePosition(obstacle, secondsAhead);
    if (!obstaclePosition) return true;
    const obstacleHalfWidth = obstacle.kind === "pedestrian" ? 0.3 : 0.78;
    const obstacleHalfLength = obstacle.kind === "pedestrian" ? 0.3 : 1.275;
    const obstacleHeading = Math.atan2(obstacle.direction.x, obstacle.direction.z);
    return isFootprintClear(
      obstaclePosition,
      obstacleHeading,
      obstacleHalfWidth,
      obstacleHalfLength,
    );
  }) && agvs.every((otherAgv) => {
    if (otherAgv === mission.agv || !otherAgv.mission || otherAgv.mission.done) return true;
    const hasCargo = otherAgv.cargo?.visible;
    const obstaclePosition = getPredictedAgvPosition(otherAgv, secondsAhead);
    const obstacleMission = otherAgv.mission;
    const obstacleRoute = obstacleMission.avoidance?.route ?? obstacleMission.route;
    const obstacleDistance = obstacleMission.avoidance?.distance ?? obstacleMission.distance;
    const obstacleRouteLength = obstacleMission.avoidance?.length ?? obstacleMission.routeLength;
    const obstacleHeading = secondsAhead > 0 && obstacleMission.currentSpeed
      ? routeHeadingAtDistance(
        obstacleRoute,
        obstacleRouteLength,
        Math.min(
          obstacleRouteLength,
          obstacleDistance + obstacleMission.currentSpeed * secondsAhead,
        ),
      )
      : otherAgv.group.rotation.y;
    return isFootprintClear(
      obstaclePosition,
      obstacleHeading,
      hasCargo ? 0.89 : 0.69,
      hasCargo ? 1.75 : 1.25,
    );
  });
}

function positionAgvOnRoute(mission, route, distance, routeLength) {
  const position = routePositionAtDistance(route, routeLength, distance);
  const heading = routeHeadingAtDistance(route, routeLength, distance);
  if (!isAgvPositionClear(mission, position, heading)) return false;
  mission.agv.group.position.set(position.x, Math.sin(worldTime * 4 + mission.agv.index) * 0.015, position.z);
  if (distance < routeLength - 0.01) {
    mission.agv.group.rotation.y = heading;
  }
  return true;
}

function getObstacleAwareSpeed(mission, candidate) {
  if (!candidate) return mission.agv.speed;
  const agvHalfLength = mission.agv.cargo?.visible ? 1.75 : 1.25;
  const obstacleSpeed = candidate.obstacle.velocity
    ? candidate.obstacle.velocity.dot(candidate.segment.direction)
    : 0;
  const safeGap = Math.max(
    0,
    candidate.aheadDistance - candidate.alongHalfExtent - agvHalfLength - 1.4,
  );
  const targetSpeed = Math.max(
    0,
    obstacleSpeed + Math.sqrt(2 * obstacleBrakingDeceleration * safeGap),
  );
  return Math.min(mission.agv.speed, targetSpeed);
}

function getMissionRouteProgress(mission, distance) {
  const routeProgress = mission.routeLength ? distance / mission.routeLength : 1;
  return mission.routeProgressOffset + (1 - mission.routeProgressOffset) * routeProgress;
}

function routeAgv(mission, delta) {
  const obstacle = mission.avoidance ? null : findObstacleAhead(mission);
  if (!mission.avoidance) {
    if (obstacle && obstacle.aheadDistance <= obstacleAvoidanceDistance) {
      beginAgvAvoidance(mission, obstacle);
    }
  }

  if (mission.avoidance) {
    const avoidance = mission.avoidance;
    const speed = avoidance.speed ?? mission.agv.speed * avoidanceSpeedFactor;
    const nextDistance = Math.min(
      avoidance.length,
      avoidance.distance + speed * delta,
    );
    if (!positionAgvOnRoute(mission, avoidance.route, nextDistance, avoidance.length)) {
      mission.currentSpeed = 0;
      return getMissionRouteProgress(mission, mission.distance);
    }
    mission.currentSpeed = speed;
    avoidance.distance = nextDistance;
    if (avoidance.distance >= avoidance.length - 0.01) {
      mission.avoidance = null;
      if (avoidance.continuationPoints) {
        const progressOffset = mission.routeLength
          ? avoidance.resumeDistance / mission.routeLength
          : 1;
        const routeData = createRectilinearRoute(avoidance.continuationPoints);
        mission.route = routeData.route;
        mission.routePoints = routeData.routePoints;
        mission.routeSegments = routeData.segments;
        mission.routeLength = routeData.length;
        mission.distance = 0;
        mission.routeProgressOffset = Math.min(1, progressOffset);
      } else {
        mission.distance = avoidance.resumeDistance;
      }
      updateMissionRouteVisual(mission);
    }
    return getMissionRouteProgress(mission, mission.distance);
  }

  const speed = getObstacleAwareSpeed(mission, obstacle);
  const nextDistance = Math.min(
    mission.routeLength,
    mission.distance + speed * delta,
  );
  if (!positionAgvOnRoute(mission, mission.route, nextDistance, mission.routeLength)) {
    mission.currentSpeed = 0;
    return getMissionRouteProgress(mission, mission.distance);
  }
  mission.currentSpeed = speed;
  mission.distance = nextDistance;
  return getMissionRouteProgress(mission, mission.distance);
}

function createMovingObstacle(kind, start, end) {
  const group = new THREE.Group();
  const materials = [];
  const makeObstacleMaterial = (color, roughness = 0.82) => {
    const material = mat(color, roughness);
    materials.push(material);
    return material;
  };

  if (kind === "pedestrian") {
    const vest = makeObstacleMaterial(0xe4a844);
    const clothing = makeObstacleMaterial(0x263e48);
    const skin = makeObstacleMaterial(0xc89168);
    box(group, "obstacle-worker-body", [0, 1.02, 0], [0.52, 0.86, 0.38], vest);
    const head = new THREE.Mesh(sphereGeometry, skin);
    head.position.set(0, 1.62, 0);
    head.scale.set(0.25, 0.29, 0.25);
    group.add(head);
    for (const x of [-0.16, 0.16]) {
      box(group, "obstacle-worker-leg", [x, 0.36, 0], [0.15, 0.62, 0.18], clothing);
      box(group, "obstacle-worker-arm", [x * 2.2, 1.06, 0], [0.13, 0.55, 0.16], vest);
    }
  } else {
    const body = makeObstacleMaterial(0x557c91);
    const glass = makeObstacleMaterial(0xa6c8c3, 0.38);
    box(group, "obstacle-service-vehicle-body", [0, 0.56, 0], [1.55, 0.72, 2.55], body);
    box(group, "obstacle-service-vehicle-cab", [0, 1.02, 0.18], [1.38, 0.44, 1.06], glass);
    for (const x of [-0.78, 0.78]) {
      for (const z of [-0.82, 0.82]) {
        cylinder(group, "obstacle-service-vehicle-wheel", [x, 0.31, z], 0.27, 0.14, mats.tire, "x");
      }
    }
  }

  const direction = end.clone().sub(start).normalize();
  group.name = kind === "pedestrian" ? "Simulated pedestrian" : "Simulated service vehicle";
  group.position.copy(start);
  group.rotation.y = Math.atan2(direction.x, direction.z);
  scene.add(group);
  return {
    kind,
    group,
    materials,
    start: start.clone(),
    end: end.clone(),
    direction,
    velocity: direction.clone().multiplyScalar(kind === "pedestrian" ? 1.5 : 2.1),
    speed: kind === "pedestrian" ? 1.5 : 2.1,
    distance: 0,
    length: start.distanceTo(end),
  };
}

function spawnRandomObstacle() {
  if (simulatedObstacles.length >= maxSimulatedObstacles) return false;
  const candidates = missions.flatMap((mission) => {
    if (mission.done || !mission.agv.mission || !mission.routeSegments) return [];
    return mission.routeSegments.flatMap((segment) => {
      if (segment.length < 20 || segment.endDistance <= mission.distance + 18) return [];
      const startDistance = Math.max(segment.startDistance + 13, mission.distance + 13);
      const endDistance = segment.endDistance - 2;
      return startDistance < endDistance - 4 ? [{ mission, segment, startDistance, endDistance }] : [];
    });
  });

  let start;
  let end;
  if (candidates.length) {
    const candidate = candidates[Math.floor(Math.random() * candidates.length)];
    start = routePositionAtDistance(
      candidate.mission.route,
      candidate.mission.routeLength,
      candidate.startDistance,
    );
    end = routePositionAtDistance(
      candidate.mission.route,
      candidate.mission.routeLength,
      candidate.endDistance,
    );
  } else {
    const direction = Math.random() < 0.5 ? -1 : 1;
    const startZ = direction < 0 ? 23 : -5;
    const endZ = direction < 0 ? -5 : 23;
    const laneChoices = direction < 0
      ? [roadLanes.westSpineSouthbound, roadLanes.westSpineSouthboundPassing]
      : [roadLanes.westSpineNorthbound, roadLanes.westSpineNorthboundPassing];
    const laneX = laneChoices[Math.floor(Math.random() * laneChoices.length)];
    start = new THREE.Vector3(laneX, 0, startZ);
    end = new THREE.Vector3(laneX, 0, endZ);
  }

  if (simulatedObstacles.some((obstacle) => obstacle.group.position.distanceTo(start) < 1.8)) return false;
  const kind = Math.random() < 0.3 ? "pedestrian" : "vehicle";
  simulatedObstacles.push(createMovingObstacle(kind, start, end));
  return true;
}

function removeSimulatedObstacles() {
  for (const obstacle of simulatedObstacles) {
    scene.remove(obstacle.group);
    obstacle.materials.forEach((material) => material.dispose());
  }
  simulatedObstacles.length = 0;
}

function updateMovingObstacles(delta) {
  for (let index = simulatedObstacles.length - 1; index >= 0; index -= 1) {
    const obstacle = simulatedObstacles[index];
    obstacle.distance += obstacle.speed * delta;
    if (obstacle.distance >= obstacle.length) {
      scene.remove(obstacle.group);
      obstacle.materials.forEach((material) => material.dispose());
      simulatedObstacles.splice(index, 1);
      continue;
    }
    obstacle.group.position.copy(obstacle.start).addScaledVector(obstacle.direction, obstacle.distance);
  }
}

function destinationMarker(x, z) {
  const marker = new THREE.Group();
  const markerMaterial = new THREE.MeshStandardMaterial({ color: 0x71d2b7, emissive: 0x236e57, emissiveIntensity: 0.55, transparent: true, opacity: 0.72 });
  box(marker, "destination-marker-edge", [-1.15, 0, 0], [0.07, 0.035, 3.8], markerMaterial, false, false);
  box(marker, "destination-marker-edge", [1.15, 0, 0], [0.07, 0.035, 3.8], markerMaterial, false, false);
  box(marker, "destination-marker-edge", [0, 0, -1.87], [2.35, 0.035, 0.07], markerMaterial, false, false);
  box(marker, "destination-marker-edge", [0, 0, 1.87], [2.35, 0.035, 0.07], markerMaterial, false, false);
  marker.position.set(x, 0.1, z);
  scene.add(marker);
  return marker;
}

function getShortestRouteToCrane(agv, crane) {
  const cranePickup = new THREE.Vector3(crane.group.position.x, 0, -7.5);
  const shedRow = agv.shedExitZ === roadLanes.northAisleEastbound ? "north" : "shed";
  const points = createShortestRoadRoute(agv.shedPosition, cranePickup, shedRow, "transfer");
  const { length } = createRectilinearRoute(points);
  return { points, length };
}

function findBestAgvForCrane(crane) {
  const readyAgvs = agvs.filter((candidate) => !candidate.mission);
  if (!readyAgvs.length) return null;
  if (!crane) return { agv: readyAgvs[0], routeLength: 0 };
  let best = null;
  for (const agv of readyAgvs) {
    const { length } = getShortestRouteToCrane(agv, crane);
    if (!best || length < best.routeLength) {
      best = { agv, routeLength: length };
    }
  }
  return best;
}

let routePreviewMesh = null;
function clearRoutePreview() {
  if (!routePreviewMesh) return;
  scene.remove(routePreviewMesh);
  routePreviewMesh.geometry.dispose();
  routePreviewMesh.material.dispose();
  routePreviewMesh = null;
}

function updateRoutePreview(crane, lane) {
  clearRoutePreview();
  const best = findBestAgvForCrane(crane);
  if (!best || !crane) return null;
  const cranePickup = new THREE.Vector3(crane.group.position.x, 0, -7.5);
  const toCrane = getShortestRouteToCrane(best.agv, crane);
  const laneX = laneCenters[lane] ?? laneCenters[0];
  const delivery = new THREE.Vector3(laneX, 0, 21);
  const toLanePoints = createShortestRoadRoute(cranePickup, delivery, "transfer", "north");
  const toLane = createRectilinearRoute(toLanePoints);
  const combinedPoints = [...toCrane.points, ...toLanePoints.slice(1)];
  const combined = createRectilinearRoute(combinedPoints);
  const material = new THREE.MeshStandardMaterial({
    color: 0x66d8d0,
    emissive: 0x2ca89a,
    emissiveIntensity: 1.0,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  routePreviewMesh = new THREE.Mesh(
    new THREE.TubeGeometry(combined.route, 180, 0.08, 7, false),
    material,
  );
  routePreviewMesh.position.y = 0.14;
  routePreviewMesh.renderOrder = 1;
  routePreviewMesh.name = "shortest-route-preview";
  scene.add(routePreviewMesh);
  return {
    agv: best.agv,
    toCraneLength: toCrane.length,
    toLaneLength: toLane.length,
    totalLength: toCrane.length + toLane.length,
  };
}

function assignMission(containerId, craneId, lane) {
  const crane = cranes.find((candidate) => candidate.index === craneId && !candidate.busy);
  const best = findBestAgvForCrane(crane);
  const agv = best?.agv;
  if (!agv || !crane) return false;
  clearRoutePreview();
  const id = `JOB-${String(nextJobNumber++).padStart(4, "0")}`;
  const laneX = laneCenters[lane];
  const reservedSlots = missions.filter((mission) => mission.lane === lane && !mission.containerPlaced).length;
  const storageIndex = deliveredByLane[lane] + reservedSlots;
  const slot = storageIndex % 4;
  const slotOffset = [-2.7, -0.9, 0.9, 2.7][slot];
  const placeX = laneX + slotOffset;
  const agvX = placeX;
  const mission = {
    id,
    containerId,
    containerColor: crane.index - 1,
    agv,
    crane,
    lane,
    laneX,
    placeX,
    agvX,
    deliveryLevel: Math.floor(storageIndex / 4),
    destinationZ: 21,
    destinationMarker: destinationMarker(placeX, 21),
    phase: "to-crane",
    phaseElapsed: 0,
    progress: 0,
    currentSpeed: 0,
    status: "TO CRANE",
    done: false,
    containerPlaced: false,
  };
  crane.busy = true;
  crane.mission = mission;
  crane.sourceLoad.children[0].material = mats.container[mission.containerColor];
  crane.carriedContainer.children[0].material = mats.container[mission.containerColor];
  const cranePickup = new THREE.Vector3(crane.group.position.x, 0, -7.5);
  const shedRow = agv.shedExitZ === roadLanes.northAisleEastbound ? "north" : "shed";
  setMissionRoute(mission, "to-crane", createShortestRoadRoute(
    agv.shedPosition,
    cranePickup,
    shedRow,
    "transfer",
  ));
  agv.mission = mission;
  missions.push(mission);
  mission.status = "TO CRANE";
  renderOperationalUi();
  return true;
}

function finishCraneTransfer(mission) {
  mission.agv.cargo.visible = true;
  mission.agv.cargo.children[0].material = mats.container[mission.containerColor];
  mission.crane.carriedContainer.visible = false;
  mission.crane.sourceLoad.visible = true;
  mission.crane.lift.position.y = -0.7;
  mission.crane.trolley.position.set(0, 9.25, 7);
  mission.crane.busy = false;
  mission.crane.mission = null;
  mission.crane.containerId = `NTSU ${String(nextContainerNumber++).padStart(6, "0")}`;
  mission.crane.sourceLoad.name = `selectable-container-${mission.crane.containerId}`;
  const targetLabel = containerTargetLabels.find((target) => target.crane === mission.crane);
  if (targetLabel) {
    targetLabel.element.textContent = mission.crane.containerId;
    targetLabel.element.setAttribute("aria-label", `Select container ${mission.crane.containerId} at ${mission.crane.group.name}`);
  }
  const pickup = new THREE.Vector3(mission.crane.group.position.x, 0, -7.5);
  const delivery = new THREE.Vector3(mission.agvX, 0, mission.destinationZ);
  setMissionRoute(mission, "to-lane", createShortestRoadRoute(pickup, delivery, "transfer", "north"));
  mission.status = `TO LANE ${String(mission.lane + 1).padStart(2, "0")}`;
}

function completeDelivery(mission) {
  mission.agv.cargo.visible = false;
  const deliveredContainer = addContainer(mission.placeX, mission.destinationZ, mission.containerColor, mission.deliveryLevel);
  mission.deliveryFootprint = deliveredContainer.userData.containerFootprint;
  deliveredByLane[mission.lane] += 1;
  mission.containerPlaced = true;
  mission.destinationMarker.removeFromParent();
  mission.status = "DELIVERED";
  mission.phase = "return";
  const destination = new THREE.Vector3(mission.agvX, 0, mission.destinationZ);
  const shedRow = mission.agv.shedExitZ === roadLanes.northAisleEastbound ? "north" : "shed";
  setMissionRoute(mission, "return", createShortestRoadRoute(
    destination,
    mission.agv.shedPosition,
    "north",
    shedRow,
  ));
  mission.status = "RETURNING";
  renderOperationalUi();
}

function updateMission(mission, delta) {
  mission.phaseElapsed += delta;
  if (mission.phase === "to-crane" || mission.phase === "to-lane" || mission.phase === "return") {
    mission.progress = routeAgv(mission, delta);
    if (mission.progress < 1) return;
    mission.currentSpeed = 0;
    if (mission.phase === "to-crane") {
      mission.phase = "pickup";
      mission.phaseElapsed = 0;
      mission.progress = 0;
      mission.status = "CRANE PICKUP";
      mission.crane.sourceLoad.visible = true;
      renderOperationalUi();
    } else if (mission.phase === "to-lane") {
      mission.phase = "unload";
      mission.phaseElapsed = 0;
      mission.progress = 0.96;
      mission.status = "UNLOADING";
      renderOperationalUi();
    } else {
      mission.agv.mission = null;
      mission.agv.group.position.copy(mission.agv.shedPosition);
      mission.agv.group.rotation.y = Math.PI;
      if (mission.crane.mission === mission) {
        mission.crane.busy = false;
        mission.crane.mission = null;
        mission.crane.trolley.position.set(0, 9.25, 7);
        mission.crane.lift.position.y = -0.7;
      }
      mission.done = true;
      mission.progress = 1;
      mission.status = "DELIVERED";
      scene.remove(mission.routeVisual);
      mission.routeVisual.geometry.dispose();
      mission.routeVisual.material.dispose();
      mission.routeVisual = null;
      document.getElementById("moves-value").textContent =
        (1284 + missions.filter((item) => item.done).length).toLocaleString("en-US");
      renderOperationalUi();
    }
    return;
  }

  mission.currentSpeed = 0;
  const crane = mission.crane;
  if (mission.phase === "pickup") {
    const elapsed = mission.phaseElapsed;
    const lowerToSource = Math.min(1, elapsed / 1.8);
    const liftToSafe = Math.min(1, Math.max(0, (elapsed - 1.8) / 1.5));
    const trolleyToAgv = Math.min(1, Math.max(0, (elapsed - 3.3) / 1.8));
    const lowerToAgv = Math.min(1, Math.max(0, (elapsed - 5.1) / 1.4));
    crane.sourceLoad.visible = elapsed < 1.8;
    crane.trolley.position.set(
      0,
      9.25,
      THREE.MathUtils.lerp(2, 8, THREE.MathUtils.smoothstep(trolleyToAgv, 0, 1)),
    );
    crane.lift.position.y = elapsed < 1.8
      ? THREE.MathUtils.lerp(-0.65, -2.5, THREE.MathUtils.smoothstep(lowerToSource, 0, 1))
      : elapsed < 3.3
        ? THREE.MathUtils.lerp(-2.5, -0.65, THREE.MathUtils.smoothstep(liftToSafe, 0, 1))
        : elapsed < 5.1
          ? -0.65
          : THREE.MathUtils.lerp(-0.65, -1.78, THREE.MathUtils.smoothstep(lowerToAgv, 0, 1));
    crane.carriedContainer.visible = elapsed >= 1.8 && elapsed < 6.5;
    mission.progress = Math.min(1, elapsed / 6.5);
    if (elapsed >= 6.5) finishCraneTransfer(mission);
    return;
  }

  if (mission.phase === "unload") {
    mission.progress = Math.min(1, 0.96 + mission.phaseElapsed * 0.02);
    if (mission.phaseElapsed >= 2.2) completeDelivery(mission);
  }
}

function updateSize() {
  const width = Math.max(1, mount.clientWidth);
  const height = Math.max(1, mount.clientHeight);
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}
const resizeObserver = new ResizeObserver(updateSize);
resizeObserver.observe(containerRoot);
updateSize();
const sceneLabels = [...containerRoot.querySelectorAll(".scene-label")].map((element) => ({
  element,
  position: new THREE.Vector3(...element.dataset.anchor.split(",").map(Number)),
}));
laneCenters.forEach((x, index) => {
  const label = document.createElement("span");
  label.className = "scene-label label-lane";
  label.textContent = `LANE ${String(index + 1).padStart(2, "0")}`;
  document.getElementById("lane-labels").appendChild(label);
  sceneLabels.push({ element: label, position: new THREE.Vector3(x, 0.6, 18.2) });
});
yardBlocks.forEach((yard, index) => {
  const label = document.createElement("span");
  label.className = "scene-label label-lane";
  label.textContent = `YARD ${String(index + 1).padStart(2, "0")}`;
  document.getElementById("lane-labels").appendChild(label);
  sceneLabels.push({ element: label, position: new THREE.Vector3(yard.center, 0.75, 0) });
});
const roadLaneLabels = [
  [roadLanes.westSpineNorthboundPassing, 0.28, 4],
  [roadLanes.westSpineNorthbound, 0.28, 4],
  [roadLanes.westSpineSouthbound, 0.28, 4],
  [roadLanes.westSpineSouthboundPassing, 0.28, 4],
  [39, 0.28, roadLanes.transferEastboundPassing],
  [39, 0.28, roadLanes.transferEastbound],
  [39, 0.28, roadLanes.transferWestbound],
  [39, 0.28, roadLanes.transferWestboundPassing],
  [39, 0.28, roadLanes.northAisleEastboundPassing],
  [39, 0.28, roadLanes.northAisleEastbound],
  [39, 0.28, roadLanes.northAisleWestbound],
  [39, 0.28, roadLanes.northAisleWestboundPassing],
  [39, 0.28, roadLanes.shedRoadEastboundPassing],
  [39, 0.28, roadLanes.shedRoadEastbound],
  [39, 0.28, roadLanes.shedRoadWestbound],
  [39, 0.28, roadLanes.shedRoadWestboundPassing],
];
roadLaneLabels.forEach(([x, y, z], index) => {
  const label = document.createElement("span");
  label.className = "scene-label label-road-lane";
  label.textContent = `ROAD ${index % 4 + 1}`;
  document.getElementById("lane-labels").appendChild(label);
  sceneLabels.push({ element: label, position: new THREE.Vector3(x, y, z) });
});

function animate(timestamp) {
  requestAnimationFrame(animate);
  const delta = previousTime ? Math.min((timestamp - previousTime) / 1000, 0.05) : 0;
  previousTime = timestamp;
  if (simulationRunning) {
    const scaledDelta = delta * simSpeed;
    worldTime += scaledDelta;
    if (obstacleSimulationEnabled) {
      updateMovingObstacles(scaledDelta);
      obstacleSpawnTimer += scaledDelta;
      if (obstacleSpawnTimer >= obstacleSpawnInterval) {
        spawnRandomObstacle();
        obstacleSpawnTimer = 0;
        obstacleSpawnInterval = 0.8 + Math.random() * 0.5;
      }
    }
    missions.filter((mission) => !mission.done).forEach((mission) => updateMission(mission, scaledDelta));
    harborRipples.forEach((ripple) => {
      ripple.mesh.position.x = ripple.baseX + Math.sin(worldTime * 1.1 + ripple.phase) * 0.45;
    });
    const beaconPulse = 0.7 + 0.7 * Math.sin(worldTime * 3.2);
    harborBeacons.forEach((beacon) => {
      beacon.material.emissiveIntensity = beaconPulse;
    });
    yardCranes.forEach((yc) => {
      yc.group.position.z = yc.baseZ + Math.sin(worldTime * yc.speed + yc.phase) * yc.range;
      yc.trolley.position.x = Math.cos(worldTime * yc.speed * 1.4 + yc.phase) * (yc.span * 0.34);
    });
  }
  shedBayIndicators.forEach((led, idx) => {
    const busy = Boolean(agvs[idx]?.mission);
    led.material.color.setHex(busy ? 0xf0bf70 : 0x65d8b0);
  });
  if (followedMission) {
    if (followedMission.done) {
      stopFollowingMission();
      renderOperationalUi();
    } else {
      const agvPosition = followedMission.agv.group.position;
      const cameraTarget = new THREE.Vector3(agvPosition.x, 0.65, agvPosition.z);
      const followBlend = 1 - Math.exp(-3 * delta);
      controls.target.lerp(cameraTarget, followBlend);
      camera.position.lerp(cameraTarget.clone().add(followCameraOffset), followBlend);
    }
  }
  controls.update();
  if (worldTime - lastUiRefreshTime >= 0.4) {
    lastUiRefreshTime = worldTime;
    renderOperationalUi();
  }
  if (grid) grid.visible = gridVisible;
  const sceneWidth = mount.clientWidth;
  const sceneHeight = mount.clientHeight;
  sceneLabels.forEach(({ element, position }) => {
    const projected = position.clone().project(camera);
    const visible = projected.z >= -1 && projected.z <= 1
      && Math.abs(projected.x) <= 1.1 && Math.abs(projected.y) <= 1.1;
    element.hidden = !visible;
    if (visible) {
      element.style.left = `${(projected.x * 0.5 + 0.5) * sceneWidth}px`;
      element.style.top = `${(-projected.y * 0.5 + 0.5) * sceneHeight}px`;
    }
  });
  containerTargetLabels.forEach(({ crane, element, position }) => {
    const projected = position.clone().project(camera);
    const visible = containerPickMode && !crane.busy && crane.sourceLoad.visible
      && projected.z >= -1 && projected.z <= 1
      && Math.abs(projected.x) <= 1 && Math.abs(projected.y) <= 1;
    element.hidden = !visible;
    if (visible) {
      element.style.left = `${(projected.x * 0.5 + 0.5) * sceneWidth}px`;
      element.style.top = `${(-projected.y * 0.5 + 0.5) * sceneHeight}px`;
    }
  });
  renderer.render(scene, camera);
}
requestAnimationFrame(animate);

const loading = document.getElementById("scene-loading");
window.setTimeout(() => loading.classList.add("loaded"), 650);

document.getElementById("pause-button").addEventListener("click", (event) => {
  simulationRunning = !simulationRunning;
  document.getElementById("pause-label").textContent = simulationRunning ? "Pause simulation" : "Resume simulation";
  event.currentTarget.querySelector(".pause-icon").textContent = simulationRunning ? "Ⅱ" : "▶";
  event.currentTarget.classList.toggle("is-paused", !simulationRunning);
});

document.getElementById("obstacle-toggle").addEventListener("click", (event) => {
  obstacleSimulationEnabled = !obstacleSimulationEnabled;
  event.currentTarget.setAttribute("aria-pressed", String(obstacleSimulationEnabled));
  document.getElementById("obstacle-toggle-label").textContent =
    obstacleSimulationEnabled ? "Obstacles: ON" : "Simulate obstacles";
  if (obstacleSimulationEnabled) {
    obstacleSpawnTimer = 0;
    obstacleSpawnInterval = 0.8 + Math.random() * 0.5;
    spawnRandomObstacle();
  } else {
    removeSimulatedObstacles();
  }
});

document.getElementById("layers-button").addEventListener("click", (event) => {
  gridVisible = !gridVisible;
  event.currentTarget.classList.toggle("is-active", !gridVisible);
});

document.getElementById("focus-button").addEventListener("click", () => {
  stopFollowingMission();
  camera.position.copy(cameraPositions.orbit);
  controls.target.set(0, 1.3, -1.7);
  controls.update();
  renderOperationalUi();
});

document.querySelectorAll(".view-button").forEach((button) => {
  button.addEventListener("click", () => {
    stopFollowingMission();
    document.querySelectorAll(".view-button").forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    camera.position.copy(cameraPositions[button.dataset.view]);
    controls.target.set(0, 1.3, -1.7);
    controls.update();
    renderOperationalUi();
  });
});

document.getElementById("road-labels-button").addEventListener("click", (event) => {
  const shown = containerRoot.classList.toggle("show-road-labels");
  event.currentTarget.setAttribute("aria-pressed", String(shown));
});

document.getElementById("speed-button").addEventListener("click", (event) => {
  const speeds = [1, 2, 4];
  const index = speeds.indexOf(simSpeed);
  simSpeed = speeds[(index + 1) % speeds.length];
  event.currentTarget.innerHTML = `${simSpeed}× <svg viewBox="0 0 12 12" fill="none"><path d="m3 4.5 3 3 3-3"/></svg>`;
});

document.getElementById("fullscreen-button").addEventListener("click", async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.getElementById("terminal-card").requestFullscreen();
  } catch (error) {
    console.error("Could not toggle terminal fullscreen.", error);
  } finally {
    window.setTimeout(updateSize, 100);
  }
});

document.getElementById("export-button").addEventListener("click", () => {
  const craneSummary = cranes
    .map((crane) => `${crane.group.name} ${crane.busy ? "Working" : "Ready"}`)
    .join("; ");
  const report = [
    "NORTHSTAR TERMINAL — DAILY OPERATIONS SNAPSHOT",
    new Date().toLocaleString(),
    "",
    `Moves today: ${document.getElementById("moves-value").textContent}`,
    `Fleet utilization: ${document.getElementById("util-value").textContent}%`,
    `Active equipment: ${document.getElementById("active-value").textContent}/10 units`,
    "System health: Healthy",
    `Crane status: ${craneSummary}`,
    `AGV fleet: ${agvs.filter((agv) => agv.mission).length} working; ${agvs.filter((agv) => !agv.mission).length} ready in the shed`,
  ].join("\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([report], { type: "text/plain" }));
  link.download = `northstar-terminal-report-${new Date().toISOString().slice(0, 10)}.txt`;
  link.click();
  URL.revokeObjectURL(link.href);
});

document.getElementById("view-fleet-button").addEventListener("click", () => {
  stopFollowingMission();
  const firstAgv = agvs.find((agv) => agv.mission) ?? agvs[0];
  const position = firstAgv.group.position.clone();
  controls.target.set(position.x, 0.5, position.z);
  camera.position.set(position.x + 23, 18, position.z + 30);
  controls.update();
  renderOperationalUi();
  window.setTimeout(() => document.getElementById("fleet-panel").scrollIntoView({ behavior: "smooth", block: "nearest" }), 180);
});

document.addEventListener("fullscreenchange", updateSize);

const clock = document.getElementById("clock");
function updateClock() {
  clock.textContent = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Amsterdam",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(new Date());
}
updateClock();
window.setInterval(updateClock, 1000);

const fleetList = document.getElementById("fleet-list");
const jobsList = document.getElementById("jobs-list");
const taskDialog = document.getElementById("task-dialog");
const taskForm = document.getElementById("task-form");
const taskLaneSelect = document.getElementById("task-lane");
laneCenters.forEach((_, index) => {
  const option = document.createElement("option");
  option.value = String(index);
  option.textContent = `Lane ${String(index + 1).padStart(2, "0")}`;
  taskLaneSelect.appendChild(option);
});

function selectCraneContainer(crane) {
  if (crane.busy || !crane.sourceLoad.visible) return;
  selectedCrane = crane;
  containerPickMode = false;
  containerPickMessage = "";
  renderer.domElement.style.cursor = "grab";
  openDispatchDialog();
}

function renderOperationalUi() {
  const readyAgvs = agvs.filter((agv) => !agv.mission);
  const activeAgvs = agvs.length - readyAgvs.length;
  const activeJobs = missions.filter((mission) => !mission.done);
  fleetList.replaceChildren();
  agvs.forEach((agv) => {
    const mission = agv.mission;
    const progress = mission ? Math.round(mission.progress * 100) : 0;
    const isFollowed = Boolean(mission && followedMission === mission);
    const row = document.createElement("div");
    row.className = `fleet-row${mission ? " is-active" : ""}${isFollowed ? " is-followed" : ""}`;
    row.innerHTML = `<span class="fleet-vehicle-icon"><svg viewBox="0 0 20 20" fill="none"><path d="M3 13.5h14M4.5 13.5V8l2-2h7l2 2v5.5M7 6V4h6v2M5.5 15.5a1 1 0 1 0 0-2 1 1 0 0 0 0 2Zm9 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z"/></svg></span><span class="fleet-vehicle-info"><strong>AGV-${String(agv.index).padStart(2, "0")}</strong><small>${mission ? mission.status : `Shed bay ${String(agv.index).padStart(2, "0")}`}</small></span><span class="fleet-task-info"><span>${mission ? `${mission.id} · ${mission.containerId}` : "Ready for dispatch"}</span><small>${mission ? `STS-0${mission.crane.index} → Lane ${String(mission.lane + 1).padStart(2, "0")}` : "Autonomous · battery 82%"}</small></span><span class="fleet-progress"><i style="--progress:${progress}%"></i>${mission ? `${progress}%` : "READY"}</span>`;
    if (mission) {
      row.title = isFollowed ? "Stop following this AGV" : `Follow ${agv.group.name}`;
      row.addEventListener("click", () => {
        if (followedMission === mission) {
          stopFollowingMission();
        } else {
          followedMission = mission;
          followDampingWasEnabled = controls.enableDamping;
          controls.enableDamping = false;
        }
        renderOperationalUi();
      });
    }
    fleetList.appendChild(row);
  });

  document.getElementById("fleet-active-count").textContent = String(activeAgvs).padStart(2, "0");
  document.getElementById("fleet-ready-count").textContent = String(readyAgvs.length);
  document.getElementById("fleet-working-number").textContent = String(activeAgvs).padStart(2, "0");
  document.getElementById("fleet-standby-number").textContent = String(readyAgvs.length).padStart(2, "0");
  document.getElementById("fleet-charging-number").textContent = "00";
  document.getElementById("jobs-active-count").textContent = String(activeJobs.length);
  document.getElementById("active-value").textContent = String(2 + activeAgvs);
  document.getElementById("util-value").textContent = String(Math.round((activeAgvs / agvs.length) * 100));
  document.getElementById("mission-banner").hidden = activeJobs.length === 0;
  const followButton = document.getElementById("follow-agv-button");
  followButton.hidden = activeJobs.length === 0;
  if (activeJobs.length) {
    const latest = activeJobs[activeJobs.length - 1];
    document.getElementById("mission-banner-text").textContent =
      `${latest.agv.group.name} · ${latest.id} · ${latest.status}`;
    const isFollowing = followedMission === latest;
    followButton.textContent = `${isFollowing ? "● Following" : "◎ Follow"} ${latest.agv.group.name}`;
    followButton.classList.toggle("is-following", isFollowing);
    followButton.setAttribute("aria-label", `${isFollowing ? "Stop following" : "Follow"} ${latest.agv.group.name}`);
    followButton.title = isFollowing ? "Stop following this AGV" : `Follow ${latest.agv.group.name}`;
  } else {
    followButton.classList.remove("is-following");
  }
  cranes.forEach((crane) => {
    document.getElementById(`crane-${crane.index}-state`).textContent = crane.busy ? "WORKING" : "READY";
  });
  const navJobs = document.querySelector('a[href="#tasks-panel"] .nav-count');
  navJobs.textContent = String(activeJobs.length).padStart(2, "0");
  jobsList.replaceChildren();
  const recentMissions = missions.slice(-4).reverse();
  if (recentMissions.length === 0) {
    const empty = document.createElement("div");
    empty.className = "jobs-empty";
    empty.innerHTML = "<strong>No tasks dispatched yet</strong>Assign a move to send an AGV from the shed to a quay crane.";
    jobsList.appendChild(empty);
  } else {
    recentMissions.forEach((mission, index) => {
      const row = document.createElement("div");
      row.className = "job-row";
      const statusClass = mission.status === "DELIVERED" ? "done" : mission.status.startsWith("TO ") ? "queued" : "loading";
      row.innerHTML = `<span class="job-number">${String(recentMissions.length - index).padStart(2, "0")}</span><span class="job-info"><strong>${mission.id} · ${mission.containerId}</strong><small>${mission.agv.group.name} · STS-0${mission.crane.index} → Lane ${String(mission.lane + 1).padStart(2, "0")}</small></span><span class="job-status ${statusClass}">${mission.status}</span>`;
      jobsList.appendChild(row);
    });
  }
  const dispatchButton = document.getElementById("assign-task-button");
  dispatchButton.disabled = readyAgvs.length === 0 || cranes.every((crane) => crane.busy);
  document.getElementById("container-pick-banner").hidden = !containerPickMode && !containerPickMessage;
  document.querySelector("#container-pick-banner span:nth-child(2)").textContent =
    containerPickMessage || "Click a highlighted container under an available crane";
  cranes.forEach((crane) => {
    const marker = crane.containerPickMarker;
    const isAvailable = !crane.busy && crane.sourceLoad.visible;
    marker.visible = isAvailable;
    marker.children.forEach((edge) => {
      edge.material.opacity = containerPickMode ? 0.96 : 0.5;
      edge.material.emissiveIntensity = containerPickMode ? 1.4 : 0.55;
    });
  });
  document.getElementById("confirm-task").disabled =
    !selectedCrane || selectedCrane.busy || readyAgvs.length === 0;
}

function refreshDispatchDialog() {
  const lane = Number(taskLaneSelect.value || (missions.length % laneCenters.length));
  taskLaneSelect.value = String(lane);
  const preview = updateRoutePreview(selectedCrane, lane);
  const readyAgv = preview?.agv ?? agvs.find((agv) => !agv.mission);
  const confirmButton = document.getElementById("confirm-task");
  document.getElementById("next-agv-label").textContent = readyAgv
    ? `${readyAgv.group.name} · Shed bay ${String(readyAgv.index).padStart(2, "0")}${preview ? ` · ${Math.round(preview.totalLength)}m shortest route` : ""}`
    : "No AGVs available";
  document.getElementById("task-container-label").textContent = selectedCrane?.containerId ?? "Select a crane container";
  document.getElementById("task-crane-label").textContent = selectedCrane?.group.name ?? "No crane selected";
  document.getElementById("dispatch-error").hidden = true;
  renderOperationalUi();
  confirmButton.disabled = !selectedCrane || selectedCrane.busy || !readyAgv;
}

taskLaneSelect.addEventListener("change", () => {
  if (!taskDialog.open || !selectedCrane) return;
  const preview = updateRoutePreview(selectedCrane, Number(taskLaneSelect.value));
  if (preview) {
    document.getElementById("next-agv-label").textContent =
      `${preview.agv.group.name} · Shed bay ${String(preview.agv.index).padStart(2, "0")} · ${Math.round(preview.totalLength)}m shortest route`;
  }
});

function startContainerPick() {
  const hasAvailableCrane = cranes.some((crane) => !crane.busy && crane.sourceLoad.visible);
  const hasAvailableAgv = agvs.some((agv) => !agv.mission);
  containerPickMode = hasAvailableCrane && hasAvailableAgv;
  containerPickMessage = containerPickMode ? "" : "No available AGV or crane; wait for a current task to finish";
  document.getElementById("container-pick-banner").hidden = false;
  renderer.domElement.style.cursor = containerPickMode ? "crosshair" : "grab";
  renderOperationalUi();
}

function openDispatchDialog() {
  if (!selectedCrane) {
    startContainerPick();
    return;
  }
  containerPickMode = false;
  refreshDispatchDialog();
  if (!taskDialog.open) taskDialog.showModal();
}

document.getElementById("assign-task-button").addEventListener("click", openDispatchDialog);
document.getElementById("all-jobs-button").addEventListener("click", openDispatchDialog);
document.getElementById("cancel-container-pick").addEventListener("click", () => {
  containerPickMode = false;
  containerPickMessage = "";
  renderer.domElement.style.cursor = "grab";
  renderOperationalUi();
});
document.getElementById("follow-agv-button").addEventListener("click", () => {
  const activeJobs = missions.filter((mission) => !mission.done);
  const latest = activeJobs[activeJobs.length - 1];
  if (!latest) return;
  if (followedMission === latest) {
    stopFollowingMission();
  } else {
    followedMission = latest;
    followDampingWasEnabled = controls.enableDamping;
    controls.enableDamping = false;
  }
  renderOperationalUi();
});
document.getElementById("close-task-dialog").addEventListener("click", () => taskDialog.close());
document.getElementById("cancel-task").addEventListener("click", () => taskDialog.close());
taskDialog.addEventListener("close", () => {
  selectedCrane = null;
  clearRoutePreview();
  document.getElementById("dispatch-error").hidden = true;
  renderOperationalUi();
});
taskDialog.addEventListener("click", (event) => {
  if (event.target === taskDialog) taskDialog.close();
});
taskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const error = document.getElementById("dispatch-error");
  const lane = Number(taskLaneSelect.value);
  if (!selectedCrane || selectedCrane.busy) {
    error.textContent = "That crane is no longer available. Select another highlighted container.";
    error.hidden = false;
    taskDialog.close();
    startContainerPick();
    return;
  }
  if (!Number.isInteger(lane) || lane < 0 || lane >= laneCenters.length) {
    error.textContent = "Choose a valid delivery lane.";
    error.hidden = false;
    return;
  }
  if (!assignMission(selectedCrane.containerId, selectedCrane.index, lane)) {
    error.textContent = "Could not dispatch this move. Check AGV and crane availability.";
    error.hidden = false;
    return;
  }
  containerPickMode = false;
  containerPickMessage = "";
  taskDialog.close();
  document.getElementById("fleet-panel").scrollIntoView({ behavior: "smooth", block: "nearest" });
});
document.getElementById("all-jobs-button").setAttribute("type", "button");
renderOperationalUi();

const chart = document.getElementById("throughput-chart");
const hourlyMoves = [24, 33, 42, 37, 49, 56, 45, 61, 58, 69, 55, 76, 62, 83, 73, 67, 87, 72, 95, 79, 91, 77, 100, 84, 73, 91, 80, 68, 82, 72, 62, 79, 54, 68, 58, 72, 47, 61, 49, 66, 43, 53, 38, 49];
hourlyMoves.forEach((height) => {
  const bar = document.createElement("i");
  bar.style.height = `${height}%`;
  chart.appendChild(bar);
});

const activity = [
  { icon: "↗", title: "STS-01", text: "completed container pickup", time: "2 min ago" },
  { icon: "⌁", title: "AGV-03", text: "arrived at transfer lane 02", time: "6 min ago" },
  { icon: "↗", title: "STS-02", text: "started unloading vessel", time: "11 min ago" },
];
const activityFeed = document.getElementById("activity-feed");
activity.forEach((item) => {
  const row = document.createElement("div");
  row.className = "activity-item";
  row.innerHTML = `<span class="activity-icon">${item.icon}</span><span class="activity-copy"><strong>${item.title}</strong> ${item.text}<time>${item.time}</time></span>`;
  activityFeed.appendChild(row);
});
