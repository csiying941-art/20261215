---
title: 程式設計與實習（一）：小鎮電玩店（三小時實作）　作業筆記

---


# 程式設計與實習（一）：小鎮電玩店（三小時實作）　作業筆記

:::info
🌐 **作品網站（可直接執行）**：https://csiying941-art.github.io/20261215/
📦 **程式碼壓縮檔下載**：https://csiying941-art.github.io/20261215/%E7%B9%B3%E4%BA%A4/%E5%B0%8F%E9%8E%AE%E9%9B%BB%E7%8E%A9%E5%BA%97_20261215/%E5%B0%8F%E9%8E%AE%E9%9B%BB%E7%8E%A9%E5%BA%97_20261215_%E7%A8%8B%E5%BC%8F%E7%A2%BC.zip
💻 **GitHub 原始碼**：https://github.com/csiying941-art/20261215
📝 **HackMD 筆記**：https://hackmd.io/@csiying941/rk-xEN0lXg
:::

## 詢問AI_1

> 需求卡｜結果：成功｜2026/12/15 10:42:59

:::success
```tex!
【本專案需求書】
1. 用 three.js 做一塊 3D 小鎮街區：有道路、至少 3 棟房子和一些樹，其中一棟是「電玩店」，招牌要看得出是電玩店。
2. 主角可以在小鎮裡走動，走路時手腳會擺動，相機跟在主角後面；主角不能穿過房子，也不能走出小鎮。
3. 主角靠近電玩店門口時，畫面提示可以開門；開門時門要真的轉開，主角再走進去。
4. 進到店裡後，畫面換成 game 資料夾的 p5.js 電動玩具遊戲（角色闖關測驗）。
5. 在遊戲裡答完三位關主的題目、走到遊戲最右邊的「出口」，就回到 three.js 小鎮。
6. 回到小鎮時，主角從電玩店的門跑出來，畫面上顯示闖關完成和得分。
7. 手機上也能玩：要有方向按鈕和開門按鈕。
8. 每段程式都有中文註解，最後放上 GitHub Pages。

【回覆方式】
請提供修改後「完整」的檔案內容（不要只給片段），並註明檔名；最後用繁體中文三行以內說明你改了什麼。
```
:::

## 詢問後_程式碼_1
::::spoiler 按下顯示_程式碼_1
:::info
**game/index.html**
```html=
<!DOCTYPE html>
<html lang="zh-TW">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=no" />
  <title>電玩店挑戰 - 勇者闖關測驗</title>
  <style>
    /* 滿版遊戲畫面設定，禁止手機觸控捲動 */
    * { box-sizing: border-box; margin: 0; padding: 0; user-select: none; -webkit-user-select: none; }
    body, html {
      width: 100%; height: 100%; overflow: hidden;
      background-color: #0f172a; font-family: "Microsoft JhengHei", sans-serif;
      touch-action: none;
    }

    /* 測驗題目互動視窗（遇到關主時彈出） */
    #quiz-modal {
      display: none; position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%);
      width: 90%; max-width: 460px; background: #1e293b; color: #f8fafc;
      border: 3px solid #38bdf8; border-radius: 16px; padding: 22px;
      box-shadow: 0 10px 30px rgba(0,0,0,0.7); z-index: 50;
    }
    #quiz-keeper { font-size: 15px; color: #facc15; font-weight: bold; margin-bottom: 6px; }
    #quiz-question { font-size: 19px; font-weight: bold; margin-bottom: 16px; line-height: 1.4; }
    .quiz-opt {
      display: block; width: 100%; text-align: left; padding: 12px 16px; margin-bottom: 10px;
      background: #334155; color: #fff; border: 2px solid #475569; border-radius: 10px;
      font-size: 16px; cursor: pointer; transition: 0.15s;
    }
    .quiz-opt:hover, .quiz-opt:active { background: #0284c7; border-color: #38bdf8; }
    #quiz-feedback { font-size: 15px; font-weight: bold; margin-top: 8px; min-height: 22px; }

    /* 手機觸控按鈕（左右移動與跳躍/互動） */
    #touch-bar {
      position: fixed; bottom: 18px; left: 0; width: 100%;
      padding: 0 24px; display: flex; justify-content: space-between;
      pointer-events: none; z-index: 30;
    }
    .touch-group { display: flex; gap: 14px; pointer-events: auto; }
    .g-btn {
      width: 68px; height: 68px; border-radius: 16px;
      background: rgba(255, 255, 255, 0.22); border: 2px solid rgba(255, 255, 255, 0.65);
      color: #fff; font-size: 24px; font-weight: bold;
      display: flex; align-items: center; justify-content: center;
    }
    .g-btn:active { background: rgba(56, 189, 248, 0.7); transform: scale(0.93); }
  </style>
  <!-- 載入 p5.js CDN -->
  <script src="https://cdnjs.cloudflare.com/ajax/libs/p5.js/1.9.0/p5.min.js"></script>
</head>
<body>

  <!-- 關主問答彈窗 -->
  <div id="quiz-modal">
    <div id="quiz-keeper">第一關關主</div>
    <div id="quiz-question">題目載入中...</div>
    <div id="quiz-options"></div>
    <div id="quiz-feedback"></div>
  </div>

  <!-- 手機虛擬按鈕 -->
  <div id="touch-bar">
    <div class="touch-group">
      <button class="g-btn" id="m-left">◀</button>
      <button class="g-btn" id="m-right">▶</button>
    </div>
    <div class="touch-group">
      <button class="g-btn" id="m-jump" style="width: 84px; font-size: 18px;">跳躍</button>
    </div>
  </div>

  <script>
    // ==========================================
    // 1. 遊戲資料與關主題庫設定
    // ==========================================
    let player;
    let cameraX = 0;
    const WORLD_WIDTH = 2200; // 橫向卷軸關卡總長度
    const EXIT_X = 2020;      // 最右邊出口位置
    let groundY;
    let score = 0;
    let activeKeeper = null;  // 目前正在對話的關主
    let noticeMsg = "向右前進！回答三位關主的問題並抵達最右邊「出口」";

    // 觸控按鍵狀態
    const touchState = { left: false, right: false };

    // 三位關主資料與測驗題目
    const keepers = [
      {
        id: 1, name: "👾 關主一：像素史萊姆", x: 520, color: "#22c55e", cleared: false,
        q: "在網頁 3D 繪圖中，本專案小鎮使用的是哪一個函式庫？",
        options: ["Three.js", "jQuery", "Bootstrap"],
        ans: 0
      },
      {
        id: 2, name: "🤖 關主二：街機機器人", x: 1050, color: "#3b82f6", cleared: false,
        q: "p5.js 中，哪一個函式會每秒重複執行約 60 次來更新遊戲畫面？",
        options: ["setup()", "draw()", "preload()"],
        ans: 1
      },
      {
        id: 3, name: "🧙‍♂️ 關主三：電玩大魔王", x: 1580, color: "#a855f7", cleared: false,
        q: "要將靜態網頁專案免費部署並分享網址，可使用 GitHub 的哪項功能？",
        options: ["GitHub Actions", "GitHub Pages", "GitHub Gist"],
        ans: 1
      }
    ];

    // ==========================================
    // 2. p5.js 初始化 setup()
    // ==========================================
    function setup() {
      createCanvas(windowWidth, windowHeight);
      groundY = height * 0.74;

      // 初始化主角狀態
      player = {
        x: 100,
        y: groundY,
        vy: 0,
        w: 44,
        h: 58,
        speed: 6,
        onGround: true,
        facing: 1
      };

      bindMobileControls();
    }

    // 視窗縮放自適應
    function windowResized() {
      resizeCanvas(windowWidth, windowHeight);
      groundY = height * 0.74;
      if (player.onGround) player.y = groundY;
    }

    // 綁定手機觸控按鈕事件
    function bindMobileControls() {
      const bindHold = (id, key) => {
        const el = document.getElementById(id);
        el.addEventListener('touchstart', (e) => { e.preventDefault(); touchState[key] = true; }, { passive: false });
        el.addEventListener('touchend', (e) => { e.preventDefault(); touchState[key] = false; }, { passive: false });
        el.addEventListener('mousedown', () => touchState[key] = true);
        el.addEventListener('mouseup', () => touchState[key] = false);
      };
      bindHold('m-left', 'left');
      bindHold('m-right', 'right');

      const jumpBtn = document.getElementById('m-jump');
      const doJump = (e) => {
        if (e) e.preventDefault();
        if (!activeKeeper && player.onGround) {
          player.vy = -14;
          player.onGround = false;
        }
      };
      jumpBtn.addEventListener('touchstart', doJump, { passive: false });
      jumpBtn.addEventListener('click', doJump);
    }

    // ==========================================
    // 3. p5.js 主繪圖與遊戲邏輯迴圈 draw()
    // ==========================================
    function draw() {
      background(15, 23, 42);

      // 繪製復古電玩背景網格與霓虹裝飾
      drawArcadeBackground();

      // 更新相機跟隨主角（限制在關卡範圍內）
      let targetCamX = player.x - width * 0.35;
      cameraX = constrain(targetCamX, 0, max(0, WORLD_WIDTH - width));

      push();
      translate(-cameraX, 0);

      // 繪製地面
      fill(30, 41, 59);
      stroke(56, 189, 248);
      strokeWeight(3);
      rect(0, groundY, WORLD_WIDTH, height - groundY);

      // 繪製最右邊的「出口 EXIT」傳送門
      drawExitGate();

      // 繪製三位關主並檢查是否觸發問答
      for (let k of keepers) {
        drawKeeper(k);
        if (!k.cleared && !activeKeeper && abs(player.x - k.x) < 55) {
          openQuiz(k);
        }
      }

      // 若目前沒有開啟問答視窗，則允許移動主角
      if (!activeKeeper) {
        updatePlayer();
      }

      // 繪製玩家角色
      drawPlayer();
      pop();

      // 繪製頂部狀態與得分 HUD
      drawTopHUD();

      // 檢查是否抵達最右邊「出口」
      checkExitReached();
    }

    // ==========================================
    // 4. 角色物理移動與碰撞限制
    // ==========================================
    function updatePlayer() {
      let moving = false;
      if (keyIsDown(LEFT_ARROW) || keyIsDown(65) || touchState.left) {
        player.x -= player.speed;
        player.facing = -1;
        moving = true;
      }
      if (keyIsDown(RIGHT_ARROW) || keyIsDown(68) || touchState.right) {
        player.x += player.speed;
        player.facing = 1;
        moving = true;
      }

      // 跳躍按鍵（W / 上鍵 / 空白鍵）
      if ((keyIsDown(UP_ARROW) || keyIsDown(87) || keyIsDown(32)) && player.onGround) {
        player.vy = -14;
        player.onGround = false;
      }

      // 重力與落地判定
      player.y += player.vy;
      if (player.y < groundY) {
        player.vy += 0.75; // 重力加速度
        player.onGround = false;
      } else {
        player.y = groundY;
        player.vy = 0;
        player.onGround = true;
      }

      // 防止走過尚未答題的關主（必須答完題才能繼續向右）
      for (let k of keepers) {
        if (!k.cleared && player.x > k.x - 45) {
          player.x = k.x - 45;
        }
      }

      // 限制在關卡左右邊界內
      player.x = constrain(player.x, 40, WORLD_WIDTH - 60);
    }

    // ==========================================
    // 5. 關主測驗問答系統
    // ==========================================
    function openQuiz(keeper) {
      activeKeeper = keeper;
      touchState.left = touchState.right = false;

      const modal = document.getElementById('quiz-modal');
      document.getElementById('quiz-keeper').textContent = keeper.name;
      document.getElementById('quiz-question').textContent = keeper.q;
      document.getElementById('quiz-feedback').textContent = "";

      const optBox = document.getElementById('quiz-options');
      optBox.innerHTML = "";

      keeper.options.forEach((text, idx) => {
        const btn = document.createElement('button');
        btn.className = 'quiz-opt';
        btn.textContent = `${idx + 1}. ${text}`;
        btn.onclick = () => handleAnswer(idx);
        optBox.appendChild(btn);
      });

      modal.style.display = 'block';
    }

    function handleAnswer(selectedIndex) {
      if (!activeKeeper) return;
      const feedback = document.getElementById('quiz-feedback');

      if (selectedIndex === activeKeeper.ans) {
        // 答對加分並放行
        score += 100;
        activeKeeper.cleared = true;
        feedback.style.color = "#4ade80";
        feedback.textContent = "✅ 答對了！獲得 100 分，繼續前進吧！";

        const clearedCount = keepers.filter(k => k.cleared).length;
        noticeMsg = clearedCount === 3
          ? "🎉 三位關主全數通過！快走到最右邊「出口」回到小鎮！"
          : `已通過 ${clearedCount} / 3 位關主，繼續向右前進！`;

        setTimeout(() => {
          document.getElementById('quiz-modal').style.display = 'none';
          activeKeeper = null;
        }, 700);
      } else {
        // 答錯扣分並提示重選
        score = max(0, score - 20);
        feedback.style.color = "#f87171";
        feedback.textContent = "❌ 答錯囉（-20分），請再想一想！";
      }
    }

    // ==========================================
    // 6. 檢查是否抵達最右邊「出口」並返回 3D 小鎮
    // ==========================================
    let hasExited = false;
    function checkExitReached() {
      if (hasExited) return;
      const allCleared = keepers.every(k => k.cleared);

      if (abs(player.x - EXIT_X) < 55) {
        if (allCleared) {
          hasExited = true;
          // 通知外層 index.html 已經闖關完成並傳送分數
          window.parent.postMessage({ type: 'ARCADE_CLEAR', score: score }, '*');
        } else {
          noticeMsg = "⚠️ 必須先答完三位關主的題目才能離開出口！";
        }
      }
    }

    // ==========================================
    // 7. 畫面繪製細節函式（背景、主角、關主、出口、HUD）
    // ==========================================
    function drawArcadeBackground() {
      stroke(30, 41, 59);
      strokeWeight(1);
      for (let x = 0; x < width; x += 50) line(x, 0, x, height);
      for (let y = 0; y < height; y += 50) line(0, y, width, y);
    }

    function drawPlayer() {
      push();
      translate(player.x, player.y);
      noStroke();
      // 身體
      fill(37, 99, 235);
      rect(-16, -42, 32, 28, 6);
      // 頭部
      fill(253, 224, 71);
      rect(-14, -64, 28, 22, 6);
      // 紅帽子
      fill(239, 68, 68);
      rect(-16, -70, 32, 8, 4);
      // 眼睛
      fill(15, 23, 42);
      rect(player.facing > 0 ? 4 : -10, -56, 6, 6);
      // 雙腳
      fill(30, 41, 59);
      rect(-12, -14, 10, 14);
      rect(2, -14, 10, 14);
      pop();
    }

    function drawKeeper(k) {
      push();
      translate(k.x, groundY);
      noStroke();
      fill(k.color);
      rect(-24, -68, 48, 68, 12);

      // 關主眼睛
      fill(255);
      ellipse(-9, -46, 12, 12);
      ellipse(9, -46, 12, 12);
      fill(0);
      ellipse(-9, -46, 5, 5);
      ellipse(9, -46, 5, 5);

      // 頭頂狀態標籤
      fill(255);
      textAlign(CENTER);
      textSize(14);
      text(k.cleared ? "✅ 已通過" : `❓ 關主 ${k.id}`, 0, -82);
      pop();
    }

    function drawExitGate() {
      const allCleared = keepers.every(k => k.cleared);
      push();
      translate(EXIT_X, groundY);
      // 出口門框
      stroke(allCleared ? "#4ade80" : "#94a3b8");
      strokeWeight(4);
      fill(allCleared ? "rgba(74, 222, 128, 0.25)" : "rgba(148, 163, 184, 0.15)");
      rect(-36, -110, 72, 110, 10);

      noStroke();
      fill(allCleared ? "#4ade80" : "#cbd5e1");
      textAlign(CENTER);
      textSize(18);
      textStyle(BOLD);
      text("🚪 出口", 0, -125);
      textSize(13);
      text(allCleared ? "走進返回小鎮" : "需先答完3題", 0, -55);
      pop();
    }

    function drawTopHUD() {
      fill(15, 23, 42, 210);
      noStroke();
      rect(14, 14, width - 28, 66, 12);

      fill(56, 189, 248);
      textAlign(LEFT, TOP);
      textSize(17);
      textStyle(BOLD);
      const clearedCount = keepers.filter(k => k.cleared).length;
      text(`🕹️ 電玩店闖關測驗 ｜ 得分：${score} 分 ｜ 進度：${clearedCount} / 3 關`, 28, 24);

      fill(226, 232, 240);
      textSize(14);
      textStyle(NORMAL);
      text(noticeMsg, 28, 50);
    }
  </script>
</body>
</html>
```
:::
:::info
**index.html**
```html=
<!DOCTYPE html>
<html lang="zh-TW">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=no" />
  <title>3D 奇幻小鎮 - 電玩店冒險</title>
  <style>
    /* 版面基礎設定：滿版無捲軸，禁止手機預設雙擊縮放與滑動 */
    * { box-sizing: border-box; margin: 0; padding: 0; user-select: none; -webkit-user-select: none; }
    body, html { width: 100%; height: 100%; overflow: hidden; background-color: #87ceeb; font-family: "Microsoft JhengHei", sans-serif; touch-action: none; }
    #canvas-container { width: 100%; height: 100%; display: block; }

    /* 畫面左上角操作提示與得分看板 */
    #hud {
      position: absolute; top: 15px; left: 15px;
      background: rgba(15, 23, 42, 0.78); color: #fff;
      padding: 12px 18px; border-radius: 12px; border: 2px solid #38bdf8;
      box-shadow: 0 4px 12px rgba(0,0,0,0.3); pointer-events: none;
    }
    #hud h1 { font-size: 18px; color: #38bdf8; margin-bottom: 4px; }
    #hud p { font-size: 14px; color: #e2e8f0; }

    /* 闖關完成與得分通知橫幅 */
    #clear-banner {
      display: none; position: absolute; top: 85px; left: 50%; transform: translateX(-50%);
      background: linear-gradient(135deg, #f59e0b, #ea580c); color: #fff;
      padding: 14px 28px; border-radius: 50px; font-size: 20px; font-weight: bold;
      border: 3px solid #fef08a; box-shadow: 0 6px 20px rgba(0,0,0,0.4);
      text-align: center; z-index: 20; animation: popIn 0.4s ease-out;
    }
    @keyframes popIn {
      0% { transform: translate(-50%, -20px) scale(0.8); opacity: 0; }
      100% { transform: translate(-50%, 0) scale(1); opacity: 1; }
    }

    /* 靠近電玩店門口的互動提示 */
    #door-prompt {
      display: none; position: absolute; bottom: 165px; left: 50%; transform: translateX(-50%);
      background: rgba(16, 185, 129, 0.92); color: #fff;
      padding: 10px 22px; border-radius: 30px; font-size: 16px; font-weight: bold;
      border: 2px solid #a7f3d0; box-shadow: 0 4px 15px rgba(0,0,0,0.3);
      pointer-events: none; z-index: 15;
    }

    /* 手機版虛擬控制器（方向鍵與開門鈕） */
    #mobile-controls {
      position: absolute; bottom: 20px; left: 0; width: 100%;
      padding: 0 24px; display: flex; justify-content: space-between; align-items: flex-end;
      pointer-events: none; z-index: 30;
    }
    .dpad {
      display: grid; grid-template-columns: repeat(3, 54px); grid-template-rows: repeat(3, 54px);
      gap: 6px; pointer-events: auto;
    }
    .ctrl-btn {
      background: rgba(255, 255, 255, 0.28); backdrop-filter: blur(4px);
      border: 2px solid rgba(255, 255, 255, 0.65); border-radius: 14px;
      color: #fff; font-size: 22px; font-weight: bold;
      display: flex; align-items: center; justify-content: center;
      box-shadow: 0 4px 10px rgba(0,0,0,0.25); active: scale(0.92);
    }
    .ctrl-btn:active, .ctrl-btn.pressed { background: rgba(56, 189, 248, 0.7); transform: scale(0.94); }
    #btn-up { grid-column: 2; grid-row: 1; }
    #btn-left { grid-column: 1; grid-row: 2; }
    #btn-down { grid-column: 2; grid-row: 2; }
    #btn-right { grid-column: 3; grid-row: 2; }

    #btn-door {
      pointer-events: auto; width: 88px; height: 88px; border-radius: 50%;
      background: rgba(245, 158, 11, 0.85); border: 3px solid #fef08a;
      color: #fff; font-size: 18px; font-weight: bold;
      display: flex; align-items: center; justify-content: center; text-align: center;
      box-shadow: 0 6px 16px rgba(0,0,0,0.35); margin-bottom: 16px;
    }
    #btn-door:active { transform: scale(0.92); background: #d97706; }

    /* 店內遊戲過場轉場遮罩 */
    #game-overlay {
      display: none; position: fixed; inset: 0; background: #000; z-index: 100;
    }
    #game-iframe { width: 100%; height: 100%; border: none; }
  </style>
  <!-- 載入 Three.js CDN -->
  <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
</head>
<body>
  <div id="canvas-container"></div>

  <!-- 左上角資訊面板 -->
  <div id="hud">
    <h1>🕹️ 3D 像素小鎮街區</h1>
    <p>電腦：WASD / 方向鍵移動，空白鍵或 E 開門</p>
    <p id="score-display">目前狀態：尚未挑戰電玩店</p>
  </div>

  <!-- 闖關完成提示 -->
  <div id="clear-banner"></div>

  <!-- 門口互動提示 -->
  <div id="door-prompt">🚪 靠近電玩店門口！按 [E / 空白鍵] 或點擊「開門」</div>

  <!-- 手機觸控按鈕區 -->
  <div id="mobile-controls">
    <div class="dpad">
      <button class="ctrl-btn" id="btn-up">▲</button>
      <button class="ctrl-btn" id="btn-left">◀</button>
      <button class="ctrl-btn" id="btn-down">▼</button>
      <button class="ctrl-btn" id="btn-right">▶</button>
    </div>
    <button id="btn-door">開門<br>互動</button>
  </div>

  <!-- 嵌入 game 資料夾 p5.js 遊戲的容器 -->
  <div id="game-overlay">
    <iframe id="game-iframe" src=""></iframe>
  </div>

  <script>
    // ==========================================
    // 1. 場景、相機與渲染器初始化
    // ==========================================
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87ceeb); // 天空藍背景
    scene.fog = new THREE.Fog(0x87ceeb, 35, 95);   // 遠景霧氣增加空間感

    const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 200);
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    document.getElementById('canvas-container').appendChild(renderer.domElement);

    // 環境光與太陽光（產生立體陰影）
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.65);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xfff5e4, 0.85);
    dirLight.position.set(25, 45, 25);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    dirLight.shadow.camera.near = 1;
    dirLight.shadow.camera.far = 120;
    const d = 40;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    scene.add(dirLight);

    // ==========================================
    // 2. 地面、道路與小鎮邊界圍欄
    // ==========================================
    const TOWN_LIMIT = 28; // 小鎮活動邊界半徑（防止走出小鎮）

    // 草地地面
    const groundGeo = new THREE.PlaneGeometry(70, 70);
    const groundMat = new THREE.MeshLambertMaterial({ color: 0x56a34a });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // 十字柏油道路
    const roadMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
    const roadH = new THREE.Mesh(new THREE.PlaneGeometry(64, 7), roadMat);
    roadH.rotation.x = -Math.PI / 2;
    roadH.position.y = 0.02;
    roadH.receiveShadow = true;
    scene.add(roadH);

    const roadV = new THREE.Mesh(new THREE.PlaneGeometry(7, 64), roadMat);
    roadV.rotation.x = -Math.PI / 2;
    roadV.position.y = 0.02;
    roadV.receiveShadow = true;
    scene.add(roadV);

    // 道路白色虛線標線
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    for (let i = -28; i <= 28; i += 4) {
      if (Math.abs(i) < 4) continue;
      const dashH = new THREE.Mesh(new THREE.PlaneGeometry(2, 0.25), lineMat);
      dashH.rotation.x = -Math.PI / 2;
      dashH.position.set(i, 0.03, 0);
      scene.add(dashH);

      const dashV = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 2), lineMat);
      dashV.rotation.x = -Math.PI / 2;
      dashV.position.set(0, 0.03, i);
      scene.add(dashV);
    }

    // 小鎮邊界白柵欄（視覺提示不可越界）
    const fenceMat = new THREE.MeshLambertMaterial({ color: 0xf1f5f9 });
    for (let p = -TOWN_LIMIT; p <= TOWN_LIMIT; p += 2) {
      const positions = [
        [p, 0.6, -TOWN_LIMIT], [p, 0.6, TOWN_LIMIT],
        [-TOWN_LIMIT, 0.6, p], [TOWN_LIMIT, 0.6, p]
      ];
      positions.forEach(pos => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.2, 0.3), fenceMat);
        post.position.set(...pos);
        post.castShadow = true;
        scene.add(post);
      });
    }

    // ==========================================
    // 3. 碰撞箱陣列與建築物（含電玩店與會轉開的門）
    // ==========================================
    const colliders = []; // 儲存所有建築物與樹幹的碰撞範圍 { minX, maxX, minZ, maxZ }

    // 輔助函式：建立一般民宅
    function createHouse(x, z, w, h, d, wallColor, roofColor) {
      const group = new THREE.Group();
      group.position.set(x, 0, z);

      // 屋身
      const wall = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        new THREE.MeshLambertMaterial({ color: wallColor })
      );
      wall.position.y = h / 2;
      wall.castShadow = true;
      wall.receiveShadow = true;
      group.add(wall);

      // 屋頂（四角錐）
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(Math.max(w, d) * 0.78, h * 0.55, 4),
        new THREE.MeshLambertMaterial({ color: roofColor })
      );
      roof.position.y = h + h * 0.25;
      roof.rotation.y = Math.PI / 4;
      roof.castShadow = true;
      group.add(roof);

      // 裝飾窗戶
      const winMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      const win1 = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 0.1), winMat);
      win1.position.set(-w * 0.25, h * 0.55, d / 2 + 0.05);
      group.add(win1);

      const win2 = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 0.1), winMat);
      win2.position.set(w * 0.25, h * 0.55, d / 2 + 0.05);
      group.add(win2);

      scene.add(group);
      // 加入碰撞箱（外擴 0.6 避免角色貼太近穿模）
      colliders.push({
        minX: x - w / 2 - 0.6,
        maxX: x + w / 2 + 0.6,
        minZ: z - d / 2 - 0.6,
        maxZ: z + d / 2 + 0.6
      });
    }

    // 建立 3 棟一般小鎮房子
    createHouse(-13, -13, 7, 5, 6, 0xfde68a, 0xdc2626); // 左上黃牆紅頂屋
    createHouse(-14, 13, 8, 5.5, 6, 0xbfdbfe, 0x1d4ed8); // 左下藍牆深藍頂屋
    createHouse(14, 13, 7, 5, 7, 0xfbcfe8, 0xbe185d);  // 右下粉牆紫紅頂屋

    // ------------------------------------------
    // 建立第 4 棟重點建築：「電玩店 ARCADE」
    // ------------------------------------------
    const arcadePos = { x: 13, z: -13, w: 9, h: 6.5, d: 7 };
    const arcadeGroup = new THREE.Group();
    arcadeGroup.position.set(arcadePos.x, 0, arcadePos.z);

    // 電玩店深紫色科技感主體
    const arcadeBody = new THREE.Mesh(
      new THREE.BoxGeometry(arcadePos.w, arcadePos.h, arcadePos.d),
      new THREE.MeshLambertMaterial({ color: 0x312e81 })
    );
    arcadeBody.position.y = arcadePos.h / 2;
    arcadeBody.castShadow = true;
    arcadeBody.receiveShadow = true;
    arcadeGroup.add(arcadeBody);

    // 霓虹屋頂裝飾邊框
    const neonTrim = new THREE.Mesh(
      new THREE.BoxGeometry(arcadePos.w + 0.4, 0.4, arcadePos.d + 0.4),
      new THREE.MeshBasicMaterial({ color: 0x06b6d4 })
    );
    neonTrim.position.y = arcadePos.h;
    arcadeGroup.add(neonTrim);

    // 動態繪製「電玩店 ARCADE + 搖桿圖示」高解析看板貼圖
    function createArcadeSignTexture() {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 192;
      const ctx = canvas.getContext('2d');

      // 招牌底色與霓虹邊框
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, 512, 192);
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 12;
      ctx.strokeRect(8, 8, 496, 176);

      // 繪製復古遊戲搖桿圖案
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(42, 110, 70, 36); // 底座
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(72, 65, 10, 45);  // 搖桿軸
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(77, 58, 18, 0, Math.PI * 2); // 紅色球頭
      ctx.fill();

      // 招牌文字
      ctx.fillStyle = '#facc15';
      ctx.font = 'bold 54px "Microsoft JhengHei", sans-serif';
      ctx.fillText('電玩店', 140, 88);

      ctx.fillStyle = '#22d3ee';
      ctx.font = 'bold 38px monospace';
      ctx.fillText('ARCADE GAME', 140, 145);

      return new THREE.CanvasTexture(canvas);
    }

    const signMesh = new THREE.Mesh(
      new THREE.BoxGeometry(6.2, 2.3, 0.35),
      new THREE.MeshBasicMaterial({ map: createArcadeSignTexture() })
    );
    signMesh.position.set(0, arcadePos.h + 1.2, arcadePos.d / 2 + 0.1);
    arcadeGroup.add(signMesh);

    // 店內黑色門框背景（開門後看得到深邃入口）
    const doorFrame = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 3.2),
      new THREE.MeshBasicMaterial({ color: 0x090d16 })
    );
    doorFrame.position.set(0, 1.6, arcadePos.d / 2 + 0.02);
    arcadeGroup.add(doorFrame);

    // 【會真正轉開的門】使用 Pivot 軸心點設在門的左側邊緣
    const doorPivot = new THREE.Group();
    doorPivot.position.set(-1.1, 0, arcadePos.d / 2 + 0.05); // 門軸在左側

    const doorMesh = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 3.2, 0.18),
      new THREE.MeshLambertMaterial({ color: 0xf59e0b })
    );
    doorMesh.position.set(1.1, 1.6, 0); // 讓門板向右延伸，繞左側軸心旋轉
    doorMesh.castShadow = true;

    // 金色門把
    const knob = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    knob.position.set(1.9, 1.5, 0.14);
    doorMesh.add(knob);

    doorPivot.add(doorMesh);
    arcadeGroup.add(doorPivot);
    scene.add(arcadeGroup);

    // 電玩店門口世界座標（供距離判斷與進出定位）
    const ARCADE_DOOR_WORLD = new THREE.Vector3(arcadePos.x, 0, arcadePos.z + arcadePos.d / 2);

    // 電玩店碰撞箱（當門打開並進入店內模式時，允許主角走進門口）
    const arcadeCollider = {
      minX: arcadePos.x - arcadePos.w / 2 - 0.6,
      maxX: arcadePos.x + arcadePos.w / 2 + 0.6,
      minZ: arcadePos.z - arcadePos.d / 2 - 0.6,
      maxZ: arcadePos.z + arcadePos.d / 2 + 0.6,
      isArcade: true
    };
    colliders.push(arcadeCollider);

    // ==========================================
    // 4. 在小鎮周圍種植一些樹木（含樹幹碰撞）
    // ==========================================
    function createTree(x, z) {
      const tree = new THREE.Group();
      tree.position.set(x, 0, z);

      // 樹幹
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.35, 0.5, 2.2, 8),
        new THREE.MeshLambertMaterial({ color: 0x78350f })
      );
      trunk.position.y = 1.1;
      trunk.castShadow = true;
      tree.add(trunk);

      // 兩層圓錐樹冠
      const leavesMat = new THREE.MeshLambertMaterial({ color: 0x15803d });
      const crown1 = new THREE.Mesh(new THREE.ConeGeometry(1.8, 2.8, 8), leavesMat);
      crown1.position.y = 3.0;
      crown1.castShadow = true;
      tree.add(crown1);

      const crown2 = new THREE.Mesh(new THREE.ConeGeometry(1.3, 2.2, 8), leavesMat);
      crown2.position.y = 4.4;
      crown2.castShadow = true;
      tree.add(crown2);

      scene.add(tree);
      colliders.push({ minX: x - 0.7, maxX: x + 0.7, minZ: z - 0.7, maxZ: z + 0.7 });
    }

    const treeSpots = [
      [-6, -6], [-21, -7], [-20, -20], [-7, -21],
      [6, -21], [21, -20], [21, -6],
      [-6, 6], [-21, 7], [-20, 21],
      [6, 7], [21, 7], [20, 21]
    ];
    treeSpots.forEach(([tx, tz]) => createTree(tx, tz));

    // ==========================================
    // 5. 建立 3D 主角（含可擺動的手臂與雙腿）
    // ==========================================
    const player = new THREE.Group();
    player.position.set(0, 0, 6); // 初始位置在十字路口南側

    // 身體
    const bodyMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 1.1, 0.55),
      new THREE.MeshLambertMaterial({ color: 0x2563eb })
    );
    bodyMesh.position.y = 1.35;
    bodyMesh.castShadow = true;
    player.add(bodyMesh);

    // 頭部與帽子
    const headMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.75, 0.75),
      new THREE.MeshLambertMaterial({ color: 0xfde047 })
    );
    headMesh.position.y = 2.35;
    headMesh.castShadow = true;
    player.add(headMesh);

    const capMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.82, 0.25, 0.9),
      new THREE.MeshLambertMaterial({ color: 0xef4444 })
    );
    capMesh.position.set(0, 2.75, 0.05);
    player.add(capMesh);

    // 眼睛（辨識正面朝向）
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.08), eyeMat);
    eyeL.position.set(-0.18, 2.4, 0.38);
    const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.08), eyeMat);
    eyeR.position.set(0.18, 2.4, 0.38);
    player.add(eyeL, eyeR);

    // 建立可繞肩膀/髖部擺動的四肢輔助函式
    function createLimb(w, h, d, color, pivotX, pivotY, offsetY) {
      const pivot = new THREE.Group();
      pivot.position.set(pivotX, pivotY, 0);
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        new THREE.MeshLambertMaterial({ color })
      );
      mesh.position.y = offsetY;
      mesh.castShadow = true;
      pivot.add(mesh);
      player.add(pivot);
      return pivot;
    }

    const leftArm  = createLimb(0.28, 0.9, 0.28, 0xfde047, -0.62, 1.85, -0.4);
    const rightArm = createLimb(0.28, 0.9, 0.28, 0xfde047,  0.62, 1.85, -0.4);
    const leftLeg  = createLimb(0.32, 0.85, 0.32, 0x1e293b, -0.24, 0.85, -0.42);
    const rightLeg = createLimb(0.32, 0.85, 0.32, 0x1e293b,  0.24, 0.85, -0.42);

    scene.add(player);

    // ==========================================
    // 6. 控制狀態與事件監聽（鍵盤 + 手機觸控）
    // ==========================================
    const keys = { up: false, down: false, left: false, right: false };
    let doorState = 'closed'; // 'closed' | 'opening' | 'entering' | 'exiting'
    let doorAngle = 0;        // 門旋轉角度（弧度）
    let walkTime = 0;         // 走路手腳擺動計時器
    let isInsideGame = false; // 是否正在玩 p5.js 遊戲

    // 觸發開門動作
    function triggerOpenDoor() {
      if (isInsideGame || doorState !== 'closed') return;
      const dist = player.position.distanceTo(ARCADE_DOOR_WORLD);
      if (dist < 4.2) {
        doorState = 'opening'; // 開始轉開門
      }
    }

    // 鍵盤按下與放開
    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyW' || e.code === 'ArrowUp') keys.up = true;
      if (e.code === 'KeyS' || e.code === 'ArrowDown') keys.down = true;
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') keys.left = true;
      if (e.code === 'KeyD' || e.code === 'ArrowRight') keys.right = true;
      if (e.code === 'Space' || e.code === 'KeyE') triggerOpenDoor();
    });
    window.addEventListener('keyup', (e) => {
      if (e.code === 'KeyW' || e.code === 'ArrowUp') keys.up = false;
      if (e.code === 'KeyS' || e.code === 'ArrowDown') keys.down = false;
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') keys.left = false;
      if (e.code === 'KeyD' || e.code === 'ArrowRight') keys.right = false;
    });

    // 綁定手機觸控方向按鈕
    function bindTouchBtn(id, keyName) {
      const btn = document.getElementById(id);
      const press = (e) => { e.preventDefault(); keys[keyName] = true; btn.classList.add('pressed'); };
      const release = (e) => { e.preventDefault(); keys[keyName] = false; btn.classList.remove('pressed'); };
      btn.addEventListener('touchstart', press, { passive: false });
      btn.addEventListener('touchend', release, { passive: false });
      btn.addEventListener('mousedown', press);
      btn.addEventListener('mouseup', release);
      btn.addEventListener('mouseleave', release);
    }
    bindTouchBtn('btn-up', 'up');
    bindTouchBtn('btn-down', 'down');
    bindTouchBtn('btn-left', 'left');
    bindTouchBtn('btn-right', 'right');

    // 手機開門按鈕
    const btnDoor = document.getElementById('btn-door');
    btnDoor.addEventListener('touchstart', (e) => { e.preventDefault(); triggerOpenDoor(); }, { passive: false });
    btnDoor.addEventListener('click', triggerOpenDoor);

    // ==========================================
    // 7. 進出電玩店與 p5.js 遊戲切換邏輯
    // ==========================================
    const gameOverlay = document.getElementById('game-overlay');
    const gameIframe = document.getElementById('game-iframe');

    // 進入店內：載入 game/index.html
    function enterArcadeGame() {
      isInsideGame = true;
      keys.up = keys.down = keys.left = keys.right = false;
      gameIframe.src = './game/index.html';
      gameOverlay.style.display = 'block';
    }

    // 監聽來自 game/index.html 的過關破關訊息
    window.addEventListener('message', (event) => {
      if (event.data && event.data.type === 'ARCADE_CLEAR') {
        const finalScore = event.data.score || 0;

        // 關閉遊戲畫面，回到 3D 小鎮
        gameOverlay.style.display = 'none';
        gameIframe.src = '';
        isInsideGame = false;

        // 設定主角從電玩店門口跑出來
        player.position.set(ARCADE_DOOR_WORLD.x, 0, ARCADE_DOOR_WORLD.z - 0.5);
        player.rotation.y = 0; // 朝向南方（門外）
        doorAngle = -Math.PI * 0.6; // 門保持敞開讓主角跑出來
        doorPivot.rotation.y = doorAngle;
        doorState = 'exiting'; // 啟動跑出門動畫

        // 畫面上顯示闖關完成與得分
        document.getElementById('score-display').textContent = `🏆 電玩店已破關！最終得分：${finalScore} 分`;
        const banner = document.getElementById('clear-banner');
        banner.textContent = `🎉 恭喜闖關完成！獲得總分：${finalScore} 分！`;
        banner.style.display = 'block';
        setTimeout(() => { banner.style.display = 'none'; }, 7000);
      }
    });

    // ==========================================
    // 8. 碰撞檢測函式（防止穿屋與走出小鎮）
    // ==========================================
    function canMoveTo(nx, nz) {
      // 檢查小鎮外圍邊界
      if (nx < -TOWN_LIMIT + 1 || nx > TOWN_LIMIT - 1 || nz < -TOWN_LIMIT + 1 || nz > TOWN_LIMIT - 1) {
        return false;
      }
      // 檢查所有房子與樹木碰撞箱
      for (const box of colliders) {
        if (nx > box.minX && nx < box.maxX && nz > box.minZ && nz < box.maxZ) {
          return false;
        }
      }
      return true;
    }

    // ==========================================
    // 9. 主遊戲迴圈（動畫、物理與相機跟隨）
    // ==========================================
    const clock = new THREE.Clock();
    const doorPrompt = document.getElementById('door-prompt');

    function animate() {
      requestAnimationFrame(animate);
      if (isInsideGame) return; // 在店內玩遊戲時暫停小鎮運算

      const dt = Math.min(clock.getDelta(), 0.05);
      let isMoving = false;

      // 狀態 A：門正在轉開
      if (doorState === 'opening') {
        doorAngle -= dt * 3.2; // 門向外旋轉打開
        if (doorAngle <= -Math.PI * 0.6) {
          doorAngle = -Math.PI * 0.6;
          doorState = 'entering'; // 門全開後，讓主角自動走進店裡
        }
        doorPivot.rotation.y = doorAngle;
      }
      // 狀態 B：門開好了，主角自動走進電玩店
      else if (doorState === 'entering') {
        isMoving = true;
        const target = new THREE.Vector3(ARCADE_DOOR_WORLD.x, 0, ARCADE_DOOR_WORLD.z - 1.2);
        const dir = new THREE.Vector3().subVectors(target, player.position);
        if (dir.length() > 0.25) {
          dir.normalize();
          player.position.addScaledVector(dir, 5.5 * dt);
          player.rotation.y = Math.atan2(dir.x, dir.z);
        } else {
          doorState = 'closed';
          doorAngle = 0;
          doorPivot.rotation.y = 0;
          enterArcadeGame(); // 切換到 p5.js 遊戲
        }
      }
      // 狀態 C：破關後主角從電玩店門跑出來
      else if (doorState === 'exiting') {
        isMoving = true;
        const exitTargetZ = ARCADE_DOOR_WORLD.z + 3.2;
        if (player.position.z < exitTargetZ) {
          player.position.z += 7.5 * dt; // 快速跑出來
          player.rotation.y = 0;
        } else {
          // 跑出來後自動把門關上
          doorAngle += dt * 3.0;
          if (doorAngle >= 0) {
            doorAngle = 0;
            doorState = 'closed';
          }
          doorPivot.rotation.y = doorAngle;
        }
      }
      // 狀態 D：玩家自由控制主角在小鎮走動
      else {
        let moveX = 0;
        let moveZ = 0;
        if (keys.up) moveZ -= 1;
        if (keys.down) moveZ += 1;
        if (keys.left) moveX -= 1;
        if (keys.right) moveX += 1;

        if (moveX !== 0 || moveZ !== 0) {
          isMoving = true;
          const len = Math.hypot(moveX, moveZ);
          moveX /= len;
          moveZ /= len;

          const speed = 8.0 * dt;
          const nextX = player.position.x + moveX * speed;
          const nextZ = player.position.z + moveZ * speed;

          // 分軸檢查碰撞，讓角色貼牆時能滑動而不卡死
          if (canMoveTo(nextX, player.position.z)) player.position.x = nextX;
          if (canMoveTo(player.position.x, nextZ)) player.position.z = nextZ;

          // 角色平滑轉向移動方向
          const targetRot = Math.atan2(moveX, moveZ);
          player.rotation.y = targetRot;
        }

        // 檢查是否靠近電玩店門口，顯示開門提示
        const distToDoor = player.position.distanceTo(ARCADE_DOOR_WORLD);
        doorPrompt.style.display = distToDoor < 4.2 ? 'block' : 'none';
      }

      // 主角走路時手腳擺動動畫
      if (isMoving) {
        walkTime += dt * 12;
        const swing = Math.sin(walkTime) * 0.65;
        leftLeg.rotation.x = swing;
        rightLeg.rotation.x = -swing;
        leftArm.rotation.x = -swing * 0.85;
        rightArm.rotation.x = swing * 0.85;
      } else {
        // 站立時手腳恢復自然垂放
        leftLeg.rotation.x *= 0.8;
        rightLeg.rotation.x *= 0.8;
        leftArm.rotation.x *= 0.8;
        rightArm.rotation.x *= 0.8;
      }

      // 第三人稱相機平滑跟隨在主角後方
      const idealCamPos = new THREE.Vector3(
        player.position.x,
        player.position.y + 7.5,
        player.position.z + 11.5
      );
      camera.position.lerp(idealCamPos, 0.1);
      camera.lookAt(player.position.x, player.position.y + 1.5, player.position.z);

      renderer.render(scene, camera);
    }

    // 視窗縮放自適應
    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });

    animate();
  </script>
</body>
</html>
```
:::
::::

![貼圖_1]()

---


## 作業檢核清單

> 完成 5 / 8 項（打包時間：2026/12/15 11:28:41）

- [x] 有詢問 AI 的筆記紀錄（1 段）
- [x] 驗收條件全部通過（5 / 5）
- [ ] 筆記有網頁截圖（0 張）
- [x] 反思三題都寫了（3 / 3）
- [x] GitHub Pages 網址打得開，電腦和手機都能玩　*自行勾選*
- [x] 程式每一段都有中文註解　*自行勾選*
- [ ] 筆記裡有每一次詢問 AI 的提示和截圖　*自行勾選*
- [ ] 繳交資料夾已上傳到學校作業區　*自行勾選*
