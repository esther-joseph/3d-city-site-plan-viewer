// picker.js — Raycasting hover + click selection, outline via emissive
window.CityPicker = (function () {
  const THREE = window.THREE;

  function create(sceneObj, cityGroupRef, onSelect, onHover) {
    const ray = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    let hovered = null, selected = null;
    const originalEmissive = new WeakMap();

    function findBuildingGroup(obj) {
      let o = obj;
      while (o) {
        if (o.userData && o.userData.building) return o;
        o = o.parent;
      }
      return null;
    }

    function setHighlight(group, kind) {
      if (!group) return;
      group.traverse((o) => {
        if (o.isMesh && o.material) {
          if (!originalEmissive.has(o)) {
            originalEmissive.set(o, {
              emissive: o.material.emissive ? o.material.emissive.clone() : null,
              emissiveIntensity: o.material.emissiveIntensity ?? 1,
            });
          }
          if (o.material.emissive) {
            if (kind === 'hover') {
              o.material.emissive.setHex(0x3a4a6a);
              o.material.emissiveIntensity = 0.35;
            } else if (kind === 'select') {
              o.material.emissive.setHex(0x5a7fb3);
              o.material.emissiveIntensity = 0.6;
            } else {
              const orig = originalEmissive.get(o);
              if (orig && orig.emissive) o.material.emissive.copy(orig.emissive);
              o.material.emissiveIntensity = orig ? orig.emissiveIntensity : 1;
            }
          }
        }
      });
    }

    function getPickRoot() {
      // Pick only visible landmark children
      const city = cityGroupRef();
      if (!city) return null;
      return city.getObjectByName('__landmarks__');
    }

    function onMove(e) {
      const rect = sceneObj.renderer.domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      const root = getPickRoot();
      if (!root) return;
      ray.setFromCamera(mouse, sceneObj.activeCamera);
      const hits = ray.intersectObjects(root.children, true);

      let newHover = null;
      for (const h of hits) {
        if (!h.object.visible) continue;
        const g = findBuildingGroup(h.object);
        if (g && g.visible) { newHover = g; break; }
      }
      if (newHover !== hovered) {
        if (hovered && hovered !== selected) setHighlight(hovered, null);
        hovered = newHover;
        if (hovered && hovered !== selected) setHighlight(hovered, 'hover');
        onHover && onHover(hovered ? hovered.userData.building : null);
        sceneObj.renderer.domElement.style.cursor = hovered ? 'pointer' : '';
      }
    }

    function onClick(e) {
      const root = getPickRoot();
      if (!root) return;
      const rect = sceneObj.renderer.domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      ray.setFromCamera(mouse, sceneObj.activeCamera);
      const hits = ray.intersectObjects(root.children, true);
      let target = null;
      for (const h of hits) {
        const g = findBuildingGroup(h.object);
        if (g && g.visible) { target = g; break; }
      }
      selectGroup(target);
    }

    function selectGroup(g) {
      if (selected) setHighlight(selected, null);
      selected = g;
      if (selected) setHighlight(selected, 'select');
      onSelect && onSelect(selected ? selected.userData.building : null, selected);
    }

    function selectById(id) {
      const root = getPickRoot();
      if (!root) return null;
      const g = root.children.find((c) => c.userData && c.userData.id === id);
      if (g) selectGroup(g);
      return g;
    }

    const el = sceneObj.renderer.domElement;
    el.addEventListener('pointermove', onMove);
    el.addEventListener('click', onClick);

    return { selectById, getSelected: () => selected };
  }

  return { create };
})();
