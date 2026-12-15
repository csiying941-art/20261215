import * as THREE from 'three';

// ==========================================
// 1. 取得網頁介面元素 (DOM)
// ==========================================
const canvas = document.getElementById('game-canvas');
const promptBox = document.getElementById('prompt-box');
const clearBanner = document.getElementById('clear-banner');
const fadeOverlay = document.getElementById('fade-overlay');
const p5Frame = document.getElementById('p5-frame');

// ==========================================
// 2. 初始化 Three.js 基礎三大件：場景、相機、渲染器
// ==========================================
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb); // 晴朗的天空藍
scene.fog = new THREE.Fog(0x87ceeb, 25, 65);   // 加上一點遠景霧氣增加空間感

const camera = new THREE.PerspectiveCamera(
  60,                                     // 視野角度 (FOV)
  window.innerWidth / window.innerHeight, // 畫面長寬比
  0.1,                                    // 最近可視距離
  100                                     // 最遠可視距離
);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // 兼顧高解析度與效能
renderer.shadowMap.enabled = true; // 開啟陰影效果

// ==========================================
// 3. 設定燈光（環境光 + 太陽光方向光）
// ==========================================
const ambientLight = new THREE.AmbientLight(0xffffff, 0.65);
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0xffffff, 0.9);
dirLight.position.set(15, 25, 15);
dirLight.castShadow = true;
dirLight.shadow.mapSize.width = 2048;
dirLight.shadow.mapSize.height = 2048;
dirLight.shadow.camera.near = 1;
dirLight.shadow.camera.far = 60;
const d = 22;
dirLight.shadow.camera.left = -d;
dirLight.shadow.camera.right = d;
dirLight.shadow.camera.top = d;
dirLight.shadow.camera.bottom = -d;
scene.add(dirLight);

// ==========================================
// 4. 建立地板與十字道路 (40x40 草地)
// ==========================================
// 40x40 綠色草地
const groundGeo = new THREE.PlaneGeometry(40, 40);
const groundMat = new THREE.MeshStandardMaterial({ color: 0x4caf50, roughness: 0.9 });
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.rotation.x = -Math.PI / 2; // 平面預設是直立的，轉 -90 度變地板
ground.receiveShadow = true;
scene.add(ground);

// 十字柏油道路（稍微抬高 0.02 避免和草地破圖重疊）
const roadMat = new THREE.MeshStandardMaterial({ color: 0x444444, roughness: 0.8 });
const roadNS = new THREE.Mesh(new THREE.PlaneGeometry(5, 40), roadMat);
roadNS.rotation.x = -Math.PI / 2;
roadNS.position.y = 0.02;
roadNS.receiveShadow = true;
scene.add(roadNS);

const roadEW = new THREE.Mesh(new THREE.PlaneGeometry(40, 5), roadMat);
roadEW.rotation.x = -Math.PI / 2;
roadEW.position.y = 0.02;
roadEW.receiveShadow = true;
scene.add(roadEW);

// 道路白色虛線裝飾
const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
for (let i = -18; i <= 18; i += 4) {
  if (Math.abs(i) < 3) continue; // 十字路口中央不畫線
  const lineN = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 1.8), lineMat);
  lineN.rotation.x = -Math.PI / 2;
  lineN.position.set(0, 0.03, i);
  scene.add(lineN);

  const lineE = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.25), lineMat);
  lineE.rotation.x = -Math.PI / 2;
  lineE.position.set(i, 0.03, 0);
  scene.add(lineE);
}

// 碰撞箱清單（用來存放所有房子與樹的邊界範圍）
const colliders = [];

// ==========================================
// 5. 建立一般房子與樹木的輔助函式
// ==========================================
/**
 * 建立一般民宅（方塊牆壁 + 四角錐屋頂）
 */
function createHouse(x, z, wallColor, roofColor, width = 4.5, depth = 4.5, height = 3.2) {
  const houseGroup = new THREE.Group();
  houseGroup.position.set(x, 0, z);

  // 房子主體
  const wallGeo = new THREE.BoxGeometry(width, height, depth);
  const wallMat = new THREE.MeshStandardMaterial({ color: wallColor });
  const wall = new THREE.Mesh(wallGeo, wallMat);
  wall.position.y = height / 2;
  wall.castShadow = true;
  wall.receiveShadow = true;
  houseGroup.add(wall);

  // 四角錐屋頂 (ConeGeometry 設為 4 邊形就是四角錐)
  const roofRadius = Math.max(width, depth) * 0.78;
  const roofGeo = new THREE.ConeGeometry(roofRadius, 2.2, 4);
  const roofMat = new THREE.MeshStandardMaterial({ color: roofColor });
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.position.y = height + 1.1;
  roof.rotation.y = Math.PI / 4; // 旋轉 45 度讓四角錐對齊方塊邊緣
  roof.castShadow = true;
  houseGroup.add(roof);

  scene.add(houseGroup);

  // 加入碰撞範圍（稍微加寬 0.4 避免角色貼太近穿模）
  colliders.push({
    minX: x - width / 2 - 0.4,
    maxX: x + width / 2 + 0.4,
    minZ: z - depth / 2 - 0.4,
    maxZ: z + depth / 2 + 0.4,
  });
}

/**
 * 建立樹木（圓柱樹幹 + 圓錐樹冠）
 */
function createTree(x, z) {
  const treeGroup = new THREE.Group();
  treeGroup.position.set(x, 0, z);

  // 樹幹
  const trunkGeo = new THREE.CylinderGeometry(0.25, 0.35, 1.5, 8);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6d4c41 });
  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  trunk.position.y = 0.75;
  trunk.castShadow = true;
  treeGroup.add(trunk);

  // 樹葉（兩層圓錐疊加更有層次）
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2e7d32 });
  const leaf1 = new THREE.Mesh(new THREE.ConeGeometry(1.3, 2.2, 8), leafMat);
  leaf1.position.y = 2.2;
  leaf1.castShadow = true;
  treeGroup.add(leaf1);

  const leaf2 = new THREE.Mesh(new THREE.ConeGeometry(1.0, 1.8, 8), leafMat);
  leaf2.position.y = 3.2;
  leaf2.castShadow = true;
  treeGroup.add(leaf2);

  scene.add(treeGroup);

  // 樹幹碰撞箱
  colliders.push({
    minX: x - 0.55,
    maxX: x + 0.55,
    minZ: z - 0.55,
    maxZ: z + 0.55,
  });
}

// 放置 3 棟顏色不同的普通房子（分別在西南、東南、東北區）
createHouse(-9, 9, 0xf5deb3, 0xd32f2f);  // 米黃牆 + 紅屋頂
createHouse(9, 9, 0x90caf9, 0x1565c0);   // 淺藍牆 + 深藍屋頂
createHouse(9, -9, 0xffcc80, 0xef6c00);  // 橘黃牆 + 深橘屋頂

// 放置 8 棵樹分散在小鎮各處
const treePositions = [
  [-15, -14], [-15, -4], [-15, 5], [-15, 15],
  [15, -14],  [15, -4],  [15, 5],  [15, 15]
];
treePositions.forEach(([tx, tz]) => createTree(tx, tz));

// ==========================================
// 6. 建立主角「電玩店」（深紫色大房子 + 霓虹招牌 + 可旋轉開關的門）
// ==========================================
const arcadePos = { x: -9.5, z: -9.5 }; // 電玩店放在西北街區，大門朝向南方 (+Z)
const arcadeWidth = 6.5;
const arcadeDepth = 5.5;
const arcadeHeight = 4.2;

const arcadeGroup = new THREE.Group();
arcadeGroup.position.set(arcadePos.x, 0, arcadePos.z);
scene.add(arcadeGroup);

// 深紫色建築主體
const arcadeWallMat = new THREE.MeshStandardMaterial({ color: 0x311b92, roughness: 0.5 });
const arcadeWall = new THREE.Mesh(
  new THREE.BoxGeometry(arcadeWidth, arcadeHeight, arcadeDepth),
  arcadeWallMat
);
arcadeWall.position.y = arcadeHeight / 2;
arcadeWall.castShadow = true;
arcadeWall.receiveShadow = true;
arcadeGroup.add(arcadeWall);

// 四角錐屋頂
const arcadeRoof = new THREE.Mesh(
  new THREE.ConeGeometry(5.6, 2.5, 4),
  new THREE.MeshStandardMaterial({ color: 0x1a0033 })
);
arcadeRoof.position.y = arcadeHeight + 1.25;
arcadeRoof.rotation.y = Math.PI / 4;
arcadeRoof.castShadow = true;
arcadeGroup.add(arcadeRoof);

// --- 使用 CanvasTexture 動態繪製「GAME 電玩店」霓虹粉紅招牌 ---
function createSignTexture() {
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 512;
  signCanvas.height = 160;
  const ctx = signCanvas.getContext('2d');

  // 深黑紫底色
  ctx.fillStyle = '#120024';
  ctx.fillRect(0, 0, 512, 160);

  // 霓虹外框
  ctx.strokeStyle = '#ff00cc';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 144);

  // 霓虹粉紅發光文字
  ctx.font = 'bold 54px "Microsoft JhengHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = '#ff00cc';
  ctx.shadowBlur = 20;
  ctx.fillStyle = '#ff66e5';
  ctx.fillText('GAME 電玩店', 256, 82);

  return new THREE.CanvasTexture(signCanvas);
}

const signBoard = new THREE.Mesh(
  new THREE.BoxGeometry(4.6, 1.3, 0.25),
  new THREE.MeshBasicMaterial({ map: createSignTexture() }) // BasicMaterial 讓招牌在晚上也像發光一樣清楚
);
// 放在屋頂前方顯眼位置
signBoard.position.set(0, arcadeHeight + 0.7, arcadeDepth / 2 + 0.15);
arcadeGroup.add(signBoard);

// --- 建立店門框、門內黑洞與「繞著門邊轉開的門」 ---
const doorWidth = 1.4;
const doorHeight = 2.4;
const frontZ = arcadeDepth / 2; // 電玩店正門的 Z 座標（相對於房子中心）

// 門框內的黑色空間（門打開時看起來像通往店裡的深處）
const doorHole = new THREE.Mesh(
  new THREE.PlaneGeometry(doorWidth, doorHeight),
  new THREE.MeshBasicMaterial({ color: 0x050505 })
);
doorHole.position.set(0, doorHeight / 2, frontZ + 0.01);
arcadeGroup.add(doorHole);

// 門軸 (Pivot)：放在門的左邊緣，這樣旋轉門軸時，門就會繞著門邊推開！
const doorPivot = new THREE.Group();
doorPivot.position.set(-doorWidth / 2, 0, frontZ + 0.03);
arcadeGroup.add(doorPivot);

// 門板本體（中心點往右偏移半個門寬，剛好接在門軸上）
const doorMesh = new THREE.Mesh(
  new THREE.BoxGeometry(doorWidth, doorHeight, 0.12),
  new THREE.MeshStandardMaterial({ color: 0xff4081 }) // 亮粉紅大門
);
doorMesh.position.set(doorWidth / 2, doorHeight / 2, 0);
doorMesh.castShadow = true;
doorPivot.add(doorMesh);

// 門把裝飾
const knob = new THREE.Mesh(
  new THREE.SphereGeometry(0.08, 12, 12),
  new THREE.MeshStandardMaterial({ color: 0xffd700 })
);
knob.position.set(doorWidth - 0.2, doorHeight / 2, 0.1);
doorPivot.add(knob);

// 電玩店建築碰撞箱
colliders.push({
  minX: arcadePos.x - arcadeWidth / 2 - 0.4,
  maxX: arcadePos.x + arcadeWidth / 2 + 0.4,
  minZ: arcadePos.z - arcadeDepth / 2 - 0.4,
  maxZ: arcadePos.z + arcadeDepth / 2 + 0.4,
});

// 計算「電玩店門口」在世界座標系中的位置（大門正前方）
const doorWorldPos = new THREE.Vector3(
  arcadePos.x,
  0,
  arcadePos.z + frontZ
);

// ==========================================
// 7. 建立主角角色（方塊身體、球形頭、圓柱手腳、紅色帽子）
// ==========================================
const player = new THREE.Group();
player.position.set(0, 0, 4); // 出生在十字路口稍微偏南處，面向北方看得到電玩店
player.rotation.y = Math.PI;  // 轉身面向 -Z（電玩店方向）
scene.add(player);

// 材質設定
const skinMat = new THREE.MeshStandardMaterial({ color: 0xffcc99 });  // 膚色
const shirtMat = new THREE.MeshStandardMaterial({ color: 0x2196f3 }); // 藍色上衣
const pantsMat = new THREE.MeshStandardMaterial({ color: 0x263238 }); // 深灰長褲
const hatMat = new THREE.MeshStandardMaterial({ color: 0xe53935 });   // 紅色帽子

// 1. 方塊身體
const body = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.85, 0.4), shirtMat);
body.position.y = 1.05;
body.castShadow = true;
player.add(body);

// 2. 球形頭
const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 16), skinMat);
head.position.y = 1.82;
head.castShadow = true;
player.add(head);

// 眼睛（讓同學分得清楚正面與背面）
const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), eyeMat);
leftEye.position.set(-0.11, 1.85, 0.29);
const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), eyeMat);
rightEye.position.set(0.11, 1.85, 0.29);
player.add(leftEye, rightEye);

// 3. 紅色帽子（帽冠 + 帽簷）
const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.33, 0.22, 16), hatMat);
hatCrown.position.y = 2.12;
hatCrown.castShadow = true;
player.add(hatCrown);

const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 16), hatMat);
hatBrim.position.set(0, 2.02, 0.06); // 帽簷稍微往前伸
hatBrim.castShadow = true;
player.add(hatBrim);

// 4. 圓柱雙手（用 Pivot 關節包起來，這樣揮手時會從肩膀擺動）
function createLimb(radius, length, material, x, y) {
  const pivot = new THREE.Group();
  pivot.position.set(x, y, 0);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 12), material);
  mesh.position.y = -length / 2; // 往下延伸，關節在頂端
  mesh.castShadow = true;
  pivot.add(mesh);
  player.add(pivot);
  return pivot;
}

const leftArm = createLimb(0.11, 0.7, skinMat, -0.48, 1.42);
const rightArm = createLimb(0.11, 0.7, skinMat, 0.48, 1.42);

// 5. 圓柱雙腳
const leftLeg = createLimb(0.13, 0.65, pantsMat, -0.2, 0.65);
const rightLeg = createLimb(0.13, 0.65, pantsMat, 0.2, 0.65);

// ==========================================
// 8. 鍵盤與手機觸控輸入控制
// ==========================================
const keys = {
  up: false,
  down: false,
  left: false,
  right: false,
};

// 遊戲狀態機：'exploring' (自由探索), 'entering' (開門進店動畫), 'playing' (玩 p5 遊戲), 'exiting' (破關跑出動畫)
let gameState = 'exploring';
let doorAngle = 0;         // 目前門開啟的角度
let targetDoorAngle = 0;   // 目標門開啟角度
let walkCycle = 0;         // 走路手腳擺動計時器
let exitTimer = 0;         // 破關跑出來慶祝動畫計時器

// 鍵盤按下事件
window.addEventListener('keydown', (e) => {
  if (gameState !== 'exploring') return;
  const code = e.code;
  if (code === 'ArrowUp' || code === 'KeyW') keys.up = true;
  if (code === 'ArrowDown' || code === 'KeyS') keys.down = true;
  if (code === 'ArrowLeft' || code === 'KeyA') keys.left = true;
  if (code === 'ArrowRight' || code === 'KeyD') keys.right = true;
  if (code === 'KeyE') tryOpenArcadeDoor();
});

// 鍵盤放開事件
window.addEventListener('keyup', (e) => {
  const code = e.code;
  if (code === 'ArrowUp' || code === 'KeyW') keys.up = false;
  if (code === 'ArrowDown' || code === 'KeyS') keys.down = false;
  if (code === 'ArrowLeft' || code === 'KeyA') keys.left = false;
  if (code === 'ArrowRight' || code === 'KeyD') keys.right = false;
});

// 綁定手機虛擬按鈕（同時支援觸控與滑鼠點擊，方便在電腦 F12 測試）
function bindTouchButton(btnId, keyName) {
  const btn = document.getElementById(btnId);
  const startPress = (e) => {
    e.preventDefault();
    keys[keyName] = true;
    btn.classList.add('active');
  };
  const endPress = (e) => {
    e.preventDefault();
    keys[keyName] = false;
    btn.classList.remove('active');
  };
  btn.addEventListener('touchstart', startPress, { passive: false });
  btn.addEventListener('touchend', endPress);
  btn.addEventListener('touchcancel', endPress);
  btn.addEventListener('mousedown', startPress);
  btn.addEventListener('mouseup', endPress);
  btn.addEventListener('mouseleave', endPress);
}

bindTouchButton('btn-up', 'up');
bindTouchButton('btn-down', 'down');
bindTouchButton('btn-left', 'left');
bindTouchButton('btn-right', 'right');

// 綁定手機「E」開門按鈕
const btnAction = document.getElementById('btn-action');
btnAction.addEventListener('touchstart', (e) => {
  e.preventDefault();
  tryOpenArcadeDoor();
}, { passive: false });
btnAction.addEventListener('click', () => {
  tryOpenArcadeDoor();
});

// ==========================================
// 9. 開門進店、載入 p5.js 遊戲與破關回小鎮流程
// ==========================================
/**
 * 檢查主角是否在電玩店門口 2 公尺內，若是則開始開門進店流程
 */
function tryOpenArcadeDoor() {
  if (gameState !== 'exploring') return;
  const dist = player.position.distanceTo(doorWorldPos);
  if (dist <= 2.2) { // 門口 2 公尺內（保留 0.2 寬容度手感更好）
    gameState = 'entering';
    promptBox.style.display = 'none';
    // 清除按鍵狀態
    keys.up = keys.down = keys.left = keys.right = false;
    // 門往內推開 (-105 度)
    targetDoorAngle = -Math.PI * 0.58;
  }
}

/**
 * 切換顯示 game/index.html 並讓 iframe 取得鍵盤焦點
 */
function launchP5Game() {
  gameState = 'playing';
  p5Frame.style.display = 'block';
  p5Frame.src = './game/index.html';

  // 等遊戲載入完成後，自動把鍵盤焦點交給 iframe 裡的遊戲
  p5Frame.onload = () => {
    p5Frame.focus();
    if (p5Frame.contentWindow) {
      p5Frame.contentWindow.focus();
    }
  };
}

/**
 * 監聽來自 p5.js 遊戲的破關 postMessage 訊息
 */
window.addEventListener('message', (event) => {
  const data = event.data;
  if (data && data.type === 'game-cleared') {
    const score = data.score ?? 3;

    // 1. 關閉並清空 p5.js 遊戲畫面
    p5Frame.style.display = 'none';
    p5Frame.src = 'about:blank';

    // 2. 把主網頁焦點拉回來，並淡出黑幕
    window.focus();
    fadeOverlay.style.opacity = '0';

    // 3. 設定主角位置在電玩店門內，準備往外衝出來！
    player.position.set(doorWorldPos.x, 0, doorWorldPos.z - 0.6);
    player.rotation.y = 0; // 面向南方 (+Z，走出大門的方向)
    targetDoorAngle = -Math.PI * 0.58; // 保持門打開
    doorAngle = targetDoorAngle;

    // 4. 顯示上方闖關成功橫幅
    clearBanner.textContent = `闖關完成！得分 ${score} / 3`;
    clearBanner.style.display = 'block';

    // 5. 進入「跑出門外慶祝」動畫狀態
    gameState = 'exiting';
    exitTimer = 0;
  }
});

// ==========================================
// 10. 碰撞偵測函式（房子與小鎮邊界）
// ==========================================
function checkCollision(nextX, nextZ) {
  // 1. 不能走出 40x40 小鎮邊界（保留 0.8 公尺邊距）
  if (nextX < -19.2 || nextX > 19.2 || nextZ < -19.2 || nextZ > 19.2) {
    return true;
  }

  // 2. 檢查是否撞到任何一棟房子或樹
  for (const box of colliders) {
    if (
      nextX > box.minX &&
      nextX < box.maxX &&
      nextZ > box.minZ &&
      nextZ < box.maxZ
    ) {
      return true;
    }
  }
  return false;
}

// ==========================================
// 11. 主動畫迴圈 (Game Loop)
// ==========================================
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05); // 限制最大時間步長避免切換分頁時暴衝

  // 平滑更新門的旋轉角度
  doorAngle += (targetDoorAngle - doorAngle) * 6 * dt;
  doorPivot.rotation.y = doorAngle;

  // --- 狀態 A：自由探索小鎮 ---
  if (gameState === 'exploring') {
    const moveSpeed = 6.0;
    const turnSpeed = 3.2;
    let isMoving = false;

    // 左右轉彎
    if (keys.left) player.rotation.y += turnSpeed * dt;
    if (keys.right) player.rotation.y -= turnSpeed * dt;

    // 前進與後退
    let moveDir = 0;
    if (keys.up) moveDir += 1;
    if (keys.down) moveDir -= 0.7;

    if (moveDir !== 0) {
      isMoving = true;
      const forwardX = Math.sin(player.rotation.y);
      const forwardZ = Math.cos(player.rotation.y);

      const nextX = player.position.x + forwardX * moveDir * moveSpeed * dt;
      const nextZ = player.position.z + forwardZ * moveDir * moveSpeed * dt;

      // 分開檢查 X 與 Z 軸碰撞，這樣斜著撞牆時可以沿著牆壁滑動，手感更好！
      if (!checkCollision(nextX, player.position.z)) {
        player.position.x = nextX;
      }
      if (!checkCollision(player.position.x, nextZ)) {
        player.position.z = nextZ;
      }
    }

    // 走路時手腳自然擺動，停下來時恢復立正
    if (isMoving) {
      walkCycle += dt * 12;
      const swing = Math.sin(walkCycle) * 0.65;
      leftArm.rotation.x = swing;
      rightArm.rotation.x = -swing;
      leftLeg.rotation.x = -swing;
      rightLeg.rotation.x = swing;
    } else {
      leftArm.rotation.x *= 0.8;
      rightArm.rotation.x *= 0.8;
      leftLeg.rotation.x *= 0.8;
      rightLeg.rotation.x *= 0.8;
    }

    // 檢查是否靠近電玩店門口 2 公尺內，決定是否顯示「按 E 開門」
    const distToDoor = player.position.distanceTo(doorWorldPos);
    promptBox.style.display = distToDoor <= 2.2 ? 'block' : 'none';
  }

  // --- 狀態 B：開門並自動走進店裡 ---
  else if (gameState === 'entering') {
    // 1. 讓主角朝向店門內部 (-Z)
    player.rotation.y = Math.PI;

    // 2. 等門開得差不多了，主角自動往前走進店裡
    if (Math.abs(doorAngle - targetDoorAngle) < 0.35) {
      player.position.z -= 3.2 * dt;
      walkCycle += dt * 14;
      const swing = Math.sin(walkCycle) * 0.65;
      leftArm.rotation.x = swing;
      rightArm.rotation.x = -swing;
      leftLeg.rotation.x = -swing;
      rightLeg.rotation.x = swing;

      // 走進門內約 0.6 公尺後，畫面變黑並啟動遊戲
      if (player.position.z <= doorWorldPos.z - 0.6) {
        fadeOverlay.style.opacity = '1';
        setTimeout(() => {
          if (gameState === 'entering') {
            launchP5Game();
          }
        }, 650);
      }
    }
  }

  // --- 狀態 C：破關後從電玩店跑出來、跳躍舉手慶祝 ---
  else if (gameState === 'exiting') {
    exitTimer += dt;

    // 前 0.6 秒：往門外跑出來 (+Z 方向)
    if (exitTimer < 0.6) {
      player.position.z += 4.2 * dt;
      walkCycle += dt * 16;
      const swing = Math.sin(walkCycle) * 0.75;
      leftArm.rotation.x = swing;
      rightArm.rotation.x = -swing;
      leftLeg.rotation.x = -swing;
      rightLeg.rotation.x = swing;
    }
    // 0.6 ~ 1.4 秒：跳起來並高舉雙手歡呼！
    else if (exitTimer < 1.4) {
      const jumpProgress = (exitTimer - 0.6) / 0.8; // 0 ~ 1
      player.position.y = Math.sin(jumpProgress * Math.PI) * 1.1; // 拋物線跳躍

      // 雙手高舉（繞 X 軸轉接近 180 度）
      leftArm.rotation.x = Math.PI * 0.85;
      rightArm.rotation.x = Math.PI * 0.85;
      leftLeg.rotation.x = 0;
      rightLeg.rotation.x = 0;
    }
    // 1.4 秒後：落地、關門、恢復自由操作
    else {
      player.position.y = 0;
      leftArm.rotation.x = 0;
      rightArm.rotation.x = 0;
      targetDoorAngle = 0; // 把門關上
      gameState = 'exploring';

      // 過關橫幅停留 4 秒後自動淡出隱藏
      setTimeout(() => {
        clearBanner.style.display = 'none';
      }, 4000);
    }
  }

  // ==========================================
  // 12. 第三人稱跟隨相機更新
  // ==========================================
  // 計算主角正後方 5.5 公尺、上方 3.2 公尺的理想相機位置
  const idealOffset = new THREE.Vector3(
    -Math.sin(player.rotation.y) * 5.5,
    3.2,
    -Math.cos(player.rotation.y) * 5.5
  );
  const idealPos = player.position.clone().add(idealOffset);

  // 用 lerp 平滑跟隨，避免轉彎時鏡頭太生硬
  camera.position.lerp(idealPos, 8 * dt);

  // 相機看向主角胸口上方一點的位置
  const lookTarget = player.position.clone().add(new THREE.Vector3(0, 1.4, 0));
  camera.lookAt(lookTarget);

  // 渲染畫面
  renderer.render(scene, camera);
}

// 視窗大小改變時自動調整相機比例與畫布尺寸
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// 啟動遊戲主迴圈
animate();