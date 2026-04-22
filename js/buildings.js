// buildings.js — Procedural generator for Downtown Dallas
// Produces THREE.Mesh/Group per building with userData for picking

window.CityBuildings = (function () {
  const THREE = window.THREE;

  // Category → palette (clean white/minimal with subtle tints)
  const PALETTE = {
    tower:            { base: 0xf8f6f0, roof: 0xd5d0c3 },
    midrise:          { base: 0xf4f1ea, roof: 0xc9c3b4 },
    historic:         { base: 0xe8ddc8, roof: 0x9c8a6e }, // warm terra cotta
    civic:            { base: 0xeae6da, roof: 0xb8b0a0 },
    cultural:         { base: 0xf0ebde, roof: 0xa89f8a },
    residential:      { base: 0xf2eee4, roof: 0xc6beac },
    park:             { base: 0xc8d4b4, roof: 0xb4c29c }, // green
    proposed:         { base: 0xc9d9e8, roof: 0xa8bfd2 }, // blue tint
    underconstruction:{ base: 0xe6d6a8, roof: 0xc7b278 }, // yellow tint
  };

  // Window/accent materials — shared for perf
  const winMat = new THREE.MeshStandardMaterial({
    color: 0x8a9cb0, roughness: 0.4, metalness: 0.1,
    transparent: true, opacity: 0.55,
  });

  function shapeBuilding(b) {
    const group = new THREE.Group();
    const fp = b.footprint;
    const cat = b.category || 'midrise';
    const pal = PALETTE[cat] || PALETTE.midrise;
    const baseMat = new THREE.MeshStandardMaterial({
      color: pal.base,
      roughness: 0.82,
      metalness: 0.02,
    });
    const roofMat = new THREE.MeshStandardMaterial({
      color: pal.roof,
      roughness: 0.7,
      metalness: 0.05,
    });

    // Dim proposed / under-construction
    if (b.phase && b.phase.status === 'proposed') {
      baseMat.transparent = true; baseMat.opacity = 0.55;
    }

    const h = b.height || 30;
    const w = fp.w;
    const d = fp.d;

    // Shape-specific geometry
    const shape = b.shape || 'box';

    if (shape === 'ball') {
      // Reunion Tower — shaft + sphere
      const shaftH = h * 0.78;
      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(3.5, 4.5, shaftH, 12),
        baseMat
      );
      shaft.position.y = shaftH / 2;
      shaft.castShadow = true; shaft.receiveShadow = true;
      group.add(shaft);

      const ballR = w * 0.42;
      const ball = new THREE.Mesh(
        new THREE.IcosahedronGeometry(ballR, 2),
        new THREE.MeshStandardMaterial({ color: 0xf5f2ea, roughness: 0.5, metalness: 0.2 })
      );
      ball.position.y = shaftH + ballR * 0.9;
      ball.castShadow = true;
      group.add(ball);
    } else if (shape === 'park') {
      // Klyde Warren / Pioneer — low green slab + trees
      const slab = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.6, d),
        new THREE.MeshStandardMaterial({ color: 0xb8c99a, roughness: 1 })
      );
      slab.position.y = 0.3;
      slab.receiveShadow = true;
      group.add(slab);
      // Trees
      const treeCount = Math.floor(w * d / 800);
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b5a46, roughness: 1 });
      const foliageMat = new THREE.MeshStandardMaterial({ color: 0x93a877, roughness: 0.9 });
      for (let i = 0; i < treeCount; i++) {
        const tx = (Math.random() - 0.5) * (w - 8);
        const tz = (Math.random() - 0.5) * (d - 8);
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 3), trunkMat);
        trunk.position.set(tx, 2, tz);
        const foliage = new THREE.Mesh(new THREE.IcosahedronGeometry(2.2 + Math.random() * 1, 0), foliageMat);
        foliage.position.set(tx, 5, tz);
        foliage.castShadow = true;
        group.add(trunk, foliage);
      }
    } else if (shape === 'inverted') {
      // Dallas City Hall — inverted pyramid-ish
      const geom = new THREE.CylinderGeometry(w * 0.6, w * 0.35, h, 4, 1, false);
      geom.rotateY(Math.PI / 4);
      const m = new THREE.Mesh(geom, baseMat);
      m.position.y = h / 2;
      m.scale.z = d / w;
      m.castShadow = true; m.receiveShadow = true;
      group.add(m);
    } else if (shape === 'drum') {
      // Winspear — cylindrical
      const r = Math.min(w, d) * 0.45;
      const drum = new THREE.Mesh(
        new THREE.CylinderGeometry(r, r, h, 28),
        new THREE.MeshStandardMaterial({ color: 0xc04838, roughness: 0.6 })
      );
      drum.position.y = h / 2;
      drum.castShadow = true;
      group.add(drum);
      // Canopy
      const canopy = new THREE.Mesh(
        new THREE.BoxGeometry(w * 1.1, 0.5, d * 1.1),
        new THREE.MeshStandardMaterial({ color: 0x3a3a3a, roughness: 0.7 })
      );
      canopy.position.y = h + 1;
      canopy.castShadow = true;
      group.add(canopy);
    } else if (shape === 'cylinder') {
      const r = Math.min(w, d) * 0.5;
      const m = new THREE.Mesh(
        new THREE.CylinderGeometry(r * 0.95, r, h, 24),
        baseMat
      );
      m.position.y = h / 2;
      m.castShadow = true; m.receiveShadow = true;
      group.add(m);
    } else if (shape === 'diamond') {
      // Renaissance — box with X crown
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), baseMat);
      m.position.y = h / 2;
      m.castShadow = true; m.receiveShadow = true;
      group.add(m);
      // Crown
      const crown = new THREE.Mesh(
        new THREE.BoxGeometry(w * 1.05, h * 0.15, d * 1.05),
        new THREE.MeshStandardMaterial({ color: 0xf5f2ea, roughness: 0.3, emissive: 0x1a1a22 })
      );
      crown.position.y = h + h * 0.075;
      group.add(crown);
    } else if (shape === 'chamfered') {
      // Bank of America, JP Morgan — chamfered box
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.92, d), baseMat);
      m.position.y = h * 0.46;
      m.castShadow = true; m.receiveShadow = true;
      group.add(m);
      // Setback top
      const top = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.72, h * 0.08, d * 0.72),
        roofMat
      );
      top.position.y = h * 0.96;
      top.castShadow = true;
      group.add(top);
    } else if (shape === 'stepped') {
      // Comerica — stepped silhouette
      const step1 = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.7, d), baseMat);
      step1.position.y = h * 0.35;
      step1.castShadow = true; step1.receiveShadow = true;
      group.add(step1);
      const step2 = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.78, h * 0.2, d * 0.78),
        baseMat
      );
      step2.position.y = h * 0.8;
      step2.castShadow = true;
      group.add(step2);
      const crown = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.55, h * 0.1, d * 0.55),
        roofMat
      );
      crown.position.y = h * 0.95;
      crown.castShadow = true;
      group.add(crown);
    } else if (shape === 'obelisk') {
      // Trammell Crow
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(w, h * 0.9, d),
        baseMat
      );
      m.position.y = h * 0.45;
      m.castShadow = true; m.receiveShadow = true;
      group.add(m);
      // Pyramid top
      const tipGeo = new THREE.ConeGeometry(w * 0.5, h * 0.1, 4);
      tipGeo.rotateY(Math.PI / 4);
      const tip = new THREE.Mesh(tipGeo, roofMat);
      tip.position.y = h * 0.95;
      tip.castShadow = true;
      group.add(tip);
    } else if (shape === 'prism') {
      // Fountain Place — angled prism
      const geom = new THREE.BufferGeometry();
      const hx = w / 2, hz = d / 2;
      const verts = new Float32Array([
        // Base
        -hx, 0, -hz,   hx, 0, -hz,   hx, 0, hz,   -hx, 0, hz,
        // Top (shifted to create slope)
        0, h, -hz * 0.2,  hx * 0.3, h, hz * 0.3,
      ]);
      // Simpler — use a tapered box
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), baseMat);
      m.position.y = h / 2;
      m.castShadow = true; m.receiveShadow = true;
      // Shear by adjusting top vertices via geometry manipulation
      const pos = m.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i);
        if (y > 0) {
          pos.setX(i, pos.getX(i) - w * 0.35);
          pos.setZ(i, pos.getZ(i) - d * 0.15);
        }
      }
      pos.needsUpdate = true;
      m.geometry.computeVertexNormals();
      // Green tint for glass
      m.material = new THREE.MeshStandardMaterial({
        color: 0xbcc9b8, roughness: 0.25, metalness: 0.15,
      });
      group.add(m);
    } else if (shape === 'crown') {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), baseMat);
      m.position.y = h / 2;
      m.castShadow = true; m.receiveShadow = true;
      group.add(m);
      // Crown spire
      const spire = new THREE.Mesh(
        new THREE.CylinderGeometry(0.8, 2, h * 0.12, 6),
        roofMat
      );
      spire.position.y = h + h * 0.06;
      group.add(spire);
    } else if (shape === 'twist') {
      // Proposed twist tower
      const segs = 20;
      const twistGroup = new THREE.Group();
      for (let i = 0; i < segs; i++) {
        const segH = h / segs;
        const seg = new THREE.Mesh(new THREE.BoxGeometry(w, segH * 1.02, d), baseMat);
        seg.position.y = (i + 0.5) * segH;
        seg.rotation.y = (i / segs) * Math.PI * 0.35;
        seg.castShadow = true;
        twistGroup.add(seg);
      }
      group.add(twistGroup);
    } else if (shape === 'curve') {
      // Hunt Consolidated / Meyerson — curved
      const r = Math.max(w, d) * 0.6;
      const m = new THREE.Mesh(
        new THREE.CylinderGeometry(r, r, h, 32, 1, false, -Math.PI * 0.3, Math.PI * 0.6),
        baseMat
      );
      m.position.y = h / 2;
      m.castShadow = true; m.receiveShadow = true;
      group.add(m);
      // Back wall
      const back = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.95, h, 2),
        baseMat
      );
      back.position.y = h / 2;
      back.position.z = -d * 0.35;
      back.castShadow = true;
      group.add(back);
    } else if (shape === 'historic') {
      // Lower historic buildings — detailed base with cornice
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), baseMat);
      m.position.y = h / 2;
      m.castShadow = true; m.receiveShadow = true;
      group.add(m);
      // Cornice
      const cornice = new THREE.Mesh(
        new THREE.BoxGeometry(w * 1.06, h * 0.04, d * 1.06),
        roofMat
      );
      cornice.position.y = h - h * 0.02;
      group.add(cornice);
      // Base band
      const baseBand = new THREE.Mesh(
        new THREE.BoxGeometry(w * 1.02, 3, d * 1.02),
        roofMat
      );
      baseBand.position.y = 1.5;
      group.add(baseBand);
    } else if (shape === 'midcentury') {
      // The Statler — long horizontal
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), baseMat);
      m.position.y = h / 2;
      m.castShadow = true; m.receiveShadow = true;
      group.add(m);
      // Horizontal bands for floor slabs
      const bandCount = 5;
      const bandMat = new THREE.MeshStandardMaterial({ color: 0x3a3a3a, roughness: 0.6 });
      for (let i = 1; i < bandCount; i++) {
        const band = new THREE.Mesh(
          new THREE.BoxGeometry(w * 1.01, 0.8, d * 1.01),
          bandMat
        );
        band.position.y = (h / bandCount) * i;
        group.add(band);
      }
    } else {
      // Default cube
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), baseMat);
      m.position.y = h / 2;
      m.castShadow = true; m.receiveShadow = true;
      group.add(m);
    }

    group.position.set(fp.x, 0, fp.z);

    // Tag all meshes for raycasting
    group.traverse((o) => {
      if (o.isMesh) {
        o.userData.buildingId = b.id;
        o.userData.isBuilding = true;
      }
    });
    group.userData = { building: b, id: b.id };
    group.name = b.id;

    return group;
  }

  // Generate filler low-rise blocks to give the city density
  function generateFillers(data) {
    const fillers = new THREE.Group();
    fillers.name = '__fillers__';
    const pal = PALETTE.midrise;
    const mat = new THREE.MeshStandardMaterial({
      color: pal.base, roughness: 0.85, metalness: 0.02,
    });
    // Occupied grid — track taken cells
    const occupied = new Set();
    for (const b of data.buildings) {
      const fp = b.footprint;
      const cx = Math.round(fp.x / 80);
      const cz = Math.round(fp.z / 80);
      for (let dx = -1; dx <= 1; dx++)
        for (let dz = -1; dz <= 1; dz++)
          occupied.add(`${cx + dx},${cz + dz}`);
    }

    // Scatter low blocks on the grid
    let rng = 12345;
    function rand() { rng = (rng * 1664525 + 1013904223) % 4294967296; return rng / 4294967296; }

    for (let cx = -6; cx <= 6; cx++) {
      for (let cz = -6; cz <= 6; cz++) {
        const key = `${cx},${cz}`;
        if (occupied.has(key)) continue;
        if (rand() > 0.65) continue;
        const x = cx * 80 + (rand() - 0.5) * 20;
        const z = cz * 80 + (rand() - 0.5) * 20;
        const w = 30 + rand() * 24;
        const d = 30 + rand() * 24;
        const h = 10 + rand() * 30;
        const tint = 0.92 + rand() * 0.08;
        const m = new THREE.Mesh(
          new THREE.BoxGeometry(w, h, d),
          new THREE.MeshStandardMaterial({
            color: new THREE.Color(pal.base).multiplyScalar(tint),
            roughness: 0.88, metalness: 0.02,
          })
        );
        m.position.set(x, h / 2, z);
        m.castShadow = true; m.receiveShadow = true;
        m.userData.isFiller = true;
        fillers.add(m);
      }
    }
    return fillers;
  }

  function build(data) {
    const group = new THREE.Group();
    group.name = 'city';

    // Streets
    const streetsGroup = new THREE.Group();
    streetsGroup.name = '__streets__';
    const streetMat = new THREE.MeshStandardMaterial({
      color: 0xc5c0b3, roughness: 0.95, metalness: 0,
    });
    const freewayMat = new THREE.MeshStandardMaterial({
      color: 0xa8a396, roughness: 0.95, metalness: 0,
    });

    for (const a of data.avenues) {
      const mat = a.type === 'freeway' ? freewayMat : streetMat;
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(1500, 0.1, a.width),
        mat
      );
      strip.position.set(0, 0.05, a.z);
      strip.receiveShadow = true;
      strip.userData.isStreet = true;
      strip.userData.streetName = a.name;
      streetsGroup.add(strip);
    }
    for (const s of data.streets) {
      const mat = s.type === 'freeway' ? freewayMat : streetMat;
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(s.width, 0.1, 1300),
        mat
      );
      strip.position.set(s.x, 0.05, 0);
      strip.receiveShadow = true;
      strip.userData.isStreet = true;
      strip.userData.streetName = s.name;
      streetsGroup.add(strip);
    }
    group.add(streetsGroup);

    // Fillers (dim, non-interactive)
    const fillers = generateFillers(data);
    group.add(fillers);

    // Landmark buildings
    const landmarks = new THREE.Group();
    landmarks.name = '__landmarks__';
    for (const b of data.buildings) {
      const bg = shapeBuilding(b);
      landmarks.add(bg);
    }
    group.add(landmarks);

    return { group, landmarks, streetsGroup, fillers };
  }

  return { build, shapeBuilding, PALETTE };
})();
