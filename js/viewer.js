// viewer.js — Main glue: scene + controls + picker + filters + upload
// Depends on: CityScene, CityBuildings, CityControls, CityPicker, CityLoaders

window.CityViewer = (function () {
  function create(canvas) {
    const sceneObj = CityScene.create(canvas);
    const THREE = sceneObj.THREE;

    // Build initial Dallas
    const built = CityBuildings.build(window.DALLAS_DATA);
    sceneObj.cityGroup.add(built.group);

    const controls = CityControls.create(sceneObj, canvas);

    // Callbacks
    const viewer = {
      onSelect: () => {},
      onHover: () => {},
      onWalkLockChange: () => {},
    };

    const picker = CityPicker.create(
      sceneObj,
      () => sceneObj.cityGroup.getObjectByName('city'),
      (b) => viewer.onSelect(b),
      (b) => viewer.onHover(b),
    );

    // Walk lock events
    controls.walk.addEventListener('lock', () => viewer.onWalkLockChange(true));
    controls.walk.addEventListener('unlock', () => viewer.onWalkLockChange(false));

    // Click canvas to engage pointer lock in walk mode
    canvas.addEventListener('click', () => {
      if (controls.getMode() === 'walk' && !controls.walk.isLocked) {
        try { controls.walk.lock(); } catch (_) {}
      }
    });

    // Animation loop
    let last = performance.now();
    function tick() {
      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      controls.update(dt);
      sceneObj.renderer.render(sceneObj.scene, sceneObj.activeCamera);
      requestAnimationFrame(tick);
    }
    tick();

    // ===== Public API =====
    viewer.setMode = (m) => controls.setMode(m);
    viewer.resetView = () => {
      controls.setMode('orbit');
      controls.orbit.target.set(0, 40, 0);
      sceneObj.camera.position.set(700, 620, 700);
      controls.orbit.update();
    };
    viewer.clearSelection = () => {
      // Force picker to clear by simulating null click
      const sel = picker.getSelected();
      if (sel) {
        sel.traverse((o) => {
          if (o.isMesh && o.material && o.material.emissive) {
            o.material.emissive.setHex(0x000000);
            o.material.emissiveIntensity = 1;
          }
        });
      }
    };
    viewer.selectBuilding = (id) => picker.selectById(id);
    viewer.focusBuilding = (id) => {
      const city = sceneObj.cityGroup.getObjectByName('city');
      if (!city) return;
      const landmarks = city.getObjectByName('__landmarks__');
      const g = landmarks && landmarks.children.find((c) => c.userData && c.userData.id === id);
      if (!g) return;
      const b = g.userData.building;
      const dist = Math.max(220, (b.height || 50) * 2.2 + Math.max(b.footprint.w, b.footprint.d) * 1.5);
      controls.focus({ x: b.footprint.x, y: b.height / 2, z: b.footprint.z }, dist);
    };

    viewer.applyLayers = (layers) => {
      const city = sceneObj.cityGroup.getObjectByName('city');
      if (!city) return;
      const streets = city.getObjectByName('__streets__');
      const landmarks = city.getObjectByName('__landmarks__');
      const fillers = city.getObjectByName('__fillers__');
      if (streets) streets.visible = !!layers.streets;
      if (landmarks) landmarks.visible = !!layers.buildings;
      if (fillers) fillers.visible = !!layers.fillers;
      // Shadows
      sceneObj.sun.castShadow = !!layers.shadows;
      sceneObj.renderer.shadowMap.enabled = !!layers.shadows;
    };

    viewer.applyFilters = (catFilter, phaseFilter) => {
      const city = sceneObj.cityGroup.getObjectByName('city');
      if (!city) return;
      const landmarks = city.getObjectByName('__landmarks__');
      if (!landmarks) return;
      for (const g of landmarks.children) {
        const b = g.userData.building;
        if (!b) continue;
        const catOn = catFilter[b.category] !== false;
        const phaseOn = phaseFilter[b.phase?.status || 'existing'] !== false;
        g.visible = catOn && phaseOn;
      }
    };

    viewer.loadUserModel = async (file) => {
      const { object, meta } = await CityLoaders.load(file);
      // Remove demo city
      const city = sceneObj.cityGroup.getObjectByName('city');
      if (city) sceneObj.cityGroup.remove(city);
      object.name = 'city';
      // Add a dummy __landmarks__ wrapper so picker can descend
      const landmarks = new THREE.Group();
      landmarks.name = '__landmarks__';
      // Tag top-level named children as pickable buildings
      object.traverse((o) => {
        if (o.isMesh && o.name) {
          o.userData.isBuilding = true;
        }
      });
      // Wrap all meshes as pickable under landmarks via reparenting of top children
      // Simpler: make the imported scene itself clickable as a single unit OR split by name groups
      const pickableGroups = [];
      for (const child of [...object.children]) {
        if (child.isMesh || child.isGroup || child.isObject3D) {
          // Create a wrapper group for each top-level child
          const wrap = new THREE.Group();
          wrap.name = child.name || 'part-' + pickableGroups.length;
          wrap.add(child);
          const id = 'import-' + wrap.name;
          wrap.userData = {
            id,
            building: {
              id,
              name: child.name || 'Untitled part',
              category: 'midrise',
              description: `Imported from ${meta.format} upload. Part name: "${child.name || '(unnamed)'}"`,
              height: 0,
              footprint: { x: 0, z: 0, w: 0, d: 0 },
              phase: { status: 'existing', year: new Date().getFullYear() },
              stats: { Format: meta.format, 'Source': file.name },
              sustainability: { score: 0, leed: '—', energyUse: 0 },
              media: {},
            },
          };
          pickableGroups.push(wrap);
          landmarks.add(wrap);
        }
      }
      object.add(landmarks);
      sceneObj.cityGroup.add(object);

      // Frame the new object
      const box = new THREE.Box3().setFromObject(object);
      const size = new THREE.Vector3(); box.getSize(size);
      const center = new THREE.Vector3(); box.getCenter(center);
      const dist = Math.max(size.x, size.y, size.z) * 1.6;
      controls.orbit.target.copy(center);
      sceneObj.camera.position.set(center.x + dist, center.y + dist * 0.7, center.z + dist);
      controls.orbit.update();
    };

    return viewer;
  }

  return { create };
})();
