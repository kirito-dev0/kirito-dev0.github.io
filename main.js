(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var data = null;
  var ICONS = {};
  var HOME_ORDER = [];
  var UTILITY_ICONS = {};

  function iconTile(src) {
    return (
      '<img class="app-icon-img" src="' +
      src +
      '" alt="" draggable="false" width="100" height="100">'
    );
  }

  function buildIconsFromData(resume) {
    ICONS = {};
    HOME_ORDER = [];
    UTILITY_ICONS = {};
    (resume.icons || []).forEach(function (item) {
      if (!item || !item.key) return;
      HOME_ORDER.push(item.key);
      ICONS[item.key] = {
        label: item.label || item.key,
        utility: !!item.utility,
        tile: iconTile(item.src || "")
      };
      if (item.utility) UTILITY_ICONS[item.key] = true;
    });
  }


  var els = {
    opening: document.getElementById("opening"),
    typeName: document.getElementById("type-name"),
    typeTitle: document.getElementById("type-title"),
    typePhone: document.getElementById("type-phone"),
    stage: document.getElementById("stage"),
    phone: document.getElementById("phone"),
    phoneScreen: document.getElementById("phone-screen"),
    screenGhost: document.getElementById("screen-ghost"),
    screenGhostInner: document.getElementById("screen-ghost-inner"),
    screenGhostName: document.getElementById("screen-ghost-name"),
    screenGhostTitle: document.getElementById("screen-ghost-title"),
    screenGhostPhone: document.getElementById("screen-ghost-phone"),
    swipeUnlockHint: document.getElementById("swipe-unlock-hint"),
    openingInner: document.querySelector(".opening-inner"),
    iconGrid: document.getElementById("icon-grid"),
    dynamicIsland: document.getElementById("dynamic-island"),
    islandIdle: document.getElementById("island-idle"),
    islandLive: document.getElementById("island-live"),
    islandLiveText: document.getElementById("island-live-text"),
    lockScreen: document.getElementById("lock-screen"),
    lockName: document.getElementById("lock-name"),
    lockRole: document.getElementById("lock-role"),
    lockPhone: document.getElementById("lock-phone"),
    lockNotifications: document.getElementById("lock-notifications"),
    lockHint: document.getElementById("lock-hint"),
    chapter: document.getElementById("chapter"),
    chapterPane: document.getElementById("chapter-pane"),
    chapterIndex: document.getElementById("chapter-index"),
    chapterTime: document.getElementById("chapter-time"),
    chapterOrg: document.getElementById("chapter-org"),
    chapterDept: document.getElementById("chapter-dept"),
    chapterBody: document.getElementById("chapter-body"),
    chapterPage: document.getElementById("chapter-page"),
    btnNext: document.getElementById("btn-next"),
    skills: document.getElementById("skills"),
    skillsTitle: document.getElementById("skills-title"),
    skillsSummary: document.getElementById("skills-summary"),
    skillsGroups: document.getElementById("skills-groups"),
    btnSkillsBack: document.getElementById("btn-skills-back"),
    closing: document.getElementById("closing"),
    closingTitle: document.getElementById("closing-title"),
    closingName: document.getElementById("closing-name"),
    closingPhone: document.getElementById("closing-phone"),
    closingEmail: document.getElementById("closing-email"),
    closingGithub: document.getElementById("closing-github"),
    btnRestart: document.getElementById("btn-restart"),
    appSheet: document.getElementById("app-sheet"),
    appSheetBack: document.getElementById("app-sheet-back"),
    appSheetBarTitle: document.getElementById("app-sheet-bar-title"),
    appSheetIcon: document.getElementById("app-sheet-icon"),
    appSheetTag: document.getElementById("app-sheet-tag"),
    appSheetOrg: document.getElementById("app-sheet-org"),
    appSheetDept: document.getElementById("app-sheet-dept"),
    appSheetTime: document.getElementById("app-sheet-time"),
    appSheetMetric: document.getElementById("app-sheet-metric"),
    appSheetHighlights: document.getElementById("app-sheet-highlights"),
    appSheetStack: document.getElementById("app-sheet-stack"),
    snakeApp: document.getElementById("snake-app"),
    snakeBack: document.getElementById("snake-back"),
    snakeCanvas: document.getElementById("snake-canvas"),
    snakeScore: document.getElementById("snake-score"),
    snakeBest: document.getElementById("snake-best"),
    snakeOverlay: document.getElementById("snake-overlay"),
    snakeOverlayTitle: document.getElementById("snake-overlay-title"),
    snakeOverlayHint: document.getElementById("snake-overlay-hint"),
    snakeStart: document.getElementById("snake-start")
  };

  var state = {
    phase: "opening",
    chapterIndex: -1,
    busy: false,
    visited: {},
    view: "none",
    returnView: "closing",
    appSheetOpen: false,
    snakeOpen: false
  };

  function wait(ms) {
    return new Promise(function (resolve) {
      setTimeout(resolve, ms);
    });
  }

  function nextFrame() {
    return new Promise(function (resolve) {
      var done = false;
      function finish() {
        if (done) return;
        done = true;
        resolve();
      }
      requestAnimationFrame(function () {
        requestAnimationFrame(finish);
      });
      setTimeout(finish, 48);
    });
  }

  function typeText(el, text, msPerChar) {
    return new Promise(function (resolve) {
      if (reduceMotion) {
        el.textContent = text;
        resolve();
        return;
      }
      var i = 0;
      el.textContent = "";
      function tick() {
        i += 1;
        el.textContent = text.slice(0, i);
        if (i >= text.length) {
          resolve();
          return;
        }
        setTimeout(tick, msPerChar);
      }
      setTimeout(tick, msPerChar);
    });
  }

  function buildHome() {
    els.iconGrid.innerHTML = "";
    HOME_ORDER.forEach(function (key) {
      var icon = ICONS[key];
      var item = document.createElement("button");
      item.type = "button";
      item.className = "app-icon" + (icon.utility ? " is-utility" : "");
      item.dataset.icon = key;
      item.setAttribute("aria-label", icon.label);
      // 彩蛋 App 导览结束前不可点，初始即置灰
      if (icon.utility) item.classList.add("is-dim");
      item.innerHTML =
        '<div class="app-icon-tile" id="icon-tile-' + key + '">' + icon.tile + "</div>" +
        '<span class="app-icon-label">' + icon.label + "</span>";
      item.addEventListener("click", function (e) {
        e.preventDefault();
        onIconClick(key);
      });
      els.iconGrid.appendChild(item);
    });
  }

  function firstChapterIndexForIcon(iconKey) {
    return data.chapters.findIndex(function (c) {
      return c.icon === iconKey;
    });
  }

  function setIconsInteractive(on) {
    els.iconGrid.classList.toggle("is-interactive", !!on);
  }

  function onIconClick(iconKey) {
    if (state.busy) return;
    if (UTILITY_ICONS[iconKey]) {
      if (state.phase !== "tour" && state.phase !== "browse") return;
      if (iconKey === "snake") {
        if (state.phase !== "browse") return;
        closeAppSheet(true);
        openSnakeApp();
      }
      return;
    }
    if (state.phase !== "browse") return;
    var idx = firstChapterIndexForIcon(iconKey);
    if (idx < 0) return;
    closeSnakeApp(true);
    openAppSheet(idx);
  }

  els.iconGrid.addEventListener("click", function (e) {
    var target = e.target && e.target.closest ? e.target.closest(".app-icon") : null;
    if (!target || !els.iconGrid.contains(target)) return;
    onIconClick(target.dataset.icon);
  });

  function groupChapters(group) {
    return data.chapters.filter(function (c) {
      return c.group === group;
    });
  }

  function pageInfo(chapter) {
    var siblings = groupChapters(chapter.group);
    var idx = siblings.findIndex(function (c) {
      return c.id === chapter.id;
    });
    return {
      total: siblings.length,
      current: idx + 1,
      index: idx
    };
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function markVisited(iconKey) {
    state.visited[iconKey] = true;
  }

  function setIconFocus(activeKey) {
    Array.prototype.forEach.call(els.iconGrid.querySelectorAll(".app-icon"), function (node) {
      var key = node.dataset.icon;
      var isActive = activeKey && key === activeKey;
      var isUtility = !!UTILITY_ICONS[key];
      node.classList.toggle("is-active", !!isActive);
      // 导览期工具 App 也不能点，一并置灰；自由浏览后再亮起
      if (isUtility) {
        node.classList.toggle("is-dim", state.phase !== "browse");
      } else {
        node.classList.toggle("is-dim", !!activeKey && !isActive);
      }
    });
  }

  function clearIconFocus() {
    Array.prototype.forEach.call(els.iconGrid.querySelectorAll(".app-icon"), function (node) {
      var isUtility = !!UTILITY_ICONS[node.dataset.icon];
      node.classList.remove("is-active");
      if (isUtility) {
        node.classList.toggle("is-dim", state.phase !== "browse");
      } else {
        node.classList.remove("is-dim");
      }
    });
  }

  function hideChapterContent() {
    els.chapter.classList.remove("is-in");
    els.closing.classList.remove("is-in");
    els.skills.classList.remove("is-in");
    if (els.lockHint) els.lockHint.classList.remove("is-in");
  }

  function buildLockNotifications() {
    var notes = data.notifications || [];
    els.lockNotifications.innerHTML = notes
      .map(function (note) {
        return (
          '<button type="button" class="lock-note">' +
          '<div class="lock-note-top">' +
          '<span class="lock-note-app">' +
          escapeHtml(note.app || "") +
          "</span>" +
          '<span class="lock-note-time">' +
          escapeHtml(note.time || "") +
          "</span>" +
          "</div>" +
          '<div class="lock-note-title">' +
          escapeHtml(note.title || "") +
          "</div>" +
          '<div class="lock-note-body">' +
          escapeHtml(note.body || "") +
          "</div>" +
          "</button>"
        );
      })
      .join("");
  }

  function showLockHint() {
    els.chapter.hidden = true;
    els.skills.hidden = true;
    els.closing.hidden = true;
    els.lockHint.hidden = false;
    els.lockHint.classList.remove("is-in");
    els.chapterPane.classList.remove("is-lit");
    void els.lockHint.offsetWidth;
    els.lockHint.classList.add("is-in");
  }

  function setIslandLive(text) {
    if (!text) {
      els.dynamicIsland.classList.remove("is-live");
      els.islandLive.hidden = true;
      els.islandLiveText.textContent = "";
      return;
    }
    els.islandLiveText.textContent = text;
    els.islandLive.hidden = false;
    els.dynamicIsland.classList.add("is-live");
  }

  function islandLabelForChapter(chapter) {
    if (chapter.detail && chapter.detail.island) return chapter.detail.island;
    var name = chapter.org || "";
    if (name.length > 6) name = name.slice(0, 6);
    return chapter.index + " · " + name;
  }

  function fillAppSheet(chapter) {
    if (!els.appSheet) return;
    var detail = chapter.detail || {};
    var icon = ICONS[chapter.icon] || {};
    var panel = els.appSheet.querySelector(".app-sheet-panel");
    if (panel) {
      panel.style.setProperty("--sheet-accent", chapter.accent || "#4f6ef7");
    }

    els.appSheetBarTitle.textContent = icon.label || chapter.org || "";
    els.appSheetIcon.innerHTML = icon.tile || "";
    els.appSheetTag.textContent = detail.heroTag || chapter.dept || "";
    els.appSheetOrg.textContent = chapter.org || "";
    els.appSheetDept.textContent = chapter.dept || "";
    els.appSheetTime.textContent = chapter.time || "";

    if (detail.metric) {
      els.appSheetMetric.hidden = false;
      els.appSheetMetric.textContent = detail.metric;
    } else {
      els.appSheetMetric.hidden = true;
      els.appSheetMetric.textContent = "";
    }

    var highlights = detail.highlights || [];
    els.appSheetHighlights.innerHTML = highlights
      .map(function (line) {
        return "<li>" + escapeHtml(line) + "</li>";
      })
      .join("");
    var highlightsSection = els.appSheetHighlights.closest
      ? els.appSheetHighlights.closest(".app-sheet-section")
      : null;
    if (highlightsSection) highlightsSection.hidden = !highlights.length;

    var stack = detail.stack || [];
    els.appSheetStack.innerHTML = stack
      .map(function (tag) {
        return '<span class="app-sheet-chip">' + escapeHtml(tag) + "</span>";
      })
      .join("");
    var stackSection = els.appSheetStack.closest
      ? els.appSheetStack.closest(".app-sheet-section")
      : null;
    if (stackSection) stackSection.hidden = !stack.length;
  }

  async function openAppSheet(index) {
    if (!els.appSheet || state.busy) return;
    var chapter = data.chapters[index];
    if (!chapter) return;

    state.busy = true;
    try {
      state.phase = "browse";
      state.chapterIndex = index;
      markVisited(chapter.icon);
      setIconFocus(chapter.icon);
      setIconsInteractive(true);

      fillAppSheet(chapter);
      fillChapterContent(chapter, index === data.chapters.length - 1);
      els.chapter.classList.add("is-in");
      setIslandLive(islandLabelForChapter(chapter));

      els.appSheet.hidden = false;
      els.phoneScreen.classList.add("is-app-open");
      state.appSheetOpen = true;
      await nextFrame();
      els.appSheet.classList.add("is-open");
      await wait(reduceMotion ? 0 : 320);
    } finally {
      state.busy = false;
    }
  }

  async function closeAppSheet(instant) {
    if (!els.appSheet || !state.appSheetOpen) return;
    state.appSheetOpen = false;
    els.appSheet.classList.remove("is-open");
    if (!state.snakeOpen) els.phoneScreen.classList.remove("is-app-open");
    if (!instant && !reduceMotion) await wait(280);
    els.appSheet.hidden = true;
    if (state.phase === "browse" && state.view !== "skills" && !state.snakeOpen) {
      setIslandLive("自由浏览");
    }
  }

  var snakeGame = {
    cols: 12,
    rows: 16,
    tickMs: 140,
    timer: 0,
    running: false,
    dir: { x: 1, y: 0 },
    nextDir: { x: 1, y: 0 },
    snake: [],
    food: { x: 0, y: 0 },
    score: 0,
    best: 0,
    swipe: { x: 0, y: 0, active: false }
  };

  function loadSnakeBest() {
    try {
      var n = parseInt(localStorage.getItem("resume-snake-best") || "0", 10);
      snakeGame.best = isNaN(n) ? 0 : n;
    } catch (e) {
      snakeGame.best = 0;
    }
    if (els.snakeBest) els.snakeBest.textContent = String(snakeGame.best);
  }

  function saveSnakeBest() {
    if (snakeGame.score > snakeGame.best) {
      snakeGame.best = snakeGame.score;
      if (els.snakeBest) els.snakeBest.textContent = String(snakeGame.best);
      try {
        localStorage.setItem("resume-snake-best", String(snakeGame.best));
      } catch (e) {}
    }
  }

  function snakeCellKey(x, y) {
    return x + "," + y;
  }

  function placeSnakeFood() {
    var used = {};
    snakeGame.snake.forEach(function (p) {
      used[snakeCellKey(p.x, p.y)] = true;
    });
    var free = [];
    var x;
    var y;
    for (y = 0; y < snakeGame.rows; y += 1) {
      for (x = 0; x < snakeGame.cols; x += 1) {
        if (!used[snakeCellKey(x, y)]) free.push({ x: x, y: y });
      }
    }
    if (!free.length) {
      snakeGame.food = { x: -1, y: -1 };
      return;
    }
    snakeGame.food = free[Math.floor(Math.random() * free.length)];
  }

  function resetSnakeRound() {
    var midY = Math.floor(snakeGame.rows / 2);
    snakeGame.snake = [
      { x: 3, y: midY },
      { x: 2, y: midY },
      { x: 1, y: midY }
    ];
    snakeGame.dir = { x: 1, y: 0 };
    snakeGame.nextDir = { x: 1, y: 0 };
    snakeGame.score = 0;
    if (els.snakeScore) els.snakeScore.textContent = "0";
    placeSnakeFood();
  }

  function fillRoundRect(ctx, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
    ctx.fill();
  }

  function drawSnakeBoard() {
    var canvas = els.snakeCanvas;
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    var w = canvas.width;
    var h = canvas.height;
    var cw = w / snakeGame.cols;
    var ch = h / snakeGame.rows;
    var i;

    ctx.fillStyle = "#0d1a14";
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = "rgba(61, 220, 132, 0.08)";
    ctx.lineWidth = 1;
    for (i = 1; i < snakeGame.cols; i += 1) {
      ctx.beginPath();
      ctx.moveTo(i * cw, 0);
      ctx.lineTo(i * cw, h);
      ctx.stroke();
    }
    for (i = 1; i < snakeGame.rows; i += 1) {
      ctx.beginPath();
      ctx.moveTo(0, i * ch);
      ctx.lineTo(w, i * ch);
      ctx.stroke();
    }

    if (snakeGame.food.x >= 0) {
      ctx.fillStyle = "#ffe566";
      fillRoundRect(
        ctx,
        snakeGame.food.x * cw + 2,
        snakeGame.food.y * ch + 2,
        cw - 4,
        ch - 4,
        4
      );
    }

    snakeGame.snake.forEach(function (p, idx) {
      ctx.fillStyle = idx === 0 ? "#7dffb0" : "#3ddc84";
      fillRoundRect(ctx, p.x * cw + 1.5, p.y * ch + 1.5, cw - 3, ch - 3, 3.5);
    });
  }

  function showSnakeOverlay(title, hint, btnText) {
    if (!els.snakeOverlay) return;
    els.snakeOverlay.hidden = false;
    els.snakeOverlay.classList.add("is-show");
    if (els.snakeOverlayTitle) els.snakeOverlayTitle.textContent = title;
    if (els.snakeOverlayHint) els.snakeOverlayHint.textContent = hint;
    if (els.snakeStart) els.snakeStart.textContent = btnText || "开始";
  }

  function hideSnakeOverlay() {
    if (!els.snakeOverlay) return;
    els.snakeOverlay.classList.remove("is-show");
    els.snakeOverlay.hidden = true;
  }

  function stopSnakeLoop() {
    if (snakeGame.timer) {
      clearInterval(snakeGame.timer);
      snakeGame.timer = 0;
    }
    snakeGame.running = false;
  }

  function endSnakeGame() {
    stopSnakeLoop();
    saveSnakeBest();
    showSnakeOverlay("游戏结束", "得分 " + snakeGame.score, "再来一局");
    setIslandLive("贪吃蛇 · " + snakeGame.score);
  }

  function snakeTick() {
    if (!snakeGame.running) return;
    snakeGame.dir = snakeGame.nextDir;
    var head = snakeGame.snake[0];
    var nx = head.x + snakeGame.dir.x;
    var ny = head.y + snakeGame.dir.y;
    if (nx < 0 || ny < 0 || nx >= snakeGame.cols || ny >= snakeGame.rows) {
      endSnakeGame();
      return;
    }
    var hit = snakeGame.snake.some(function (p) {
      return p.x === nx && p.y === ny;
    });
    if (hit) {
      endSnakeGame();
      return;
    }
    snakeGame.snake.unshift({ x: nx, y: ny });
    if (nx === snakeGame.food.x && ny === snakeGame.food.y) {
      snakeGame.score += 1;
      if (els.snakeScore) els.snakeScore.textContent = String(snakeGame.score);
      placeSnakeFood();
      if (snakeGame.food.x < 0) {
        endSnakeGame();
        return;
      }
    } else {
      snakeGame.snake.pop();
    }
    drawSnakeBoard();
  }

  function setSnakeDir(dx, dy) {
    if (snakeGame.dir.x + dx === 0 && snakeGame.dir.y + dy === 0) return;
    snakeGame.nextDir = { x: dx, y: dy };
  }

  function startSnakeGame() {
    stopSnakeLoop();
    resetSnakeRound();
    hideSnakeOverlay();
    drawSnakeBoard();
    snakeGame.running = true;
    setIslandLive("贪吃蛇");
    snakeGame.timer = setInterval(snakeTick, snakeGame.tickMs);
  }

  function openSnakeApp() {
    if (!els.snakeApp || state.busy) return;
    state.snakeOpen = true;
    loadSnakeBest();
    stopSnakeLoop();
    resetSnakeRound();
    drawSnakeBoard();
    showSnakeOverlay("彩蛋游戏", "滑动 / 方向键 / 下方按钮", "开始");
    els.snakeApp.hidden = false;
    els.phoneScreen.classList.add("is-app-open");
    requestAnimationFrame(function () {
      els.snakeApp.classList.add("is-open");
    });
    setIslandLive("贪吃蛇");
  }

  async function closeSnakeApp(instant) {
    if (!els.snakeApp || !state.snakeOpen) return;
    stopSnakeLoop();
    state.snakeOpen = false;
    els.snakeApp.classList.remove("is-open");
    if (!state.appSheetOpen) els.phoneScreen.classList.remove("is-app-open");
    if (!instant && !reduceMotion) await wait(240);
    els.snakeApp.hidden = true;
    if (state.phase === "browse" && state.view !== "skills" && !state.appSheetOpen) {
      setIslandLive("自由浏览");
    }
  }

  async function showLockScreen(options) {
    var opts = options || {};
    els.lockName.textContent = data.name || "";
    els.lockRole.textContent = data.title || "";
    if (els.lockPhone) {
      els.lockPhone.textContent = data.phone || "";
      els.lockPhone.hidden = !data.phone;
    }
    buildLockNotifications();
    els.lockScreen.hidden = false;
    els.lockScreen.classList.remove("is-leaving");
    els.phoneScreen.classList.add("is-locked");
    setIslandLive("");
    if (!opts.skipHint) showLockHint();
  }

  var ghostSyncRaf = 0;

  function resetPhoneMotion() {
    if (swipeDrag && swipeDrag.raf) {
      cancelAnimationFrame(swipeDrag.raf);
      swipeDrag.raf = 0;
    }
    els.phone.style.transform = "";
    els.phone.style.opacity = "";
    els.phone.style.removeProperty("--rise-y");
    els.phone.style.removeProperty("--drag-y");
  }

  function syncScreenGhost() {
    if (!els.screenGhostInner || !els.openingInner || !els.phoneScreen) return;
    var src = els.openingInner.getBoundingClientRect();
    var dst = els.phoneScreen.getBoundingClientRect();
    // 相对屏幕定位，抵消手机 transform，让白字始终叠在开场文字上
    els.screenGhostInner.style.top = src.top - dst.top + "px";
    els.screenGhostInner.style.left = src.left - dst.left + "px";
    els.screenGhostInner.style.width = src.width + "px";
  }

  function startGhostSync() {
    stopGhostSync();
    function tick() {
      syncScreenGhost();
      ghostSyncRaf = requestAnimationFrame(tick);
    }
    syncScreenGhost();
    ghostSyncRaf = requestAnimationFrame(tick);
  }

  function stopGhostSync() {
    if (ghostSyncRaf) {
      cancelAnimationFrame(ghostSyncRaf);
      ghostSyncRaf = 0;
    }
  }

  function showScreenGhost() {
    if (!els.screenGhost) return;
    els.screenGhostName.textContent = data.name || "";
    els.screenGhostTitle.textContent = data.title || "";
    if (els.screenGhostPhone) {
      els.screenGhostPhone.textContent = data.phone || "";
      els.screenGhostPhone.hidden = !data.phone;
    }
    els.screenGhost.hidden = false;
    els.phoneScreen.classList.add("is-locked");
    setIslandLive("");
    startGhostSync();
  }

  function hideScreenGhost() {
    stopGhostSync();
    if (els.screenGhost) els.screenGhost.hidden = true;
  }

  var swipeDrag = {
    active: false,
    bound: false,
    done: false,
    pointerId: null,
    startY: 0,
    startX: 0,
    dragY: 0,
    latestDy: 0,
    raf: 0
  };

  function setSwipeDrag(dy) {
    var y = Math.min(24, Math.max(-140, dy));
    swipeDrag.dragY = y;
    var p = Math.min(1, Math.max(0, -y / 110));
    els.phone.style.setProperty("--drag-y", y + "px");
    if (els.swipeUnlockHint) {
      els.swipeUnlockHint.style.setProperty("--swipe-p", String(p));
    }
    return p;
  }

  function flushSwipeDrag() {
    swipeDrag.raf = 0;
    setSwipeDrag(swipeDrag.latestDy);
  }

  function onSwipePointerDown(e) {
    if (state.phase !== "hero" || state.busy || swipeDrag.done) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    swipeDrag.active = true;
    swipeDrag.pointerId = e.pointerId;
    swipeDrag.startY = e.clientY;
    swipeDrag.startX = e.clientX;
    swipeDrag.dragY = 0;
    swipeDrag.latestDy = 0;
    els.phone.classList.add("is-dragging");
    els.phone.style.setProperty("--drag-y", "0px");
    try {
      els.phone.setPointerCapture(e.pointerId);
    } catch (err) {}
  }

  function onSwipePointerMove(e) {
    if (!swipeDrag.active || swipeDrag.done) return;
    if (e.pointerId !== swipeDrag.pointerId) return;
    var dy = e.clientY - swipeDrag.startY;
    var dx = e.clientX - swipeDrag.startX;
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dy) < 10) return;
    e.preventDefault();
    swipeDrag.latestDy = dy;
    if (!swipeDrag.raf) swipeDrag.raf = requestAnimationFrame(flushSwipeDrag);
  }

  function onSwipePointerUp(e) {
    if (swipeDrag.done) return;
    if (!swipeDrag.active || e.pointerId !== swipeDrag.pointerId) return;
    swipeDrag.active = false;
    swipeDrag.pointerId = null;
    if (swipeDrag.raf) {
      cancelAnimationFrame(swipeDrag.raf);
      flushSwipeDrag();
    }
    els.phone.classList.remove("is-dragging");
    try {
      els.phone.releasePointerCapture(e.pointerId);
    } catch (err) {}

    // 阈值稍高，避免太灵敏
    if (swipeDrag.dragY <= -96) {
      swipeDrag.done = true;
      enterDetailsFromHero();
      return;
    }

    var from = swipeDrag.dragY;
    var start = performance.now();
    function spring(now) {
      if (swipeDrag.done) return;
      var t = Math.min(1, (now - start) / 380);
      var eased = 1 - Math.pow(1 - t, 3);
      setSwipeDrag(from * (1 - eased));
      if (t < 1) requestAnimationFrame(spring);
      else if (els.swipeUnlockHint) els.swipeUnlockHint.style.removeProperty("--swipe-p");
    }
    requestAnimationFrame(spring);
  }

  function bindSwipeUnlock() {
    if (swipeDrag.bound || !els.phone) return;
    swipeDrag.bound = true;
    els.phone.addEventListener("pointerdown", onSwipePointerDown);
    els.phone.addEventListener("pointermove", onSwipePointerMove);
    els.phone.addEventListener("pointerup", onSwipePointerUp);
    els.phone.addEventListener("pointercancel", onSwipePointerUp);
  }

  function unbindSwipeUnlock() {
    if (!swipeDrag.bound || !els.phone) return;
    swipeDrag.bound = false;
    swipeDrag.active = false;
    els.phone.removeEventListener("pointerdown", onSwipePointerDown);
    els.phone.removeEventListener("pointermove", onSwipePointerMove);
    els.phone.removeEventListener("pointerup", onSwipePointerUp);
    els.phone.removeEventListener("pointercancel", onSwipePointerUp);
    els.phone.classList.remove("is-dragging");
  }

  function showSwipeUnlockHint() {
    if (!els.swipeUnlockHint) return;
    els.swipeUnlockHint.hidden = false;
    els.swipeUnlockHint.classList.remove("is-in");
    els.swipeUnlockHint.style.removeProperty("--swipe-p");
    void els.swipeUnlockHint.offsetWidth;
    els.swipeUnlockHint.classList.add("is-in");
  }

  function hideSwipeUnlockHint() {
    if (!els.swipeUnlockHint) return;
    els.swipeUnlockHint.hidden = true;
    els.swipeUnlockHint.classList.remove("is-in");
    els.swipeUnlockHint.style.removeProperty("--swipe-p");
  }

  async function revealRisingPhone() {
    if (state.busy || state.phase !== "opening") return;
    state.busy = true;
    state.phase = "hero";
    swipeDrag.done = false;

    try {
      showScreenGhost();
      els.stage.hidden = false;
      els.stage.classList.add("is-rise-mode");
      resetPhoneMotion();
      els.phone.classList.remove("is-risen", "is-ready");
      await nextFrame();

      els.stage.classList.add("is-lit");
      await nextFrame();
      els.phone.classList.add("is-risen");
      await wait(reduceMotion ? 80 : 1180);
      els.phone.classList.add("is-ready");

      els.opening.classList.add("is-covered");
      await wait(reduceMotion ? 0 : 220);
      showSwipeUnlockHint();
      bindSwipeUnlock();
      state.busy = false;
    } catch (err) {
      state.busy = false;
      throw err;
    }
  }

  function clearPhoneFlipStyles(phone) {
    phone.style.transform = "";
    phone.style.transformOrigin = "";
    phone.style.transition = "";
    phone.style.willChange = "";
  }

  async function enterDetailsFromHero() {
    if (state.phase !== "hero" || state.busy) return;
    state.busy = true;
    swipeDrag.done = true;
    unbindSwipeUnlock();

    try {
      hideSwipeUnlockHint();
      hideScreenGhost();

      var phone = els.phone;
      var first = phone.getBoundingClientRect();

      els.opening.hidden = true;
      els.opening.classList.remove("is-covered", "is-leaving");
      els.lockScreen.hidden = true;
      els.lockScreen.classList.remove("is-leaving");
      if (els.lockHint) {
        els.lockHint.hidden = true;
        els.lockHint.classList.remove("is-in");
      }

      if (reduceMotion) {
        els.stage.classList.add("is-up");
        els.stage.classList.remove("is-rise-mode", "is-lit");
        phone.classList.remove("is-risen", "is-ready", "is-dragging");
        resetPhoneMotion();
        els.phoneScreen.classList.remove("is-locked");
        state.phase = "tour";
        state.busy = false;
        await goToChapter(0);
        return;
      }

      // 同步 FLIP：先关掉 transition，再切布局并立刻贴上反向 transform
      // 浏览器只会在下一帧画出「看起来还在原位」的大手机，再缩回分栏位
      phone.style.transition = "none";
      phone.style.willChange = "transform";
      phone.style.transformOrigin = "top left";

      els.stage.classList.add("is-up", "is-entering-details");
      els.stage.classList.remove("is-rise-mode", "is-lit");
      phone.classList.remove("is-risen", "is-ready", "is-dragging");
      resetPhoneMotion();

      var last = phone.getBoundingClientRect();
      var scale = first.width / Math.max(last.width, 1);
      phone.style.transform =
        "translate3d(" +
        (first.left - last.left) +
        "px, " +
        (first.top - last.top) +
        "px, 0) scale(" +
        scale +
        ")";

      // 动画期间预填第一章，避免结束后再等 goToChapter 的延迟
      var firstChapter = data.chapters[0];
      state.phase = "tour";
      state.chapterIndex = 0;
      markVisited(firstChapter.icon);
      setIconFocus(firstChapter.icon);
      fillChapterContent(firstChapter, data.chapters.length === 1);

      // 强制一次绘制，再开过渡（双 rAF 更稳）
      await nextFrame();
      await nextFrame();
      phone.style.transition =
        "transform 580ms cubic-bezier(0.22, 1, 0.36, 1)";
      phone.style.transform = "translate3d(0, 0, 0) scale(1)";

      // 手机落位过半时淡入章节，和 FLIP 叠在一起
      await wait(280);
      els.stage.classList.add("is-chapter-in");
      els.chapter.classList.add("is-in");

      await wait(300);
      clearPhoneFlipStyles(phone);
      els.phoneScreen.classList.remove("is-locked");
      els.stage.classList.remove("is-entering-details", "is-chapter-in");
      state.busy = false;
    } catch (err) {
      clearPhoneFlipStyles(els.phone);
      state.busy = false;
      throw err;
    }
  }

  async function unlockPhone() {
    if (state.busy || state.phase !== "lock") return;
    state.busy = true;
    try {
      els.lockScreen.classList.add("is-leaving");
      await wait(reduceMotion ? 0 : 420);
      els.lockScreen.hidden = true;
      els.lockScreen.classList.remove("is-leaving");
      els.phoneScreen.classList.remove("is-locked");
      els.lockHint.hidden = true;
      els.lockHint.classList.remove("is-in");
      state.phase = "tour";
      state.busy = false;
      await goToChapter(0);
    } catch (err) {
      state.busy = false;
      throw err;
    }
  }

  function renderSkillsGroups(groups) {
    els.skillsGroups.innerHTML = (groups || [])
      .map(function (group) {
        return (
          '<div class="skills-group">' +
          '<p class="skills-group-name">' +
          escapeHtml(group.name) +
          "</p>" +
          '<p class="skills-group-items">' +
          escapeHtml((group.items || []).join(" · ")) +
          "</p>" +
          "</div>"
        );
      })
      .join("");
  }

  async function showSkills() {
    if (!data.skills) return;
    state.busy = true;
    hideChapterContent();
    try {
      if (state.view !== "skills") {
        state.returnView = state.view === "chapter" ? "chapter" : "closing";
      }
      state.view = "skills";
      els.chapter.hidden = true;
      els.closing.hidden = true;
      els.skills.hidden = false;
      els.skills.classList.remove("is-in");

      var accent = data.skills.accent || "#4f6ef7";
      els.skills.style.setProperty("--accent", accent);
      setChapterBackdrop({ accent: accent });
      els.skillsTitle.textContent = data.skills.title || "技能栈";
      els.skillsSummary.textContent = data.skills.summary || "";
      renderSkillsGroups(data.skills.groups);

      markVisited("skills");
      setIconFocus("skills");
      setIslandLive("设置 · 技能栈");
      await wait(reduceMotion ? 0 : 120);
      await nextFrame();
      els.skills.classList.add("is-in");
    } finally {
      state.busy = false;
    }
  }

  async function leaveSkills() {
    state.busy = true;
    hideChapterContent();
    try {
      clearIconFocus();
      if (state.returnView === "chapter" && state.chapterIndex >= 0) {
        await showChapterContent(
          data.chapters[state.chapterIndex],
          state.chapterIndex === data.chapters.length - 1
        );
        setIconFocus(data.chapters[state.chapterIndex].icon);
      } else {
        await showClosing();
        if (state.phase === "browse") setIconsInteractive(true);
      }
    } finally {
      state.busy = false;
    }
  }

  function setChapterBackdrop(chapter) {
    els.chapterPane.style.setProperty("--accent", chapter.accent);
    els.chapterPane.classList.add("is-lit");
  }

  function clearChapterBackdrop() {
    els.chapterPane.classList.remove("is-lit");
  }

  function nextButtonLabel(chapter, isLast) {
    if (state.phase === "browse") {
      var pages = pageInfo(chapter);
      if (pages.current < pages.total) return "继续";
      return "返回";
    }
    return isLast ? "合上" : "继续";
  }

  function fillChapterContent(chapter, isLast) {
    var pages = pageInfo(chapter);
    els.closing.hidden = true;
    els.skills.hidden = true;
    if (els.lockHint) {
      els.lockHint.hidden = true;
      els.lockHint.classList.remove("is-in");
    }
    els.chapter.hidden = false;
    els.chapter.classList.remove("is-in");
    state.view = "chapter";

    els.chapter.style.setProperty("--accent", chapter.accent);
    setChapterBackdrop(chapter);
    els.chapterIndex.textContent = chapter.index;
    els.chapterTime.textContent = chapter.time;
    els.chapterOrg.textContent = chapter.org;
    els.chapterDept.textContent = chapter.dept;
    els.chapterBody.textContent = chapter.body || "";
    els.chapterBody.hidden = !chapter.body;

    if (pages.total > 1) {
      els.chapterPage.hidden = false;
      els.chapterPage.textContent = pages.current + " / " + pages.total;
    } else {
      els.chapterPage.hidden = true;
    }

    els.btnNext.textContent = nextButtonLabel(chapter, isLast);
    els.btnNext.classList.add("is-visible");
    setIslandLive(islandLabelForChapter(chapter));
  }

  async function showChapterContent(chapter, isLast) {
    fillChapterContent(chapter, isLast);
    await wait(reduceMotion ? 0 : 160);
    await nextFrame();
    els.chapter.classList.add("is-in");
  }

  async function showClosing() {
    els.chapter.hidden = true;
    els.chapter.classList.remove("is-in");
    els.skills.hidden = true;
    els.skills.classList.remove("is-in");
    if (els.lockHint) {
      els.lockHint.hidden = true;
      els.lockHint.classList.remove("is-in");
    }
    els.closing.hidden = false;
    els.closing.classList.remove("is-in");
    clearChapterBackdrop();
    setIslandLive(state.phase === "browse" ? "自由浏览" : "已合上");
    state.view = "closing";

    els.closingTitle.textContent = data.title;
    els.closingName.textContent = data.name;
    if (els.closingPhone) {
      els.closingPhone.textContent = data.phone || "";
      els.closingPhone.hidden = !data.phone;
    }

    if (data.email) {
      els.closingEmail.hidden = false;
      els.closingEmail.innerHTML =
        '<a href="mailto:' + escapeHtml(data.email) + '">' + escapeHtml(data.email) + "</a>";
    } else {
      els.closingEmail.hidden = true;
      els.closingEmail.textContent = "";
    }

    if (data.github) {
      els.closingGithub.hidden = false;
      els.closingGithub.innerHTML =
        '<a href="' +
        escapeHtml(data.github) +
        '" target="_blank" rel="noopener noreferrer">' +
        escapeHtml(data.github.replace(/^https?:\/\//, "")) +
        "</a>";
    } else {
      els.closingGithub.hidden = true;
      els.closingGithub.textContent = "";
    }

    if (els.btnRestart) els.btnRestart.classList.add("is-visible");

    clearIconFocus();
    await nextFrame();
    els.closing.classList.add("is-in");
  }

  async function restartFromStart() {
    if (state.busy) return;
    if (state.view !== "closing" || els.closing.hidden) return;
    state.busy = true;

    try {
      await closeAppSheet(true);
      await closeSnakeApp(true);
      unbindSwipeUnlock();
      hideSwipeUnlockHint();
      hideScreenGhost();
      stopGhostSync();

      hideChapterContent();
      els.chapter.hidden = true;
      els.skills.hidden = true;
      els.closing.hidden = true;
      els.closing.classList.remove("is-in");
      if (els.btnRestart) els.btnRestart.classList.remove("is-visible");
      if (els.lockHint) {
        els.lockHint.hidden = true;
        els.lockHint.classList.remove("is-in");
      }
      clearChapterBackdrop();
      clearIconFocus();
      setIconsInteractive(false);
      setIslandLive("");

      clearPhoneFlipStyles(els.phone);
      els.phone.classList.remove("is-risen", "is-ready", "is-dragging");
      resetPhoneMotion();
      els.phoneScreen.classList.remove("is-locked", "is-app-open");

      els.stage.classList.remove(
        "is-up",
        "is-rise-mode",
        "is-lit",
        "is-entering-details",
        "is-chapter-in"
      );
      els.stage.hidden = true;

      els.opening.hidden = false;
      els.opening.classList.remove("is-covered", "is-leaving");
      els.typeName.textContent = "";
      els.typeTitle.textContent = "";
      if (els.typePhone) {
        els.typePhone.textContent = "";
        els.typePhone.hidden = true;
      }

      state.phase = "opening";
      state.chapterIndex = -1;
      state.visited = {};
      state.view = "none";
      state.returnView = "closing";
      state.appSheetOpen = false;
      state.snakeOpen = false;
      swipeDrag.done = false;
      swipeDrag.active = false;

      state.busy = false;
      await runOpening();
    } catch (err) {
      state.busy = false;
      throw err;
    }
  }

  async function goToChapter(index, opts) {
    var browse = opts && opts.browse;
    var chapter = data.chapters[index];
    var isLast = index === data.chapters.length - 1;
    state.chapterIndex = index;
    state.busy = true;
    hideChapterContent();

    try {
      if (browse) state.phase = "browse";
      markVisited(chapter.icon);
      setIconFocus(chapter.icon);
      if (state.appSheetOpen) fillAppSheet(chapter);
      await wait(reduceMotion ? 0 : 120);
      await showChapterContent(chapter, isLast);
    } finally {
      state.busy = false;
    }
  }

  async function closeBook() {
    state.busy = true;
    hideChapterContent();
    try {
      await closeAppSheet(true);
      await closeSnakeApp(true);
      await wait(reduceMotion ? 0 : 180);
      state.phase = "browse";
      clearIconFocus();
      await showClosing();
      setIconsInteractive(true);
      setIslandLive("自由浏览");
    } finally {
      state.busy = false;
    }
  }

  async function advance() {
    if (state.busy) return;
    if (state.phase === "opening") {
      await revealRisingPhone();
      return;
    }

    if (state.phase === "hero") return;

    if (state.phase === "lock") {
      await unlockPhone();
      return;
    }

    if (state.phase === "browse") {
      if (state.view === "skills") {
        await leaveSkills();
        return;
      }
      var current = data.chapters[state.chapterIndex];
      if (!current || els.closing.hidden === false) return;
      var pages = pageInfo(current);
      if (pages.current < pages.total) {
        await goToChapter(state.chapterIndex + 1, { browse: true });
        return;
      }
      state.busy = true;
      hideChapterContent();
      try {
        await closeAppSheet(true);
        await closeSnakeApp(true);
        clearIconFocus();
        await showClosing();
        setIslandLive("自由浏览");
      } finally {
        state.busy = false;
      }
      return;
    }

    if (state.phase !== "tour") return;
    var next = state.chapterIndex + 1;
    if (next >= data.chapters.length) {
      await closeBook();
      return;
    }
    await goToChapter(next);
  }

  async function runOpening() {
    buildHome();

    await typeText(els.typeName, data.name, 78);
    await wait(reduceMotion ? 0 : 220);
    await typeText(els.typeTitle, data.title, 52);
    if (data.phone) {
      await wait(reduceMotion ? 0 : 180);
      els.typePhone.hidden = false;
      await typeText(els.typePhone, data.phone, 48);
    } else if (els.typePhone) {
      els.typePhone.textContent = "";
      els.typePhone.hidden = true;
    }
    await wait(reduceMotion ? 0 : 520);
    await revealRisingPhone();
  }

  els.btnNext.addEventListener("click", function () {
    advance();
  });
  if (els.btnRestart) {
    els.btnRestart.addEventListener("click", function () {
      restartFromStart();
    });
  }
  els.lockNotifications.addEventListener("click", function (e) {
    var note = e.target && e.target.closest ? e.target.closest(".lock-note") : null;
    if (!note || !els.lockNotifications.contains(note)) return;
    if (state.phase !== "lock") return;
    unlockPhone();
  });
  els.btnSkillsBack.addEventListener("click", function () {
    if (state.busy) return;
    if (state.phase !== "tour" && state.phase !== "browse") return;
    leaveSkills();
  });
  if (els.appSheetBack) {
    els.appSheetBack.addEventListener("click", function () {
      if (state.busy) return;
      closeAppSheet();
    });
  }
  if (els.snakeBack) {
    els.snakeBack.addEventListener("click", function () {
      if (state.busy) return;
      closeSnakeApp();
    });
  }
  if (els.snakeStart) {
    els.snakeStart.addEventListener("click", function () {
      startSnakeGame();
    });
  }
  if (els.snakeApp) {
    els.snakeApp.addEventListener("click", function (e) {
      var btn = e.target && e.target.closest ? e.target.closest(".snake-pad-btn") : null;
      if (!btn || !els.snakeApp.contains(btn)) return;
      var dir = btn.getAttribute("data-dir");
      if (dir === "up") setSnakeDir(0, -1);
      else if (dir === "down") setSnakeDir(0, 1);
      else if (dir === "left") setSnakeDir(-1, 0);
      else if (dir === "right") setSnakeDir(1, 0);
    });
  }
  if (els.snakeCanvas) {
    els.snakeCanvas.addEventListener(
      "pointerdown",
      function (e) {
        snakeGame.swipe.active = true;
        snakeGame.swipe.x = e.clientX;
        snakeGame.swipe.y = e.clientY;
        try {
          els.snakeCanvas.setPointerCapture(e.pointerId);
        } catch (err) {}
      },
      { passive: true }
    );
    els.snakeCanvas.addEventListener("pointerup", function (e) {
      if (!snakeGame.swipe.active) return;
      snakeGame.swipe.active = false;
      var dx = e.clientX - snakeGame.swipe.x;
      var dy = e.clientY - snakeGame.swipe.y;
      if (Math.abs(dx) < 18 && Math.abs(dy) < 18) return;
      if (Math.abs(dx) > Math.abs(dy)) setSnakeDir(dx > 0 ? 1 : -1, 0);
      else setSnakeDir(0, dy > 0 ? 1 : -1);
    });
    els.snakeCanvas.addEventListener("pointercancel", function () {
      snakeGame.swipe.active = false;
    });
  }

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      if (state.snakeOpen) {
        e.preventDefault();
        closeSnakeApp();
        return;
      }
      if (state.appSheetOpen) {
        e.preventDefault();
        closeAppSheet();
      }
      return;
    }

    if (state.snakeOpen) {
      if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
        e.preventDefault();
        setSnakeDir(0, -1);
        return;
      }
      if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
        e.preventDefault();
        setSnakeDir(0, 1);
        return;
      }
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        e.preventDefault();
        setSnakeDir(-1, 0);
        return;
      }
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        e.preventDefault();
        setSnakeDir(1, 0);
        return;
      }
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        if (!snakeGame.running) startSnakeGame();
        return;
      }
      return;
    }

    if (e.key !== "ArrowRight" && e.key !== "Enter") return;
    if (
      e.target &&
      (e.target.tagName === "A" ||
        e.target.tagName === "INPUT" ||
        e.target.tagName === "TEXTAREA")
    ) {
      return;
    }
    if (state.phase === "opening" || state.phase === "hero") return;
    if (state.phase === "lock") {
      e.preventDefault();
      unlockPhone();
      return;
    }
    if (state.phase === "browse") {
      if (state.appSheetOpen || state.snakeOpen) return;
      if (!els.closing.hidden && state.view !== "skills") return;
      e.preventDefault();
      advance();
      return;
    }
    e.preventDefault();
    advance();
  });

  function boot(resume) {
    data = resume;
    buildIconsFromData(resume);
    if (!data || !data.chapters || !data.chapters.length) {
      console.error("[resume] content/resume.json 缺少 chapters");
      return;
    }
    if (data.name) {
      document.title = data.name + " · " + (data.title || "简历");
    }
    loadSnakeBest();
    runOpening();
  }

  function showLoadError(err) {
    console.error("[resume] 加载失败", err);
    var root = document.getElementById("stage-root");
    if (!root) return;
    root.innerHTML =
      '<p style="padding:2rem;color:#fff;text-align:center;font-family:sans-serif">' +
      "简历数据加载失败，请通过本地服务器打开（不要直接用 file://）。" +
      "</p>";
  }

  fetch("content/resume.json", { cache: "no-cache" })
    .then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    })
    .then(boot)
    .catch(showLoadError);
})();
