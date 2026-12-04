import * as THREE from 'three';

export interface LuckyModelRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  eyeLeft: THREE.Group;
  eyeRight: THREE.Group;
  earLeft: THREE.Group;
  earRight: THREE.Group;
  waveArm: THREE.Group;
  restArm: THREE.Group;
  tailGroup: THREE.Group;
  shadowMesh: THREE.Mesh;
  dispose: () => void;
}

/** 生成柔和的接触投影径向渐变贴图（避免生硬黑圈）。 */
function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(42, 28, 18, 0.34)');
    grad.addColorStop(0.52, 'rgba(42, 28, 18, 0.14)');
    grad.addColorStop(1, 'rgba(42, 28, 18, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** 创建软陶/软硅胶盲盒质感材质。 */
function clayMaterial(color: number, options?: { roughness?: number; sheen?: number }): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: options?.roughness ?? 0.68,
    metalness: 0.0,
    sheen: options?.sheen ?? 0.34,
    sheenRoughness: 0.72,
    sheenColor: new THREE.Color(0xfff1de),
    clearcoat: 0.05,
    clearcoatRoughness: 0.68,
  });
}

/** 创建单只带双高光点的亮晶晶眼睛。 */
function buildEye(
  glossyEyeMat: THREE.Material,
  catchlightMat: THREE.Material,
  side: -1 | 1,
): THREE.Group {
  const group = new THREE.Group();

  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.104, 28, 22), glossyEyeMat);
  ball.scale.set(1.0, 1.08, 0.68);
  group.add(ball);

  // 主高光（左上方大高光，保证正视图下眼睛清透有神）
  const mainHighlight = new THREE.Mesh(new THREE.SphereGeometry(0.031, 16, 12), catchlightMat);
  mainHighlight.position.set(-0.032 + side * 0.004, 0.038, 0.062);
  mainHighlight.scale.set(1.05, 1.05, 0.55);
  group.add(mainHighlight);

  // 辅助小高光（右下方点睛）
  const subHighlight = new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 10), catchlightMat);
  subHighlight.position.set(0.032, -0.032, 0.064);
  subHighlight.scale.set(1, 1, 0.55);
  group.add(subHighlight);

  return group;
}

/** 创建一只带奶油白外缘与深棕耳廓的小熊猫软陶耳朵。 */
function buildEar(
  rustMat: THREE.Material,
  creamMat: THREE.Material,
  innerMat: THREE.Material,
  side: -1 | 1,
): THREE.Group {
  const group = new THREE.Group();

  // 奶油白外轮廓（小熊猫最具辨识度的白边耳）
  const rim = new THREE.Mesh(new THREE.SphereGeometry(0.215, 28, 22), creamMat);
  rim.scale.set(0.92, 1.18, 0.52);
  rim.position.set(0, 0.12, 0);
  group.add(rim);

  // 红棕色耳背（从背面和侧面看同样圆润饱满）
  const back = new THREE.Mesh(new THREE.SphereGeometry(0.195, 24, 18), rustMat);
  back.scale.set(0.86, 1.1, 0.48);
  back.position.set(0, 0.1, -0.042);
  group.add(back);

  // 深咖色内耳窝
  const inner = new THREE.Mesh(new THREE.SphereGeometry(0.132, 22, 16), innerMat);
  inner.scale.set(0.82, 1.04, 0.34);
  inner.position.set(side * -0.008, 0.1, 0.072);
  group.add(inner);

  return group;
}

/** 创建肉垫（用于挥手小爪和坐姿脚掌）。 */
function addPawPads(
  parent: THREE.Group,
  padMat: THREE.Material,
  center: THREE.Vector3,
  scale = 1,
): void {
  const mainPad = new THREE.Mesh(new THREE.SphereGeometry(0.044 * scale, 16, 12), padMat);
  mainPad.scale.set(1.18, 0.92, 0.42);
  mainPad.position.copy(center);
  parent.add(mainPad);

  const toeOffsets: Array<[number, number]> = [
    [-0.042, 0.048],
    [0, 0.062],
    [0.042, 0.048],
  ];
  for (const [dx, dy] of toeOffsets) {
    const toe = new THREE.Mesh(new THREE.SphereGeometry(0.019 * scale, 12, 10), padMat);
    toe.scale.set(1, 1.08, 0.5);
    toe.position.set(center.x + dx * scale, center.y + dy * scale, center.z + 0.006 * scale);
    parent.add(toe);
  }
}

/**
 * 构建程序化软陶 3D 小熊猫「Lucky」模型骨架与各动画关节。
 * 造型参考：二头身 Q 版坐姿、森林绿探险领巾、抬爪打招呼、九节蓬松环纹大尾巴。
 */
export function buildLuckyModel(): LuckyModelRig {
  const root = new THREE.Group();

  // 核心配色（对齐 Lucky 暖米白手账色系与提示词）
  const rustMat = clayMaterial(0xd96832, { roughness: 0.66, sheen: 0.38 });
  const rustDeepMat = clayMaterial(0xc25425, { roughness: 0.7, sheen: 0.3 });
  const creamMat = clayMaterial(0xfff6e8, { roughness: 0.72, sheen: 0.28 });
  const tailCreamMat = clayMaterial(0xf5dfc2, { roughness: 0.72, sheen: 0.32 });
  const cocoaMat = clayMaterial(0x462318, { roughness: 0.66, sheen: 0.22 });
  const tearStripeMat = clayMaterial(0x732e17, { roughness: 0.74, sheen: 0.2 });
  const blushMat = clayMaterial(0xf29385, { roughness: 0.84, sheen: 0.15 });
  const padMat = clayMaterial(0xf3c7b4, { roughness: 0.76, sheen: 0.2 });
  const scarfMat = clayMaterial(0x2f7d54, { roughness: 0.78, sheen: 0.26 });
  const scarfAccentMat = clayMaterial(0x4ea374, { roughness: 0.74, sheen: 0.26 });

  const glossyEyeMat = new THREE.MeshPhysicalMaterial({
    color: 0x160f0c,
    roughness: 0.08,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });
  const noseMat = new THREE.MeshPhysicalMaterial({
    color: 0x2b1711,
    roughness: 0.3,
    metalness: 0.02,
    clearcoat: 0.38,
    clearcoatRoughness: 0.25,
  });
  const catchlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  // 底部极轻柔接触投影
  const shadowTexture = createContactShadowTexture();
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTexture,
    transparent: true,
    depthWrite: false,
  });
  const shadowMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.set(0.08, 0.01, 0.02);
  root.add(shadowMesh);

  // ======================== 坐姿身体 ========================
  const bodyGroup = new THREE.Group();
  bodyGroup.position.set(0, 0.45, 0);
  root.add(bodyGroup);

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.45, 40, 32), rustDeepMat);
  torso.scale.set(1.06, 0.96, 0.94);
  bodyGroup.add(torso);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.32, 32, 24), creamMat);
  belly.scale.set(0.92, 0.94, 0.54);
  belly.position.set(0, -0.05, 0.285);
  bodyGroup.add(belly);

  // 坐姿两只小脚掌（带朝前小肉垫）
  const hindSides: Array<-1 | 1> = [-1, 1];
  for (const side of hindSides) {
    const footGroup = new THREE.Group();
    footGroup.position.set(side * 0.29, -0.3, 0.29);
    footGroup.rotation.set(0.08, side * -0.34, side * -0.05);

    const footMesh = new THREE.Mesh(new THREE.SphereGeometry(0.165, 24, 18), cocoaMat);
    footMesh.scale.set(0.95, 0.72, 1.24);
    footGroup.add(footMesh);

    addPawPads(footGroup, padMat, new THREE.Vector3(0, -0.01, 0.195), 0.95);
    bodyGroup.add(footGroup);
  }

  // ======================== 森林绿探险小领巾 ========================
  const scarfGroup = new THREE.Group();
  scarfGroup.position.set(0, 0.35, 0.01);
  bodyGroup.add(scarfGroup);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.095, 20, 48), scarfMat);
  collar.rotation.x = Math.PI / 2 + 0.12;
  collar.scale.set(1.06, 1.0, 0.9);
  scarfGroup.add(collar);

  // 领巾浅绿滚边
  const collarTrim = new THREE.Mesh(new THREE.TorusGeometry(0.355, 0.022, 12, 48), scarfAccentMat);
  collarTrim.rotation.x = Math.PI / 2 + 0.14;
  collarTrim.position.set(0, -0.045, 0.01);
  collarTrim.scale.set(1.06, 1.0, 0.92);
  scarfGroup.add(collarTrim);

  // 领巾结与两条软萌垂带
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.095, 20, 16), scarfMat);
  knot.scale.set(1.18, 0.88, 0.85);
  knot.position.set(0.11, -0.055, 0.355);
  scarfGroup.add(knot);

  const tailStripA = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.14, 10, 16), scarfMat);
  tailStripA.scale.set(1.15, 1, 0.56);
  tailStripA.position.set(0.18, -0.18, 0.385);
  tailStripA.rotation.set(-0.22, -0.12, 0.32);
  scarfGroup.add(tailStripA);

  const tailStripB = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.12, 10, 16), scarfAccentMat);
  tailStripB.scale.set(1.1, 1, 0.52);
  tailStripB.position.set(0.055, -0.2, 0.395);
  tailStripB.rotation.set(-0.26, 0.1, -0.26);
  scarfGroup.add(tailStripB);

  // ======================== 抬爪打招呼 & 休息小爪 ========================
  // 画面左侧（Lucky 右手）抬起热情打招呼
  const waveArm = new THREE.Group();
  waveArm.position.set(-0.37, 0.16, 0.12);
  bodyGroup.add(waveArm);

  const waveArmMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.21, 12, 20), cocoaMat);
  waveArmMesh.position.set(-0.09, 0.12, 0.06);
  waveArmMesh.rotation.set(-0.26, 0.12, 0.56);
  waveArm.add(waveArmMesh);

  const wavePawPads = new THREE.Group();
  wavePawPads.position.set(-0.155, 0.225, 0.135);
  wavePawPads.rotation.set(-0.12, -0.16, 0.42);
  addPawPads(wavePawPads, padMat, new THREE.Vector3(0, 0, 0.042), 0.72);
  waveArm.add(wavePawPads);

  // 画面右侧（Lucky 左手）自然放在腹侧
  const restArm = new THREE.Group();
  restArm.position.set(0.38, 0.11, 0.12);
  bodyGroup.add(restArm);

  const restArmMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.19, 12, 20), cocoaMat);
  restArmMesh.position.set(0.05, -0.1, 0.07);
  restArmMesh.rotation.set(-0.38, -0.18, 0.48);
  restArm.add(restArmMesh);

  // ======================== 九节蓬松环纹大尾巴 ========================
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0.06, -0.22, -0.3);
  bodyGroup.add(tailGroup);

  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.0, 0.0),
    new THREE.Vector3(0.36, -0.02, -0.22),
    new THREE.Vector3(0.7, 0.08, -0.12),
    new THREE.Vector3(0.86, 0.34, 0.06),
    new THREE.Vector3(0.78, 0.62, 0.18),
    new THREE.Vector3(0.64, 0.78, 0.22),
  ]);

  // 9 节交替软陶环纹（红棕与奶油交替，尖端深咖）
  const ringCount = 9;
  const upAxis = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < ringCount; i++) {
    const t = 0.08 + (i / (ringCount - 1)) * 0.88;
    const point = tailCurve.getPoint(t);
    const tangent = tailCurve.getTangent(t).normalize();

    // 尾巴中段最蓬松圆润，两端自然收窄
    const fluffProfile = Math.sin(Math.PI * (0.18 + t * 0.76));
    const radius = 0.135 + fluffProfile * 0.105;

    const isTip = i === ringCount - 1;
    const mat = isTip ? cocoaMat : i % 2 === 0 ? rustMat : tailCreamMat;

    const segment = new THREE.Mesh(new THREE.SphereGeometry(radius, 24, 18), mat);
    segment.scale.set(1.0, 1.24, 1.0);
    segment.position.copy(point);
    segment.quaternion.setFromUnitVectors(upAxis, tangent);
    tailGroup.add(segment);
  }

  // ======================== 圆滚滚大头 ========================
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.84, 0.02);
  root.add(headGroup);

  const headCenterY = 0.44;

  // 主头部（略扁圆的可爱二头身比例）
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.58, 48, 36), rustMat);
  cranium.scale.set(1.16, 0.95, 0.98);
  cranium.position.set(0, headCenterY, 0);
  headGroup.add(cranium);

  // 两侧奶油白蓬松脸颊 + 嘴吻 + 下巴
  for (const side of hindSides) {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.27, 28, 22), creamMat);
    cheek.scale.set(1.14, 0.82, 0.78);
    cheek.position.set(side * 0.33, headCenterY - 0.12, 0.32);
    headGroup.add(cheek);
  }

  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.215, 28, 22), creamMat);
  muzzle.scale.set(1.16, 0.82, 0.76);
  muzzle.position.set(0, headCenterY - 0.125, 0.465);
  headGroup.add(muzzle);

  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.17, 22, 16), creamMat);
  chin.scale.set(1.32, 0.7, 0.78);
  chin.position.set(0, headCenterY - 0.245, 0.34);
  headGroup.add(chin);

  // 小熊猫标志性眼下红栗色泪纹
  for (const side of hindSides) {
    const tearStripe = new THREE.Mesh(new THREE.SphereGeometry(0.085, 20, 16), tearStripeMat);
    tearStripe.scale.set(0.58, 1.24, 0.34);
    tearStripe.position.set(side * 0.215, headCenterY - 0.145, 0.514);
    tearStripe.rotation.set(0.18, side * 0.34, side * -0.2);
    headGroup.add(tearStripe);
  }

  // 奶油白圆豆眉
  for (const side of hindSides) {
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.072, 10, 16), creamMat);
    brow.position.set(side * 0.225, headCenterY + 0.195, 0.502);
    brow.rotation.set(-0.22, side * 0.26, side * 1.28);
    headGroup.add(brow);
  }

  // 亮晶晶深色大眼睛
  const eyeLeft = buildEye(glossyEyeMat, catchlightMat, -1);
  eyeLeft.position.set(-0.235, headCenterY + 0.025, 0.525);
  eyeLeft.rotation.y = -0.22;
  headGroup.add(eyeLeft);

  const eyeRight = buildEye(glossyEyeMat, catchlightMat, 1);
  eyeRight.position.set(0.235, headCenterY + 0.025, 0.525);
  eyeRight.rotation.y = 0.22;
  headGroup.add(eyeRight);

  // 柔和腮红（贴合奶油脸颊外曲面）
  for (const side of hindSides) {
    const blush = new THREE.Mesh(new THREE.SphereGeometry(0.082, 20, 14), blushMat);
    blush.scale.set(1.18, 0.64, 0.24);
    blush.position.set(side * 0.375, headCenterY - 0.078, 0.506);
    blush.rotation.y = side * 0.54;
    headGroup.add(blush);
  }

  // 圆润巧克力小鼻头
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.06, 22, 18), noseMat);
  nose.scale.set(1.18, 0.84, 0.72);
  nose.position.set(0, headCenterY - 0.068, 0.628);
  headGroup.add(nose);

  // 微微上扬的微笑嘴角（柔和的 w 形浅笑，略高于嘴吻曲面避免穿插）
  const smileLeftCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.092, headCenterY - 0.126, 0.606),
    new THREE.Vector3(-0.045, headCenterY - 0.16, 0.628),
    new THREE.Vector3(0.0, headCenterY - 0.13, 0.635),
  ]);
  const smileRightCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, headCenterY - 0.13, 0.635),
    new THREE.Vector3(0.045, headCenterY - 0.16, 0.628),
    new THREE.Vector3(0.092, headCenterY - 0.126, 0.606),
  ]);
  const smileLeft = new THREE.Mesh(new THREE.TubeGeometry(smileLeftCurve, 16, 0.014, 8, false), noseMat);
  const smileRight = new THREE.Mesh(new THREE.TubeGeometry(smileRightCurve, 16, 0.014, 8, false), noseMat);
  headGroup.add(smileLeft, smileRight);

  // 左右白边软陶大耳朵
  const earLeft = buildEar(rustMat, creamMat, cocoaMat, -1);
  earLeft.position.set(-0.44, headCenterY + 0.36, 0.01);
  earLeft.rotation.set(0.05, -0.14, 0.44);
  headGroup.add(earLeft);

  const earRight = buildEar(rustMat, creamMat, cocoaMat, 1);
  earRight.position.set(0.44, headCenterY + 0.36, 0.01);
  earRight.rotation.set(0.05, 0.14, -0.44);
  headGroup.add(earRight);

  // 整体微微居中，补偿尾巴在右侧的视觉重心
  root.position.set(-0.06, -0.92, 0);

  const dispose = () => {
    const materials = new Set<THREE.Material>();
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          for (const mat of obj.material) materials.add(mat);
        } else {
          materials.add(obj.material);
        }
      }
    });
    for (const mat of materials) mat.dispose();
    shadowTexture.dispose();
  };

  return {
    root,
    bodyGroup,
    headGroup,
    eyeLeft,
    eyeRight,
    earLeft,
    earRight,
    waveArm,
    restArm,
    tailGroup,
    shadowMesh,
    dispose,
  };
}
