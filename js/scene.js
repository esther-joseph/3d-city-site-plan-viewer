// scene.js — Three.js scene, camera, lights, postprocessing
// Depends on: window.THREE (r160 via CDN)

window.CityScene = (function () {
  const THREE = window.THREE;

  function create(canvas) {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf2f1ec); // warm off-white (reference palette)
    scene.fog = new THREE.Fog(0xf2f1ec, 1400, 2800);

    // Renderer
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    // Camera — architectural 3/4 view
    const camera = new THREE.PerspectiveCamera(
      45, canvas.clientWidth / canvas.clientHeight, 1, 5000
    );
    camera.position.set(700, 620, 700);
    camera.lookAt(0, 0, 0);

    // Walk camera (separate for first-person mode)
    const walkCamera = new THREE.PerspectiveCamera(
      65, canvas.clientWidth / canvas.clientHeight, 0.5, 3000
    );
    walkCamera.position.set(0, 1.7, 0);

    // Lighting — soft architectural
    const hemi = new THREE.HemisphereLight(0xffffff, 0xbfbcb2, 0.85);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff4e0, 1.7);
    sun.position.set(450, 900, 300);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const s = 900;
    sun.shadow.camera.left = -s;
    sun.shadow.camera.right = s;
    sun.shadow.camera.top = s;
    sun.shadow.camera.bottom = -s;
    sun.shadow.camera.near = 100;
    sun.shadow.camera.far = 2400;
    sun.shadow.bias = -0.0003;
    sun.shadow.normalBias = 0.5;
    scene.add(sun);

    // Subtle fill from opposite side
    const fill = new THREE.DirectionalLight(0xd8e4ff, 0.25);
    fill.position.set(-400, 300, -200);
    scene.add(fill);

    // Ground plane
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0xe8e6df,
      roughness: 1,
      metalness: 0,
    });
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(4000, 4000),
      groundMat
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.1;
    ground.receiveShadow = true;
    ground.name = '__ground__';
    scene.add(ground);

    // Content group (everything the viewer loads)
    const cityGroup = new THREE.Group();
    cityGroup.name = '__city__';
    scene.add(cityGroup);

    // Resize handler
    function onResize() {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      walkCamera.aspect = w / h;
      walkCamera.updateProjectionMatrix();
    }
    onResize();
    window.addEventListener('resize', onResize);

    return {
      THREE, scene, renderer, camera, walkCamera,
      cityGroup, ground, sun, hemi,
      onResize,
    };
  }

  return { create };
})();
