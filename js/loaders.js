// loaders.js — Import user-uploaded 3D models (GLB, OBJ, DAE, FBX)
// Normalizes scale/position, tags meshes, adds to cityGroup

window.CityLoaders = (function () {
  const THREE = window.THREE;

  function normalize(obj, targetSize = 600) {
    const box = new THREE.Box3().setFromObject(obj);
    const size = new THREE.Vector3(); box.getSize(size);
    const center = new THREE.Vector3(); box.getCenter(center);
    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const scale = targetSize / maxDim;
    obj.scale.multiplyScalar(scale);
    // Re-center
    obj.position.sub(center.multiplyScalar(scale));
    // Drop to ground
    const box2 = new THREE.Box3().setFromObject(obj);
    obj.position.y -= box2.min.y;
    // Shadow flags
    obj.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
        o.userData.isImported = true;
        // Assign a building ID if mesh has a name
        if (o.name && !o.userData.buildingId) {
          o.userData.buildingId = 'import-' + o.name;
          o.userData.isBuilding = true;
        }
      }
    });
  }

  async function fileToArrayBuffer(file) {
    return await file.arrayBuffer();
  }

  async function fileToText(file) {
    return await file.text();
  }

  async function fileToDataURL(file) {
    return await new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = () => res(r.result);
      r.onerror = rej;
      r.readAsDataURL(file);
    });
  }

  async function load(file) {
    const name = file.name.toLowerCase();
    const ext = name.split('.').pop();

    if (ext === 'glb' || ext === 'gltf') {
      const loader = new THREE.GLTFLoader();
      const buf = await fileToArrayBuffer(file);
      return await new Promise((resolve, reject) => {
        loader.parse(buf, '', (gltf) => {
          const scene = gltf.scene || gltf.scenes[0];
          normalize(scene);
          resolve({ object: scene, meta: { format: ext.toUpperCase() } });
        }, reject);
      });
    } else if (ext === 'obj') {
      const loader = new THREE.OBJLoader();
      const text = await fileToText(file);
      const obj = loader.parse(text);
      normalize(obj);
      return { object: obj, meta: { format: 'OBJ' } };
    } else if (ext === 'fbx') {
      const loader = new THREE.FBXLoader();
      const buf = await fileToArrayBuffer(file);
      const obj = loader.parse(buf, '');
      normalize(obj);
      return { object: obj, meta: { format: 'FBX' } };
    } else if (ext === 'dae') {
      const loader = new THREE.ColladaLoader();
      const url = await fileToDataURL(file);
      return await new Promise((resolve, reject) => {
        loader.load(url, (dae) => {
          normalize(dae.scene);
          resolve({ object: dae.scene, meta: { format: 'DAE' } });
        }, undefined, reject);
      });
    } else if (ext === 'skp') {
      throw new Error("SketchUp .skp files can't be loaded directly in the browser. Export your model from SketchUp as GLB, OBJ, DAE (Collada), or FBX and upload that instead.");
    } else {
      throw new Error(`Unsupported format: .${ext}. Try GLB, OBJ, DAE, or FBX.`);
    }
  }

  return { load };
})();
