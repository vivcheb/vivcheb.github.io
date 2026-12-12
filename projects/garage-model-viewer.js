const canvases = [...document.querySelectorAll('.garage-model-canvas')];

function loadModel(loader, modelUrl) {
    return new Promise((resolve, reject) => {
        loader.load(
            modelUrl,
            resolve,
            undefined,
            (error) => reject(new Error(`Unable to load the STL model: ${error.message}`))
        );
    });
}

async function showModel(THREE, OrbitControls, loader, canvas) {
    const status = canvas.parentElement.querySelector('.garage-model-status');
    const modelUrl = canvas.dataset.modelUrl;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf7f3ee);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x786650, 2));

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.5);
    keyLight.position.set(1, -1, 2);
    scene.add(keyLight);

    const geometry = await loadModel(loader, modelUrl);
    geometry.computeVertexNormals();
    const material = new THREE.MeshStandardMaterial({
        color: 0x8094aa,
        metalness: 0.12,
        roughness: 0.68,
        side: THREE.DoubleSide
    });
    const model = new THREE.Mesh(geometry, material);
    scene.add(model);

    const bounds = new THREE.Box3().setFromObject(model);
    const center = bounds.getCenter(new THREE.Vector3());
    const size = bounds.getSize(new THREE.Vector3());
    const maxDimension = Math.max(size.x, size.y, size.z);
    const camera = new THREE.PerspectiveCamera(38, 1, maxDimension / 1000, maxDimension * 20);
    camera.up.set(0, 0, 1);
    camera.position.set(
        center.x + maxDimension * 0.95,
        center.y - maxDimension * 1.65,
        center.z + maxDimension * 1.05
    );
    camera.lookAt(center);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(center);
    controls.enableDamping = true;
    controls.minDistance = maxDimension * 0.2;
    controls.maxDistance = maxDimension * 8;
    controls.update();

    function resize() {
        const { width, height } = canvas.getBoundingClientRect();
        if (!width || !height) {
            return;
        }
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
    }

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    resize();

    function render() {
        controls.update();
        renderer.render(scene, camera);
        requestAnimationFrame(render);
    }
    render();
    status.hidden = true;
}

async function showModels() {
    const [THREE, { OrbitControls }, { STLLoader }] = await Promise.all([
        import('three'),
        import('three/addons/controls/OrbitControls.js'),
        import('three/addons/loaders/STLLoader.js')
    ]);
    const loader = new STLLoader();
    await Promise.all(canvases.map((canvas) =>
        showModel(THREE, OrbitControls, loader, canvas).catch((error) => {
            console.error(`Unable to display 3D model at ${canvas.dataset.modelUrl}.`, error);
            canvas.parentElement.querySelector('.garage-model-status').textContent =
                'The 3D model could not load. Check the viewer library and STL path, then reload.';
        })
    ));
}

showModels().catch((error) => {
    console.error('Unable to initialize the 3D model viewers.', error);
    canvases.forEach((canvas) => {
        canvas.parentElement.querySelector('.garage-model-status').textContent =
            'The 3D viewer libraries could not load. Check your connection, then reload.';
    });
});
