(() => {
  const cfg = window.GALLERY || {};
  const $ = (id) => document.getElementById(id);
  const ios = $("ios"), screen = $("screen");

  /* ---------- Data: albums + loose photos → Camera Roll ---------- */
  const items = cfg.albums || cfg.photos || [];
  const isAlbum = (it) => it && Array.isArray(it.photos);
  const albums = items.filter(isAlbum);
  const loose = items.filter((it) => it && !isAlbum(it) && it.src);
  if (loose.length) albums.unshift({ title: "Camera Roll", photos: loose });
  const seen = new Set();
  const allPhotos = albums.flatMap((a) => a.photos).filter((p) => !seen.has(p.src) && seen.add(p.src));

  // GitHub Pages is case-sensitive (photo.JPG ≠ photo.jpg). If an image fails, try other spellings.
  const EXTS = [".webp", ".jpg", ".JPG", ".jpeg", ".JPEG", ".png", ".PNG"];
  function setSrc(img, src) {
    const base = src.replace(/\.(jpe?g|png|webp)$/i, "");
    const tries = [src, ...EXTS.map((e) => base + e).filter((s) => s !== src)];
    let i = 0;
    img.onerror = () => {
      if (++i < tries.length) img.src = tries[i];
      else { img.onerror = null; console.warn("Photo not found:", src); }
    };
    img.src = tries[0];
  }

  /* ---------- Scale the 320×480 iOS canvas to the phone's screen ---------- */
  // Width is always 320pt; height follows the screen so full screen can fill any display
  const fit = () => {
    const s = screen.clientWidth / 320;
    ios.style.setProperty("--s", s);
    ios.style.height = Math.round(screen.clientHeight / s) + "px";
  };
  new ResizeObserver(fit).observe(screen);
  fit();
  const scale = () => screen.clientWidth / 320;

  /* ---------- Status bar: owner, clock, battery ---------- */
  $("owner").textContent = cfg.owner || "angelb1tten";

  const timeFmt = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });
  const dateFmt = new Intl.DateTimeFormat(undefined, { weekday: "long", day: "numeric", month: "long" });
  function tick() {
    const now = new Date();
    $("sbTime").textContent = timeFmt.format(now);
    // Lock screen clock has no AM/PM, like iOS
    $("bigClock").textContent = timeFmt.formatToParts(now)
      .filter((p) => p.type !== "dayPeriod").map((p) => p.value).join("").trim();
    $("lockDate").textContent = dateFmt.format(now);
  }
  tick();
  setInterval(tick, 1000);

  // Real battery level where the browser shares it (Chrome, Edge, Android). Safari doesn't → stays full.
  function showBattery(level, charging) {
    $("battFill").style.width = Math.max(4, Math.round(level * 100)) + "%";
    $("battery").classList.toggle("low", level <= 0.2 && !charging);
    $("battery").classList.toggle("charging", !!charging);
    $("battPct").textContent = Math.round(level * 100) + "%";
  }
  showBattery(1, false);
  $("battPct").textContent = "";
  if (navigator.getBattery) {
    navigator.getBattery().then((b) => {
      const upd = () => showBattery(b.level, b.charging);
      upd();
      b.addEventListener("levelchange", upd);
      b.addEventListener("chargingchange", upd);
    }).catch(() => {});
  }

  /* ---------- 1. Slide to unlock ---------- */
  const lock = $("lock"), app = $("app"), knob = $("knob"), track = $("track");
  const shimmer = track.querySelector(".shimmer");
  ios.classList.add("locked");
  const maxX = () => track.offsetWidth - knob.offsetWidth - 8; // in iOS points

  let dragStart = null, x = 0;
  knob.addEventListener("pointerdown", (e) => {
    dragStart = e.clientX; knob.classList.remove("spring");
    knob.setPointerCapture(e.pointerId);
  });
  knob.addEventListener("pointermove", (e) => {
    if (dragStart === null) return;
    x = Math.min(maxX(), Math.max(0, (e.clientX - dragStart) / scale()));
    knob.style.transform = `translateX(${x}px)`;
    shimmer.style.opacity = 1 - x / (maxX() * 0.6);
  });
  const release = () => {
    if (dragStart === null) return;
    dragStart = null;
    if (x >= maxX() * 0.9) unlock();
    else { knob.classList.add("spring"); knob.style.transform = ""; shimmer.style.opacity = ""; }
    x = 0;
  };
  knob.addEventListener("pointerup", release);
  knob.addEventListener("pointercancel", release);
  knob.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); unlock(); } });
  // Tapping the track gives the knob a little nudge, like iOS
  track.addEventListener("click", (e) => {
    if (e.target.closest(".knob")) return;
    knob.classList.add("spring"); knob.style.transform = "translateX(18px)";
    setTimeout(() => (knob.style.transform = ""), 180);
  });
  // Camera grabber jumps straight into the first album
  $("lockCamera").onclick = () => { unlock(); if (albums[0]) setTimeout(() => openAlbum(albums[0]), 450); };

  function unlock() {
    knob.style.transform = `translateX(${maxX()}px)`;
    lock.classList.add("opening");
    app.hidden = false; app.classList.remove("zoom-in"); void app.offsetWidth; app.classList.add("zoom-in");
    ios.classList.remove("locked");
    setTimeout(() => {
      lock.hidden = true; lock.classList.remove("opening");
      knob.classList.remove("spring"); knob.style.transform = ""; shimmer.style.opacity = "";
    }, 650);
  }
  function lockPhone() {
    stopSlideshow();
    showRoot();
    lock.hidden = false; lock.classList.add("closing");
    setTimeout(() => lock.classList.remove("closing"), 300);
    ios.classList.add("locked");
    setTimeout(() => (app.hidden = true), 300);
  }

  /* ---------- Navigation between views ---------- */
  const rootView = $("rootView"), gridView = $("gridView"), viewer = $("viewer");
  let level = 0; // 0 root, 1 grid, 2 viewer
  function setLevel(n) {
    level = n;
    rootView.className = "view " + (n === 0 ? "active" : "left");
    gridView.className = "view " + (n === 1 ? "active" : n > 1 ? "left" : "right");
    viewer.className = "view viewer " + (n === 2 ? "active" : "right");
    ios.classList.toggle("photo-mode", n === 2);
    ios.classList.remove("chrome-off");
  }
  function showRoot() { setLevel(0); }

  /* ---------- 2. Albums list ---------- */
  const chevron = '<svg class="chev" viewBox="0 0 9 13" aria-hidden="true"><path d="M1.5 1.5 7 6.5l-5.5 5" fill="none" stroke="#8e8e8e" stroke-width="2.2"/></svg>';
  const list = $("albumList");
  if (!albums.length) {
    list.innerHTML = '<li class="empty-note">No albums yet.<br>Add your photos in <b>photos.js</b>.</li>';
  }
  albums.forEach((a) => {
    const li = document.createElement("li");
    const b = document.createElement("button");
    const img = document.createElement("img");
    img.className = "thumb"; img.alt = ""; img.loading = "lazy";
    if (a.cover || a.photos[0]) setSrc(img, a.cover || a.photos[0].src);
    const name = document.createElement("span"); name.className = "name"; name.textContent = a.title || "Album";
    const count = document.createElement("span"); count.className = "count"; count.textContent = `(${a.photos.length})`;
    b.append(img, name, count);
    b.insertAdjacentHTML("beforeend", chevron);
    b.onclick = () => openAlbum(a);
    li.appendChild(b); list.appendChild(li);
  });

  // "+" opens your contact link, "Edit" shows the About text
  if (cfg.contact) $("plusBtn").onclick = () => window.open(cfg.contact, "_blank", "noopener");
  else $("plusBtn").setAttribute("data-hidden", "");
  $("editBtn").onclick = () => showAlert(cfg.owner || "About", cfg.about || "My iPhone 4s gallery.");

  // Tabs: Albums / Photo Stream (every photo)
  document.querySelectorAll(".tab").forEach((t) => (t.onclick = () => {
    document.querySelectorAll(".tab").forEach((x) => x.classList.toggle("on", x === t));
    $("albumsPane").hidden = t.dataset.tab !== "albums";
    $("streamPane").hidden = t.dataset.tab !== "stream";
  }));
  fillGrid($("streamGrid"), allPhotos, "Photo Stream");

  /* ---------- 3. Album grid ---------- */
  let listNow = [], titleNow = "";
  function fillGrid(el, photos, title) {
    el.innerHTML = "";
    photos.forEach((p, i) => {
      const b = document.createElement("button");
      const img = document.createElement("img");
      img.alt = p.caption || ""; img.loading = "lazy"; img.draggable = false;
      setSrc(img, p.src);
      b.appendChild(img);
      b.onclick = () => openViewer(photos, i, title);
      el.appendChild(b);
    });
    const foot = document.createElement("div");
    foot.className = "foot";
    foot.textContent = photos.length === 1 ? "1 Photo" : `${photos.length} Photos`;
    el.appendChild(foot);
  }
  function openAlbum(a) {
    $("gridTitle").textContent = a.title || "Album";
    fillGrid($("grid"), a.photos, a.title || "Album");
    $("grid").scrollTop = 0;
    listNow = a.photos; titleNow = a.title || "Album";
    setLevel(1);
  }
  $("gridBack").onclick = () => setLevel(0);
  $("gridPlay").onclick = () => { if (listNow.length) { openViewer(listNow, 0, titleNow); startSlideshow(); } };

  /* ---------- 4. Photo viewer ---------- */
  let vList = [], vIndex = 0, fromLevel = 1, slideshow = null;
  const photo = $("photo");
  function openViewer(photos, i, title) {
    vList = photos; fromLevel = level;
    $("viewerBack").textContent = title;
    show(i);
    setLevel(2);
  }
  function show(i) {
    vIndex = (i + vList.length) % vList.length;
    const p = vList[vIndex];
    photo.style.opacity = 0;
    const img = new Image();
    img.onload = img.onerror = () => { setSrc(photo, p.src); photo.style.opacity = 1; };
    setSrc(img, p.src);
    $("viewerTitle").textContent = `${vIndex + 1} of ${vList.length}`;
    $("caption").textContent = p.caption || "";
  }
  $("viewerBack").onclick = () => { stopSlideshow(); setLevel(fromLevel); };
  $("prevBtn").onclick = () => { stopSlideshow(); show(vIndex - 1); };
  $("nextBtn").onclick = () => { stopSlideshow(); show(vIndex + 1); };
  $("playBtn").onclick = () => (slideshow ? stopSlideshow() : startSlideshow());

  function startSlideshow() {
    stopSlideshow();
    slideshow = setInterval(() => show(vIndex + 1), 3000);
    $("playIcon").setAttribute("d", "M2 1h4v16H2zM10 1h4v16h-4z");
    viewer.classList.add("chrome-off"); ios.classList.add("chrome-off");
  }
  function stopSlideshow() {
    clearInterval(slideshow); slideshow = null;
    $("playIcon").setAttribute("d", "M1 1v16l14-8z");
  }

  // Tap toggles the bars; swipe left/right changes photo
  const wrap = $("photoWrap");
  let sx = null, sy = null;
  wrap.addEventListener("pointerdown", (e) => { sx = e.clientX; sy = e.clientY; });
  wrap.addEventListener("pointerup", (e) => {
    if (sx === null) return;
    const dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
    if (Math.abs(dx) > 30 && Math.abs(dx) > Math.abs(dy)) { stopSlideshow(); show(vIndex + (dx < 0 ? 1 : -1)); }
    else if (Math.abs(dx) < 8 && Math.abs(dy) < 8) {
      const off = !viewer.classList.contains("chrome-off");
      viewer.classList.toggle("chrome-off", off); ios.classList.toggle("chrome-off", off);
    }
  });

  // Share: native share sheet where available, otherwise copy the link
  document.querySelectorAll(".share").forEach((b) => (b.onclick = async () => {
    const data = { title: document.title, url: location.href };
    try {
      if (navigator.share) return await navigator.share(data);
      await navigator.clipboard.writeText(location.href);
      showAlert("Link Copied", "The gallery link is on your clipboard.");
    } catch (e) {}
  }));

  /* ---------- Alert ---------- */
  function showAlert(title, text) {
    $("alertTitle").textContent = title;
    $("alertText").innerHTML = text;
    $("alertBg").hidden = false;
  }
  $("alertOk").onclick = () => ($("alertBg").hidden = true);

  /* ---------- Full screen mode ---------- */
  function setFs(on) {
    document.body.classList.toggle("fs", on);
    $("fsBtn").textContent = on ? "Exit Full Screen" : "Full Screen";
    try { localStorage.setItem("i4s-fs", on ? "1" : ""); } catch (e) {}
    const el = document.documentElement;
    try {
      if (on && el.requestFullscreen && !document.fullscreenElement) el.requestFullscreen().catch(() => {});
      if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {});
    } catch (e) {}
    requestAnimationFrame(fit);
  }
  document.addEventListener("fullscreenchange", () => {
    if (!document.fullscreenElement && document.body.classList.contains("fs")) setFs(false);
  });
  $("fsToggle").onclick = () => setFs(true);
  try {
    if (localStorage.getItem("i4s-fs") === "1" || new URLSearchParams(location.search).has("full")) setFs(true);
  } catch (e) {}

  /* ---------- Action sheet: tap the status bar ---------- */
  const sheetBg = $("sheetBg");
  $("statusbar").onclick = () => {
    $("lockBtn").hidden = !lock.hidden;      // "Lock" only makes sense once unlocked
    sheetBg.hidden = false;
  };
  const closeSheet = () => (sheetBg.hidden = true);
  $("sheetCancel").onclick = closeSheet;
  sheetBg.onclick = (e) => { if (e.target === sheetBg) closeSheet(); };
  $("fsBtn").onclick = () => { closeSheet(); setFs(!document.body.classList.contains("fs")); };
  $("lockBtn").onclick = () => { closeSheet(); lockPhone(); };

  /* ---------- Home button & keyboard ---------- */
  function goHome() {
    if (!sheetBg.hidden) return closeSheet();
    if (!$("alertBg").hidden) return ($("alertBg").hidden = true);
    if (!lock.hidden) return;
    if (level === 2) { stopSlideshow(); setLevel(fromLevel); }
    else if (level === 1) setLevel(0);
    else lockPhone();
  }
  $("homeBtn").onclick = goHome;
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") goHome();
    if (level === 2 && e.key === "ArrowRight") { stopSlideshow(); show(vIndex + 1); }
    if (level === 2 && e.key === "ArrowLeft") { stopSlideshow(); show(vIndex - 1); }
  });
})();
