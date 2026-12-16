import * as T from "three";
export function world(u, size = 22) {
  let scene = new T.Scene(),
    r = new T.WebGLRenderer({ antialias: true }),
    canvas = r.domElement,
    cam = new T.OrthographicCamera(-16, 16, 10, -10, 0.1, 180),
    sun = new T.DirectionalLight(0xffefd0, 2.2);
  scene.background = new T.Color(0x87bedd);
  scene.add(new T.HemisphereLight(0xdffaff, 0x8094b8, 2));
  sun.position.set(-6, 13, 5);
  scene.add(sun);
  u.stage.append(canvas);
  r.setPixelRatio(Math.min(2, devicePixelRatio));
  let geo = [
      new T.BoxGeometry(),
      new T.SphereGeometry(0.5, 16, 12),
      new T.ConeGeometry(0.5, 1, 8),
      new T.CylinderGeometry(0.5, 0.5, 1, 12),
    ],
    mats = new Map(),
    W,
    H;
  function box(x, z, w, d, h, col, y = 0, i = 0, parent = scene) {
    if (!mats.has(col))
      mats.set(col, new T.MeshStandardMaterial({ color: col }));
    let a = new T.Mesh(geo[i], mats.get(col));
    a.scale.set(w, h, d);
    a.position.set(x, y + h / 2, z);
    parent.add(a);
    return a;
  }
  function person(x, z, col, car = false) {
    let a = new T.Group();
    scene.add(a);
    let b = (...v) => box(...v, a);
    if (car) {
      b(0, 0, 1.35, 2.6, 0.55, col, 0.25, 0);
      b(0, 0.15, 0.94, 1, 0.45, 0x24405b, 0.8, 0);
      b(0, 1, 1.7, 0.3, 0.2, col, 0.91, 0);
      for (let i of [-1, 1])
        for (let j of [-1, 1])
          b(i * 0.72, j * 0.74, 0.38, 0.63, 0.61, 0x192331, 0, 0);
    } else {
      b(0, 0, 1, 1, 1.2, col, 0, 3);
      b(0, 0, 1, 1, 1, 0xffddb4, 1, 1);
      b(0, 0, 1.12, 1.12, 0.5, col, 1.62, 3);
      b(0, 0, 0.4, 0.4, 0.4, 0xffffff, 2, 1);
      for (let j of [-1, 1]) {
        b(j * 0.2, 0.45, 0.12, 0.12, 0.14, 0x132339, 1.45, 1);
        b(j * 0.29, 0.08, 0.42, 0.7, 0.25, 0x263957, 0, 0);
      }
    }
    a.position.set(x, 0, z);
    return a;
  }
  function tree(x, z) {
    box(x, z, 0.35, 0.35, 1, 0x6b4737);
    box(x, z, 2.2, 2.2, 3, 0x14625d, 0.6, 2);
    box(x, z, 1.6, 1.6, 2.2, 0xffffff, 1.7, 2);
  }
  function resize() {
    W = u.stage.clientWidth;
    H = u.stage.clientHeight;
    r.setSize(W, H);
    let h = Math.max(size, (size * 1.52 * H) / W);
    cam.top = h / 2;
    cam.bottom = -h / 2;
    cam.left = (-h * W) / H / 2;
    cam.right = -cam.left;
    cam.updateProjectionMatrix();
  }
  let obs = new ResizeObserver(resize);
  obs.observe(u.stage);
  resize();
  function draw(x = 0, z = 0, tilt = 23, side = 0) {
    cam.position.set(x + side, 30, z + tilt);
    cam.lookAt(x, 0, z);
    r.setViewport(0, 0, W, H);
    r.render(scene, cam);
  }
  function view(a, i = 0, count = 1, dist = 9) {
    let v = new T.PerspectiveCamera(59, W / count / H, 0.1, 180),
      p = a.position,
      ang = a.rotation.y;
    v.position.set(
      p.x - Math.sin(ang) * dist,
      p.y + 5,
      p.z - Math.cos(ang) * dist,
    );
    v.lookAt(p.x + Math.sin(ang) * 3, p.y + 1, p.z + Math.cos(ang) * 3);
    r.setViewport((W * i) / count, 0, W / count, H);
    r.render(scene, v);
  }
  function click(f) {
    canvas.onpointerdown = (e) => {
      if (!u.active()) return;
      let b = canvas.getBoundingClientRect(),
        ray = new T.Raycaster(),
        p = new T.Vector3();
      ray.setFromCamera(
        {
          x: ((e.clientX - b.left) * 2) / W - 1,
          y: 1 - ((e.clientY - b.top) * 2) / H,
        },
        cam,
      );
      ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), 0), p);
      f(p.x, p.z);
    };
  }
  return {
    box,
    person,
    tree,
    draw,
    view,
    click,
    scene,
    dispose() {
      obs.disconnect();
      geo.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      r.dispose();
      r.forceContextLoss();
    },
  };
}
