(() => {
  "use strict";

  const DRAFT_KEY = "pm_portfolio_draft_v1";
  const LOCAL_IMAGES_KEY = "pm_local_images_v1";
  const LOCAL_FILES_KEY = "pm_local_files_v1";
  const SESSION_KEY = "pm_gh_session_v1";
  const IS_LOCALHOST = ["localhost", "127.0.0.1", "::1"].includes(location.hostname);

  const REPO_IMAGES = [
    "images/profile/pratik-mule.jpeg",
    "images/guest-speaker/pratik-mule-guest-speaker.jpeg",
    "images/guest-speaker/pratik-mule-guest-speaker2.jpeg",
    "images/events/pratik-mule-asude-foundation.jpeg",
    "images/events/pratik-mule-asude-foundation2.jpeg",
    "images/events/pratik-mule-asude-foundation3.jpeg",
    "images/events/pratik-mule-it-career-guidance.jpeg",
    "images/events/pratik-mule-it-career-guidance2.jpeg",
    "images/events/pratik-mule-it-career-guidance3.jpeg",
    "images/events/pratik-mule-it-career-guidance4.jpeg",
    "images/photography/turtle-resting-on-rock-pratik-mule.webp",
    "images/photography/ellora-caves-pratik-mule.webp",
    "images/photography/bonfire-flames-night-pratik-mule.webp",
    "images/photography/prickly-pear-cactus-pratik-mule.webp",
    "images/photography/temple-stone-carving-musicians-pratik-mule.webp",
    "images/photography/stone-temple-carving-flute-player-pratik-mule.webp",
    "images/photography/konark-style-chariot-wheel-pratik-mule.webp",
    "images/photography/ellora-kailasa-temple-elephant-pratik-mule.webp",
    "images/photography/matheran-toy-train-track-forest-pratik-mule.webp",
    "images/photography/tabla-pair-low-light-pratik-mule.webp",
    "images/photography/chhatrapati-shivaji-maharaj-statue-pratik-mule.webp",
    "images/photography/ellora-kailasa-temple-pillar-birds-pratik-mule.webp",
    "images/photography/lokmanya-tilak-memorial-sculpture-pratik-mule.webp",
    "projects/images/cover/all-in-one-search.webp"
  ];

  const LEGACY_IMAGE_MAP = {
    "pratik-mule.jpeg": "images/profile/pratik-mule.jpeg",
    "pratik-mule-guest-speaker.jpeg": "images/guest-speaker/pratik-mule-guest-speaker.jpeg",
    "pratik-mule-guest-speaker2.jpeg": "images/guest-speaker/pratik-mule-guest-speaker2.jpeg",
    "pratik-mule-asude-foundation.jpeg": "images/events/pratik-mule-asude-foundation.jpeg",
    "pratik-mule-asude-foundation2.jpeg": "images/events/pratik-mule-asude-foundation2.jpeg",
    "pratik-mule-asude-foundation3.jpeg": "images/events/pratik-mule-asude-foundation3.jpeg",
    "pratik-mule-it-career-guidance.jpeg": "images/events/pratik-mule-it-career-guidance.jpeg",
    "pratik-mule-it-career-guidance2.jpeg": "images/events/pratik-mule-it-career-guidance2.jpeg",
    "pratik-mule-it-career-guidance3.jpeg": "images/events/pratik-mule-it-career-guidance3.jpeg",
    "pratik-mule-it-career-guidance4.jpeg": "images/events/pratik-mule-it-career-guidance4.jpeg"
  };

  const PROTECTED_CORE_DETAIL_PAGES = new Set([
    "projects/html/linuxlab.html",
    "projects/html/dblab.html",
    "projects/html/sanskrit-ai.html",
    "projects/html/nexvelor-cloud.html"
  ]);

  const DEFAULT_CORE_SECTIONS = [
    { key: "about", kind: "core", label: "About Pratik Mule", visible: true, tab: "about" },
    { key: "projects", kind: "core", label: "Live Projects", visible: true, tab: "projects" },
    { key: "openSource", kind: "core", label: "Open Source Tools", visible: true, tab: "tools" },
    { key: "blog", kind: "core", label: "Blog & Articles", visible: true, tab: "blog" },
    { key: "photography", kind: "core", label: "Photography", visible: true, tab: "photography" },
    { key: "skills", kind: "core", label: "Skills", visible: true, tab: "skills" },
    { key: "credentials", kind: "core", label: "Certifications & Education", visible: true, tab: "credentials" },
    { key: "talks", kind: "core", label: "Community Talks & Sessions", visible: true, tab: "talks" }
  ];

  const IMAGE_FOLDERS = [
    ["auto", "Auto (context subfolder)"],
    ["projects/images/cover", "projects/images/cover/"],
    ["projects/images/screenshots", "projects/images/screenshots/"],
    ["images/profile", "images/profile/"],
    ["images/photography", "images/photography/"],
    ["images/events", "images/events/"],
    ["images/guest-speaker", "images/guest-speaker/"],
    ["images/blog", "images/blog/"],
    ["custom", "Custom subfolder inside images/…"]
  ];

  let state = null;
  let session = null;
  let toastTimer = null;
  let stagedResume = null; // { title, path, filename, sizeKb, base64, dataUrl, replaceId? }

  const $ = (id) => document.getElementById(id);

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatInlineBold(text) {
    return escapeHtml(text).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  }

  function slugify(text, fallback = "item") {
    return (
      String(text || "")
        .toLowerCase()
        .normalize("NFKD")
        .replace(/[^\w\s-]/g, "")
        .trim()
        .replace(/[\s_]+/g, "-")
        .replace(/-+/g, "-")
        .replace(/^-+|-+$/g, "") || fallback
    );
  }

  function showToast(msg) {
    const el = $("toast");
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.hidden = true;
    }, 3800);
  }

  function markDirty(dirty = true) {
    const ind = $("dirty-indicator");
    if (ind) ind.hidden = !dirty;
  }

  function getStoreMap(key) {
    try {
      return JSON.parse(localStorage.getItem(key) || "{}") || {};
    } catch {
      return {};
    }
  }

  function saveStoreItem(key, path, value) {
    const map = getStoreMap(key);
    map[path] = value;
    localStorage.setItem(key, JSON.stringify(map));
  }

  function removeStoreItem(key, path) {
    const map = getStoreMap(key);
    if (path in map) {
      delete map[path];
      localStorage.setItem(key, JSON.stringify(map));
    }
  }

  function getLocalImagesMap() {
    return getStoreMap(LOCAL_IMAGES_KEY);
  }

  function getLocalFilesMap() {
    return getStoreMap(LOCAL_FILES_KEY);
  }

  function resolveAdminImageSrc(src) {
    if (!src) return "";
    const s = src.trim();
    const localMap = getLocalImagesMap();
    if (localMap[s]) return localMap[s];
    if (s.startsWith("http://") || s.startsWith("https://") || s.startsWith("data:") || s.startsWith("/")) {
      return s;
    }
    return `../${s}`;
  }

  function resolveAdminFileSrc(path) {
    if (!path) return "";
    const s = path.trim();
    const localMap = getLocalFilesMap();
    if (localMap[s]) return localMap[s];
    if (s.startsWith("http://") || s.startsWith("https://") || s.startsWith("data:") || s.startsWith("/")) {
      return s;
    }
    return `../${s}`;
  }

  function saveDraft(silent = false) {
    if (!state) return;
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(state));
      markDirty(false);
      if (!silent) showToast("Saved draft to localStorage (preview on /?preview=local)");
    } catch (err) {
      showToast("localStorage save warning: " + err.message);
    }
  }

  function onEdit() {
    markDirty(true);
    saveDraft(true);
    renderSeoAudit();
  }

  function switchTab(tabName) {
    document.querySelectorAll("#section-nav .nav-item").forEach((b) => {
      b.classList.toggle("active", b.dataset.tab === tabName);
    });
    document.querySelectorAll(".tab-panel").forEach((p) => {
      const active = p.id === `tab-${tabName}`;
      p.hidden = !active;
      p.classList.toggle("active", active);
    });
  }

  function moveItem(arr, index, delta) {
    const target = index + delta;
    if (target < 0 || target >= arr.length) return false;
    const [item] = arr.splice(index, 1);
    arr.splice(target, 0, item);
    return true;
  }

  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = "";
    bytes.forEach((b) => {
      binary += String.fromCharCode(b);
    });
    return btoa(binary);
  }

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function sanitizeBaseFilename(rawName, fallbackExt = ".jpg") {
    const parts = String(rawName || "file").split(".");
    const ext = parts.length > 1 ? "." + parts.pop().toLowerCase().replace(/[^a-z0-9]/g, "") : fallbackExt;
    const base = slugify(parts.join("."), "file");
    return `${base}${ext}`;
  }

  function replaceFileExtension(filename, newExt) {
    const dot = String(filename || "").lastIndexOf(".");
    const stem = dot > 0 ? filename.slice(0, dot) : String(filename || "image");
    return `${stem}${newExt}`;
  }

  function isCameraStyleFilename(pathOrName) {
    const base = String(pathOrName || "").split("/").pop().replace(/\.[^.]+$/, "");
    return /^\d{8}[-_]\d{6}/.test(base) || /^(?:img|dsc|pxl|dcim|mvimg|photo|whatsapp[-_]?image)[-_]?\d+/i.test(base);
  }

  function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(reader.error || new Error("Failed reading blob"));
      reader.readAsDataURL(blob);
    });
  }

  function canvasToBlob(canvas, mime, quality) {
    return new Promise((resolve) => canvas.toBlob(resolve, mime, quality));
  }

  async function loadImageDrawable(file) {
    if (typeof createImageBitmap === "function") {
      try {
        const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
        return {
          source: bitmap,
          width: bitmap.width,
          height: bitmap.height,
          cleanup: () => bitmap.close?.()
        };
      } catch {
        // Fallback to HTMLImageElement below
      }
    }
    const objUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error("Could not decode image"));
        el.src = objUrl;
      });
      return {
        source: img,
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        cleanup: () => URL.revokeObjectURL(objUrl)
      };
    } catch (err) {
      URL.revokeObjectURL(objUrl);
      throw err;
    }
  }

  async function compressImageForUpload(file, { maxWidth = 1600, maxBytes = 300 * 1024 } = {}) {
    const origKb = Math.max(1, Math.round(file.size / 1024));
    // Preserve vector and animated formats verbatim
    if (file.type === "image/svg+xml" || file.type === "image/gif") {
      const dataUrl = await blobToDataUrl(file);
      const base64 = dataUrl.includes(",") ? dataUrl.split(",")[1] : "";
      const ext = file.type === "image/svg+xml" ? ".svg" : ".gif";
      return { dataUrl, base64, ext, origKb, sizeKb: origKb, width: null, height: null, compressed: false };
    }

    const drawable = await loadImageDrawable(file);
    try {
      const targetW = Math.min(drawable.width, maxWidth);
      const targetH = Math.max(1, Math.round(drawable.height * (targetW / drawable.width)));

      const drawToCanvas = (w, h) => {
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        const ctx = c.getContext("2d");
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(drawable.source, 0, 0, w, h);
        return c;
      };

      const baseCanvas = drawToCanvas(targetW, targetH);
      let outMime = "image/webp";
      let blob = await canvasToBlob(baseCanvas, outMime, 0.82);
      if (!blob || blob.type !== "image/webp") {
        outMime = "image/jpeg";
        blob = await canvasToBlob(baseCanvas, outMime, 0.82);
      }
      let outW = targetW;
      let outH = targetH;

      for (const q of [0.76, 0.70, 0.64, 0.58, 0.52, 0.46]) {
        if (!blob || blob.size <= maxBytes) break;
        const next = await canvasToBlob(baseCanvas, outMime, q);
        if (next) blob = next;
      }

      if (blob && blob.size > maxBytes) {
        for (const stepW of [1400, 1200, 1080, 960]) {
          let scale = 1;
          if (targetW > stepW) {
            scale = stepW / targetW;
          } else if (Math.max(targetW, targetH) > 1800) {
            scale = 1800 / Math.max(targetW, targetH);
          } else {
            continue;
          }
          const nw = Math.max(1, Math.round(targetW * scale));
          const nh = Math.max(1, Math.round(targetH * scale));
          const c = drawToCanvas(nw, nh);
          for (const q of [0.66, 0.58, 0.50, 0.44]) {
            const next = await canvasToBlob(c, outMime, q);
            if (next) {
              blob = next;
              outW = nw;
              outH = nh;
            }
            if (blob && blob.size <= maxBytes) break;
          }
          if (blob && blob.size <= maxBytes) break;
        }
      }

      const dataUrl = await blobToDataUrl(blob);
      const base64 = dataUrl.includes(",") ? dataUrl.split(",")[1] : "";
      const ext = outMime === "image/webp" ? ".webp" : ".jpg";
      const sizeKb = Math.max(1, Math.round(blob.size / 1024));
      return { dataUrl, base64, ext, origKb, sizeKb, width: outW, height: outH, compressed: true };
    } finally {
      drawable.cleanup();
    }
  }

  function extractYouTubeId(url) {
    if (!url || typeof url !== "string") return "";
    try {
      const parsed = new URL(url.trim());
      const host = parsed.hostname.replace(/^www\./, "");
      if (host === "youtu.be") {
        const id = parsed.pathname.slice(1).split("/")[0];
        return /^[a-zA-Z0-9_-]{6,15}$/.test(id) ? id : "";
      }
      if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
        if (parsed.pathname === "/watch") {
          const id = parsed.searchParams.get("v") || "";
          return /^[a-zA-Z0-9_-]{6,15}$/.test(id) ? id : "";
        }
        const m = parsed.pathname.match(/^\/(shorts|embed|live)\/([a-zA-Z0-9_-]{6,15})/);
        if (m) return m[2];
      }
    } catch {
      return "";
    }
    return "";
  }

  function absSiteUrl(pathOrUrl, base) {
    if (!pathOrUrl) return "";
    if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
    const cleanBase = (base || "https://pratikmule127.github.io/").replace(/\/+$/, "");
    const cleanPath = String(pathOrUrl).replace(/^\/+/, "");
    return `${cleanBase}/${cleanPath}`;
  }

  // 2-Step Destructive Confirmation Modal
  function confirmDelete({ itemName, itemType = "item", requireTypeDelete = false, onConfirm }) {
    const modal = $("confirm-modal");
    const step1 = $("confirm-step1-msg");
    const step2Box = $("confirm-step2-box");
    const step2Msg = $("confirm-step2-msg");
    const typeWrap = $("confirm-type-wrap");
    const typeInput = $("confirm-type-input");
    const cancelBtn = $("confirm-cancel-btn");
    const nextBtn = $("confirm-next-btn");
    const finalBtn = $("confirm-final-btn");

    const label = itemName || `this ${itemType}`;
    step1.textContent = `Step 1 of 2: Are you sure you want to delete "${label}" (${itemType})?`;
    step2Msg.textContent = `Final check: "${label}" will be removed from your portfolio configuration.`;
    step2Box.hidden = true;
    typeWrap.hidden = true;
    typeInput.value = "";
    nextBtn.hidden = false;
    finalBtn.hidden = true;
    finalBtn.disabled = false;
    modal.hidden = false;
    modal.setAttribute("aria-hidden", "false");

    function close() {
      modal.hidden = true;
      modal.setAttribute("aria-hidden", "true");
      cleanup();
    }

    function onNext() {
      step2Box.hidden = false;
      nextBtn.hidden = true;
      finalBtn.hidden = false;
      if (requireTypeDelete) {
        typeWrap.hidden = false;
        finalBtn.disabled = true;
        typeInput.focus();
      } else {
        finalBtn.focus();
      }
    }

    function onTypeInput() {
      if (requireTypeDelete) {
        finalBtn.disabled = typeInput.value.trim() !== "DELETE";
      }
    }

    async function onFinal() {
      finalBtn.disabled = true;
      finalBtn.textContent = "Deleting…";
      try {
        await onConfirm();
      } finally {
        finalBtn.textContent = "Yes, Delete Permanently";
        close();
      }
    }

    function onKey(e) {
      if (e.key === "Escape") close();
    }

    function onBackdrop(e) {
      if (e.target === modal) close();
    }

    function cleanup() {
      cancelBtn.removeEventListener("click", close);
      nextBtn.removeEventListener("click", onNext);
      typeInput.removeEventListener("input", onTypeInput);
      finalBtn.removeEventListener("click", onFinal);
      document.removeEventListener("keydown", onKey);
      modal.removeEventListener("click", onBackdrop);
    }

    cancelBtn.addEventListener("click", close);
    nextBtn.addEventListener("click", onNext);
    typeInput.addEventListener("input", onTypeInput);
    finalBtn.addEventListener("click", onFinal);
    document.addEventListener("keydown", onKey);
    modal.addEventListener("click", onBackdrop);
  }

  async function commitToGitHubRaw(repoPath, base64Content, commitMsg) {
    if (!session || session.mode !== "github") {
      throw new Error("GitHub Sync Mode is required to commit files.");
    }
    const cleanPath = repoPath.replace(/^\/+/, "");
    const { owner, repo, branch, token } = session;
    const apiBase = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${cleanPath}`;
    const headers = {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json"
    };

    let sha;
    const getRes = await fetch(`${apiBase}?ref=${encodeURIComponent(branch)}`, { headers });
    if (getRes.ok) {
      const meta = await getRes.json();
      sha = meta.sha;
    } else if (getRes.status !== 404) {
      throw new Error(`Failed reading ${cleanPath} (HTTP ${getRes.status})`);
    }

    const body = { message: commitMsg, content: base64Content, branch };
    if (sha) body.sha = sha;

    const putRes = await fetch(apiBase, {
      method: "PUT",
      headers,
      body: JSON.stringify(body)
    });

    if (!putRes.ok) {
      const errData = await putRes.json().catch(() => ({}));
      throw new Error(errData.message || `GitHub API HTTP ${putRes.status}`);
    }
    return putRes.json();
  }

  async function deleteFromGitHubRaw(repoPath, commitMsg) {
    if (!session || session.mode !== "github") return;
    const cleanPath = repoPath.replace(/^\/+/, "");
    const { owner, repo, branch, token } = session;
    const apiBase = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${cleanPath}`;
    const headers = {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json"
    };

    const getRes = await fetch(`${apiBase}?ref=${encodeURIComponent(branch)}`, { headers });
    if (getRes.status === 404) return;
    if (!getRes.ok) throw new Error(`HTTP ${getRes.status} reading ${cleanPath}`);
    const meta = await getRes.json();
    const delRes = await fetch(apiBase, {
      method: "DELETE",
      headers,
      body: JSON.stringify({ message: commitMsg, sha: meta.sha, branch })
    });
    if (!delRes.ok) {
      const errData = await delRes.json().catch(() => ({}));
      throw new Error(errData.message || `Delete failed (HTTP ${delRes.status})`);
    }
  }

  /**
   * Explicit image uploader with nested context folder resolution (projects/<slug>/cover, projects/<slug>/screenshots, events/<slug>, etc.)
   */
  function createImageUploader(opts) {
    const wrap = document.createElement("div");
    wrap.className = "uploader-box";

    let currentSrc = opts.src || "";
    let currentAlt = opts.alt || "";
    let currentTitle = opts.title || "";
    let folderChoice = opts.getContextFolder ? "auto" : (opts.defaultFolder || "images/photography");
    let customSubfolder = "";
    let staged = null; // { dataUrl, base64, filename, origName, sizeKb }

    function resolveTargetFolder() {
      if (folderChoice === "auto" && opts.getContextFolder) {
        return opts.getContextFolder().replace(/^\/+|\/+$/g, "");
      }
      if (folderChoice === "custom") {
        const clean = customSubfolder.toLowerCase().replace(/[^a-z0-9/_-]+/g, "-").replace(/^\/+|\/+$/g, "") || "uploads";
        return clean.startsWith("images/") ? clean : `images/${clean}`;
      }
      return folderChoice.replace(/^\/+|\/+$/g, "");
    }

    function buildTargetFilename(origName, forcedExt = null) {
      const sanitized = sanitizeBaseFilename(origName, forcedExt || ".webp");
      return `${resolveTargetFolder()}/${forcedExt ? replaceFileExtension(sanitized, forcedExt) : sanitized}`;
    }

    function render() {
      const previewUrl = staged ? staged.dataUrl : resolveAdminImageSrc(currentSrc);
      const displayFilename = staged ? staged.filename : currentSrc;
      const altOk = currentAlt.trim().length > 0;
      const cameraWarn = isCameraStyleFilename(displayFilename);
      const autoLabel = opts.getContextFolder ? `Auto (${opts.getContextFolder()}/)` : "Auto";
      const sizeLabel = staged
        ? (staged.compressed
            ? `${staged.origKb} KB → ${staged.sizeKb} KB (${staged.width}×${staged.height}, ${staged.ext.slice(1).toUpperCase()})`
            : `${staged.sizeKb} KB`)
        : "";

      wrap.innerHTML = `
        <div class="dropzone-preview" tabindex="0">
          ${
            previewUrl
              ? `<img src="${escapeHtml(previewUrl)}" alt="${escapeHtml(currentAlt || "Image preview")}">`
              : `<span>No image selected.<br>Drop file or choose below.</span>`
          }
        </div>
        <div>
          ${
            currentSrc && !staged
              ? `<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px">
                   <span class="badge badge-gh">Active</span>
                   <span class="help-text" style="margin:0">Currently saved: <code>${escapeHtml(currentSrc)}</code></span>
                 </div>`
              : ""
          }
          ${
            staged
              ? `<div class="staged-banner">
                   <span>Ready to upload (${escapeHtml(sizeLabel)}) — verify Folder, Filename &amp; Alt Text, then click Upload &amp; Save.</span>
                   <div class="btn-row">
                     <button type="button" class="btn btn-primary btn-sm" data-u-commit>Upload &amp; Save Image</button>
                     <button type="button" class="btn btn-ghost btn-sm" data-u-cancel>Cancel</button>
                   </div>
                 </div>`
              : ""
          }
          ${
            cameraWarn
              ? `<p class="warn-note" style="margin:0 0 10px">Tip: Rename camera-style filenames (e.g. <code>20251206-125625</code>) to descriptive kebab-case for better image SEO.</p>`
              : ""
          }
          <div class="field-grid-2">
            <div class="field">
              <label>Folder / Subfolder</label>
              <select data-u-folder>
                ${IMAGE_FOLDERS.map(([val, lbl]) => {
                  if (val === "auto" && !opts.getContextFolder) return "";
                  const label = val === "auto" ? autoLabel : lbl;
                  return `<option value="${val}"${folderChoice === val ? " selected" : ""}>${escapeHtml(label)}</option>`;
                }).join("")}
              </select>
            </div>
            <div class="field">
              <label>Quick-pick Existing Repo Image</label>
              <select data-u-picker>
                <option value="">Select existing image...</option>
                ${REPO_IMAGES.map((img) => `<option value="${escapeHtml(img)}"${currentSrc === img ? " selected" : ""}>${escapeHtml(img)}</option>`).join("")}
              </select>
            </div>
          </div>
          ${
            folderChoice === "custom"
              ? `<div class="field"><label>Custom Subfolder inside <code>images/</code></label><input type="text" data-u-custom-sub value="${escapeHtml(customSubfolder)}" placeholder="e.g. projects/linuxlab/diagrams"></div>`
              : ""
          }
          <div class="field">
            <label>Target Filename / Repo Path</label>
            <input type="text" data-u-filename value="${escapeHtml(displayFilename)}" placeholder="${escapeHtml(resolveTargetFolder())}/image.jpg">
          </div>
          <div class="field-grid-2">
            <div class="field">
              <label>Alt Text (SEO) <span class="seo-req-tag ${altOk ? "seo-req-ok" : "seo-req-warn"}">${altOk ? "SEO OK" : "Required"}</span></label>
              <input type="text" data-u-alt value="${escapeHtml(currentAlt)}" placeholder="Describe image for Google Images & screen readers">
            </div>
            <div class="field">
              <label>Image Title Attribute</label>
              <input type="text" data-u-title value="${escapeHtml(currentTitle)}" placeholder="Hover / SEO title">
            </div>
          </div>
          <div class="btn-row">
            <label class="btn btn-secondary btn-sm">
              Choose Image File…
              <input type="file" accept="image/*" data-u-file hidden>
            </label>
            ${opts.allowClear && (currentSrc || staged) ? `<button type="button" class="btn btn-danger-ghost btn-sm" data-u-clear>Remove Image</button>` : ""}
          </div>
        </div>
      `;

      const dropzone = wrap.querySelector(".dropzone-preview");
      const fileInput = wrap.querySelector("[data-u-file]");
      const folderSelect = wrap.querySelector("[data-u-folder]");
      const customSubInput = wrap.querySelector("[data-u-custom-sub]");
      const filenameInput = wrap.querySelector("[data-u-filename]");
      const picker = wrap.querySelector("[data-u-picker]");
      const altInput = wrap.querySelector("[data-u-alt]");
      const titleInput = wrap.querySelector("[data-u-title]");

      async function stageFile(file) {
        if (!file || !file.type.startsWith("image/")) {
          showToast("Please select a valid image file.");
          return;
        }
        try {
          showToast("Resizing & compressing image to WebP…");
          const result = await compressImageForUpload(file, { maxWidth: 1600, maxBytes: 300 * 1024 });
          staged = {
            dataUrl: result.dataUrl,
            base64: result.base64,
            origName: file.name,
            ext: result.ext,
            filename: buildTargetFilename(file.name, result.ext),
            origKb: result.origKb,
            sizeKb: result.sizeKb,
            width: result.width,
            height: result.height,
            compressed: result.compressed
          };
          render();
          showToast(
            result.compressed
              ? `Compressed ${result.origKb} KB → ${result.sizeKb} KB (${result.ext.slice(1).toUpperCase()}). Verify filename & Alt Text, then click 'Upload & Save Image'.`
              : "Preview ready. Verify Target Path & Alt Text, then click 'Upload & Save Image'."
          );
        } catch (err) {
          showToast("Image optimization failed: " + err.message);
        }
      }

      fileInput.addEventListener("change", (e) => {
        if (e.target.files?.[0]) stageFile(e.target.files[0]);
      });

      dropzone.addEventListener("dragover", (e) => {
        e.preventDefault();
        dropzone.classList.add("dragover");
      });
      dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
      dropzone.addEventListener("drop", (e) => {
        e.preventDefault();
        dropzone.classList.remove("dragover");
        if (e.dataTransfer?.files?.[0]) stageFile(e.dataTransfer.files[0]);
      });

      folderSelect.addEventListener("change", () => {
        folderChoice = folderSelect.value;
        if (staged) staged.filename = buildTargetFilename(staged.origName, staged.ext);
        render();
      });

      customSubInput?.addEventListener("input", (e) => {
        customSubfolder = e.target.value;
        if (staged) {
          staged.filename = buildTargetFilename(staged.origName, staged.ext);
          filenameInput.value = staged.filename;
        }
      });

      filenameInput.addEventListener("input", (e) => {
        if (staged) {
          staged.filename = e.target.value.trim();
        } else {
          currentSrc = e.target.value.trim();
          opts.onChangeSrc(currentSrc);
          onEdit();
        }
      });

      picker.addEventListener("change", () => {
        if (!picker.value) return;
        staged = null;
        currentSrc = picker.value;
        opts.onChangeSrc(currentSrc);
        render();
        onEdit();
      });

      altInput.addEventListener("input", (e) => {
        currentAlt = e.target.value;
        opts.onChangeAlt(currentAlt);
        const badge = wrap.querySelector(".seo-req-tag");
        if (badge) {
          const ok = currentAlt.trim().length > 0;
          badge.className = `seo-req-tag ${ok ? "seo-req-ok" : "seo-req-warn"}`;
          badge.textContent = ok ? "SEO OK" : "Required";
        }
        onEdit();
      });

      titleInput.addEventListener("input", (e) => {
        currentTitle = e.target.value;
        opts.onChangeTitle(currentTitle);
        onEdit();
      });

      wrap.querySelector("[data-u-cancel]")?.addEventListener("click", () => {
        staged = null;
        render();
      });

      wrap.querySelector("[data-u-clear]")?.addEventListener("click", () => {
        confirmDelete({
          itemName: currentSrc || "staged image",
          itemType: "image reference",
          requireTypeDelete: false,
          onConfirm: () => {
            staged = null;
            currentSrc = "";
            opts.onChangeSrc("");
            render();
            onEdit();
          }
        });
      });

      wrap.querySelector("[data-u-commit]")?.addEventListener("click", async (e) => {
        if (!staged) return;
        const targetPath = filenameInput.value.trim();
        if (!targetPath) {
          showToast("Enter a target Filename before uploading.");
          filenameInput.focus();
          return;
        }
        if (!currentAlt.trim()) {
          showToast("Enter SEO Alt Text before uploading & saving image.");
          altInput.focus();
          return;
        }

        const btn = e.currentTarget;
        btn.disabled = true;
        btn.textContent = session?.mode === "github" ? "Committing..." : "Saving...";

        try {
          if (session?.mode === "github") {
            await commitToGitHubRaw(targetPath, staged.base64, `chore: upload image ${targetPath} via admin CMS`);
            removeStoreItem(LOCAL_IMAGES_KEY, targetPath);
            if (!REPO_IMAGES.includes(targetPath)) REPO_IMAGES.push(targetPath);
            showToast(`Uploaded ${targetPath} to GitHub!`);
          } else {
            saveStoreItem(LOCAL_IMAGES_KEY, targetPath, staged.dataUrl);
            showToast(`Saved local preview at ${targetPath}`);
          }
          currentSrc = targetPath;
          opts.onChangeSrc(targetPath);
          staged = null;
          render();
          onEdit();
        } catch (err) {
          showToast("Upload failed: " + err.message);
          btn.disabled = false;
          btn.textContent = "Upload & Save Image";
        }
      });
    }

    render();
    return wrap;
  }

  function buildJsonLdObject(data) {
    const seo = data.seo || {};
    const ld = seo.jsonLd || {};
    const siteRoot = seo.canonical || ld.url || "https://pratikmule127.github.io/";
    const personId = ld.personId || "https://pratikmule127.github.io/#pratik";
    const worksFor = (ld.worksFor || []).map((org) => {
      const obj = { "@type": "Organization", name: org.name };
      if (org.url) obj.url = org.url;
      return obj;
    });

    const graph = [
      {
        "@type": "ProfilePage",
        "@id": ld.profileId || "https://pratikmule127.github.io/#profile",
        url: siteRoot,
        dateCreated: ld.dateCreated || "2026-01-01T00:00:00+05:30",
        dateModified: ld.dateModified || new Date().toISOString(),
        mainEntity: { "@id": personId }
      },
      {
        "@type": "Person",
        "@id": personId,
        identifier: ld.identifier || "Q142309355",
        name: ld.name || "Pratik Mule",
        alternateName: ld.alternateName || [],
        description: ld.description || "",
        jobTitle: ld.jobTitle || "",
        url: siteRoot,
        worksFor,
        hasCredential: (ld.hasCredential || []).map((c) => ({
          "@type": "EducationalOccupationalCredential",
          credentialCategory: c.credentialCategory || "certification",
          name: c.name
        })),
        address: {
          "@type": "PostalAddress",
          addressLocality: ld.address?.addressLocality || "",
          addressRegion: ld.address?.addressRegion || "",
          addressCountry: ld.address?.addressCountry || "IN"
        },
        image: ld.images || [],
        knowsLanguage: ld.knowsLanguage || [],
        knowsAbout: ld.knowsAbout || [],
        sameAs: ld.sameAs || []
      },
      ...(ld.websites || []).map((w) => ({
        "@type": "WebSite",
        name: w.name,
        url: w.url,
        creator: { "@id": personId }
      }))
    ];

    (data.projects || []).forEach((proj) => {
      const appNode = {
        "@type": proj.githubUrl ? ["SoftwareApplication", "SoftwareSourceCode"] : "SoftwareApplication",
        name: proj.title,
        description: proj.description,
        url: proj.liveUrl || absSiteUrl(proj.detailUrl, siteRoot),
        author: { "@id": personId }
      };
      if (proj.githubUrl) appNode.codeRepository = proj.githubUrl;
      if (proj.coverImage && !proj.coverImage.startsWith("data:")) {
        appNode.image = absSiteUrl(proj.coverImage, siteRoot);
      }
      graph.push(appNode);

      const ytId = extractYouTubeId(proj.youtubeUrl);
      if (ytId) {
        graph.push({
          "@type": "VideoObject",
          name: `${proj.title} Demo Video`,
          description: proj.description,
          thumbnailUrl: `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`,
          embedUrl: `https://www.youtube-nocookie.com/embed/${ytId}`,
          contentUrl: proj.youtubeUrl,
          author: { "@id": personId }
        });
      }

      (proj.blogPosts || []).forEach((post) => {
        if (post.url) {
          graph.push({ "@type": "Article", headline: post.title || proj.title, url: post.url, author: { "@id": personId } });
        }
      });
    });

    (data.blog?.articles || []).forEach((art) => {
      if (art.url) {
        const node = { "@type": "BlogPosting", headline: art.title, description: art.summary || "", url: art.url, author: { "@id": personId } };
        if (art.publishedDate) node.datePublished = art.publishedDate;
        if (art.coverImage && !art.coverImage.startsWith("data:")) node.image = absSiteUrl(art.coverImage, siteRoot);
        graph.push(node);
      }
    });

    (data.customSections || []).forEach((sec) => {
      if (sec.visible === false) return;
      (sec.items || []).forEach((item) => {
        const ytId = extractYouTubeId(item.youtubeUrl);
        if (ytId) {
          graph.push({
            "@type": "VideoObject",
            name: item.title || sec.title,
            description: item.text || sec.subtitle || "",
            thumbnailUrl: `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`,
            embedUrl: `https://www.youtube-nocookie.com/embed/${ytId}`,
            contentUrl: item.youtubeUrl,
            author: { "@id": personId }
          });
        }
        if (item.blogUrl) {
          graph.push({ "@type": "BlogPosting", headline: item.title || item.blogLabel || sec.title, url: item.blogUrl, author: { "@id": personId } });
        }
      });
    });

    return { "@context": "https://schema.org", "@graph": graph };
  }

  function resolveProjectDetailFile(proj) {
    const raw = String(proj?.detailUrl || "").trim().replace(/^\/+/, "");
    if (raw && !/^https?:\/\//i.test(raw) && raw.toLowerCase().endsWith(".html")) {
      return raw.startsWith("projects/html/") ? raw : `projects/html/${raw.split("/").pop()}`;
    }
    return `projects/html/${slugify(proj?.title, proj?.id || "project")}.html`;
  }

  function detailRelativePath(p) {
    if (!p) return "";
    const s = String(p).trim();
    if (/^(https?:\/\/|data:|\/|\.\.\/)/i.test(s)) return s;
    if (s.startsWith("projects/")) return `../${s.slice("projects/".length)}`;
    return `../../${s}`;
  }

  function buildProjectDetailHtml(proj, data) {
    const siteRoot = (data?.seo?.canonical || "https://pratikmule127.github.io/").replace(/\/+$/, "");
    const detailFile = resolveProjectDetailFile(proj);
    const pageUrl = `${siteRoot}/${detailFile}`;
    const titleText = proj.title || "Project";
    const descText = proj.description || `${titleText} built by Pratik Mule.`;
    const metaDesc = (proj.metaDescription || "").trim() || descText;
    const ogImg = proj.ogImage && !proj.ogImage.startsWith("data:")
      ? absSiteUrl(proj.ogImage, siteRoot)
      : (proj.coverImage && !proj.coverImage.startsWith("data:")
          ? absSiteUrl(proj.coverImage, siteRoot)
          : (data?.seo?.ogImage || `${siteRoot}/images/profile/pratik-mule.jpeg`));
    const tags = Array.isArray(proj.tags) ? proj.tags : [];
    const ytId = extractYouTubeId(proj.youtubeUrl);
    const shots = Array.isArray(proj.screenshots) ? proj.screenshots.filter((s) => s.src) : [];
    const blogs = Array.isArray(proj.blogPosts) ? proj.blogPosts.filter((b) => b.url) : [];

    const appSchema = {
      "@context": "https://schema.org",
      "@type": proj.githubUrl ? ["SoftwareApplication", "SoftwareSourceCode"] : "SoftwareApplication",
      name: titleText,
      url: proj.liveUrl || pageUrl,
      description: descText,
      mainEntityOfPage: pageUrl,
      creator: {
        "@type": "Person",
        "@id": `${siteRoot}/#pratik`,
        name: data?.profile?.name || "Pratik Mule",
        url: `${siteRoot}/`
      }
    };
    if (proj.githubUrl) appSchema.codeRepository = proj.githubUrl;
    if (proj.coverImage && !proj.coverImage.startsWith("data:")) {
      appSchema.image = absSiteUrl(proj.coverImage, siteRoot);
    }

    const breadcrumbSchema = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: data?.profile?.name || "Pratik Mule", item: `${siteRoot}/` },
        { "@type": "ListItem", position: 2, name: titleText, item: pageUrl }
      ]
    };

    const extraSchemas = [];
    if (ytId) {
      extraSchemas.push({
        "@context": "https://schema.org",
        "@type": "VideoObject",
        name: `${titleText} Demo Video`,
        description: descText,
        thumbnailUrl: `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`,
        embedUrl: `https://www.youtube-nocookie.com/embed/${ytId}`,
        contentUrl: proj.youtubeUrl
      });
    }

    const coverBlock = proj.coverImage
      ? `<div id="detail-cover-wrap" style="margin-top:24px"><img src="${escapeHtml(detailRelativePath(proj.coverImage))}" alt="${escapeHtml(proj.coverAlt || titleText)}" title="${escapeHtml(proj.coverTitle || titleText)}" loading="lazy" style="width:100%;max-height:420px;object-fit:cover;border-radius:14px;border:1px solid var(--line);"></div>`
      : `<div id="detail-cover-wrap" style="margin-top:24px" hidden></div>`;

    const tagsBlock = tags.length
      ? `<section id="detail-tags-section" class="section"><div class="section-header"><h2>Tech Stack &amp; Highlights</h2><span class="section-kicker">Stack</span></div><ul id="detail-tags" class="tags">${tags.map((t) => `<li>${escapeHtml(t)}</li>`).join("")}</ul></section>`
      : `<section id="detail-tags-section" class="section" hidden><div class="section-header"><h2>Tech Stack &amp; Highlights</h2><span class="section-kicker">Stack</span></div><ul id="detail-tags" class="tags"></ul></section>`;

    const actionButtons = [];
    if (proj.liveUrl && proj.liveUrl !== "https://") {
      actionButtons.push(`<a class="btn btn-primary" href="${escapeHtml(proj.liveUrl)}" target="_blank" rel="noopener noreferrer">Open Live ↗</a>`);
    }
    if (proj.githubUrl) {
      actionButtons.push(`<a class="btn btn-secondary" href="${escapeHtml(proj.githubUrl)}" target="_blank" rel="noopener noreferrer">Source on GitHub ↗</a>`);
    }
    blogs.forEach((b) => {
      actionButtons.push(`<a class="btn btn-secondary" href="${escapeHtml(b.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(b.title || "Read Blog")} ↗</a>`);
    });
    if (ytId) {
      actionButtons.push(`<button type="button" class="btn btn-secondary" data-yt-id="${escapeHtml(ytId)}" data-yt-title="${escapeHtml(titleText)}">▶ Watch Video</button>`);
    }

    const shotsHtml = shots
      .map((s) => `<figure class="card gallery-card"><div class="gallery-media" role="button" tabindex="0" data-lightbox-src="${escapeHtml(detailRelativePath(s.src))}" data-lightbox-caption="${escapeHtml(s.caption || s.alt || titleText)}"><img src="${escapeHtml(detailRelativePath(s.src))}" alt="${escapeHtml(s.alt || titleText + " screenshot")}" title="${escapeHtml(s.title || s.caption || "")}" loading="lazy"></div>${s.caption ? `<figcaption>${escapeHtml(s.caption)}</figcaption>` : ""}</figure>`)
      .join("\n");

    return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(titleText)} by Pratik Mule</title>
<meta name="description" content="${escapeHtml(metaDesc)}">
<meta name="robots" content="index, follow">
<link rel="canonical" href="${escapeHtml(pageUrl)}">
<meta property="og:type" content="website">
<meta property="og:title" content="${escapeHtml(titleText)} by Pratik Mule">
<meta property="og:description" content="${escapeHtml(metaDesc)}">
<meta property="og:url" content="${escapeHtml(pageUrl)}">
<meta property="og:image" content="${escapeHtml(ogImg)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${escapeHtml(titleText)} by Pratik Mule">
<meta name="twitter:description" content="${escapeHtml(metaDesc)}">
<meta name="twitter:image" content="${escapeHtml(ogImg)}">
<script type="application/ld+json">${JSON.stringify(appSchema)}</script>
<script type="application/ld+json">${JSON.stringify(breadcrumbSchema)}</script>
${extraSchemas.map((s) => `<script type="application/ld+json">${JSON.stringify(s)}</script>`).join("\n")}
<link rel="stylesheet" href="../../assets/css/styles.css">
<script defer src="../../assets/js/portfolio.js"></script>
</head>
<body>
<div class="topbar">
  <div class="topbar-inner">
    <a class="brand-mark" href="/"><span class="prompt">$</span> pratikmule127</a>
    <a class="back-link" href="/">← Back to Portfolio</a>
  </div>
</div>

<main data-auto-detail="1" data-detail-file="${escapeHtml(detailFile)}" data-project-id="${escapeHtml(proj.id || "")}">
<header class="detail-hero">
  <span id="detail-status" class="badge ${statusBadgeClass(proj.status || "Live")}">${escapeHtml(proj.status || "Live Project")}</span>
  <h1 id="detail-title">${escapeHtml(titleText)}</h1>
  <p id="detail-role" class="role">${escapeHtml(tags.join(" · ") || "Built by Pratik Mule")}</p>
  <p class="meta-line">Built by <a href="/">Pratik Mule</a> · Nexvelor</p>
</header>

${coverBlock}

<section class="detail-overview">
  <p id="detail-description">${escapeHtml(descText)}</p>
</section>

${tagsBlock}

<section class="section">
  <div id="detail-actions" class="detail-actions">
    ${actionButtons.join("\n    ")}
  </div>
</section>

<section id="project-screenshots" class="section" data-project-id="${escapeHtml(proj.id || "")}"${shots.length > 0 ? "" : " hidden"}>
  <div class="section-header">
    <h2>Screenshots</h2>
    <span class="section-kicker">Gallery</span>
  </div>
  <div id="detail-screenshots-grid" class="grid gallery-grid">
    ${shotsHtml}
  </div>
</section>

<footer>
  <a href="/">← All projects by Pratik Mule</a>
</footer>
</main>

<div id="lightbox" class="lightbox" aria-hidden="true" role="dialog" aria-label="Image preview"><div class="lightbox-content"><img id="lightbox-img" src="" alt=""><div class="lightbox-bar"><p id="lightbox-caption" class="lightbox-caption"></p><div class="screenshots-modal-nav"><span id="lightbox-counter" class="mute" style="font-size:0.82rem"></span><button id="lightbox-prev" class="lightbox-close" type="button">← Prev</button><button id="lightbox-next" class="lightbox-close" type="button">Next →</button><button id="lightbox-close" class="lightbox-close" type="button">Close ✕</button></div></div></div></div>
<div id="video-modal" class="lightbox" aria-hidden="true" role="dialog" aria-label="Video player"><div class="lightbox-content"><div id="video-frame-wrap" class="video-frame-wrap"></div><div class="lightbox-bar"><p id="video-modal-title" class="lightbox-caption"></p><button id="video-modal-close" class="lightbox-close" type="button">Close ✕</button></div></div></div>
</body>
</html>
`;
  }

  function statusBadgeClass(status) {
    const s = String(status || "").toLowerCase();
    if (s === "live") return "badge-live";
    if (s === "beta") return "badge-beta";
    if (s.includes("open")) return "badge-oss";
    if (s === "archived") return "badge-archived";
    return "badge-neutral";
  }

  function renderExtraLinksStatic(githubUrl, blogPosts, youtubeUrl, screenshots, projIdx, title) {
    const links = [];
    if (githubUrl) links.push(`<a class="mini-link" href="${escapeHtml(githubUrl)}" target="_blank" rel="noopener noreferrer">GitHub Source ↗</a>`);
    (blogPosts || []).forEach((p) => {
      if (p?.url) links.push(`<a class="mini-link" href="${escapeHtml(p.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(p.title || "Read Article")} ↗</a>`);
    });
    if (Array.isArray(screenshots) && screenshots.filter((s) => s.src).length > 0) {
      links.push(`<button type="button" class="mini-link" data-proj-shots="${projIdx}">Screenshots (${screenshots.filter((s) => s.src).length})</button>`);
    }
    const ytId = extractYouTubeId(youtubeUrl);
    if (ytId) {
      links.push(`<button type="button" class="mini-link mini-link-video" data-yt-id="${escapeHtml(ytId)}" data-yt-title="${escapeHtml(title || "Video")}">▶ Watch Video</button>`);
    }
    return links.length ? `<div class="card-extra-links">${links.join("")}</div>` : "";
  }

  function buildStaticIndexHtml(data) {
    const seo = data.seo || {};
    const prof = data.profile || {};
    const about = data.about || {};
    const photo = data.photography || {};
    const photos = (photo.photos || []).filter((x) => x.src);
    const blogData = data.blog || {};
    const articles = blogData.articles || [];
    const resume = data.resume || {};
    const activeResume = (resume.files || []).find((f) => f.id === resume.activeId) || (resume.files || [])[0];
    const showResume = Boolean(resume.visible !== false && activeResume?.path);
    const resumeBtnLabel = escapeHtml(resume.buttonLabel || "Download Resume");
    const jsonLdString = JSON.stringify(buildJsonLdObject(data), null, 2);

    const socialHtml = (prof.socialLinks || [])
      .map((l) => `    <a rel="${escapeHtml(l.rel || "me")} noopener noreferrer" target="_blank" href="${escapeHtml(l.url)}">${escapeHtml(l.label)}</a>`)
      .join("\n");

    const projectsHtml = (data.projects || [])
      .map((p, idx) => {
        const cover = p.coverImage
          ? `<div class="project-cover"><img src="${escapeHtml(p.coverImage)}" alt="${escapeHtml(p.coverAlt || p.title)}" title="${escapeHtml(p.coverTitle || p.title)}" loading="lazy"></div>\n      `
          : "";
        const tags = (p.tags || []).length ? `<ul class="mini-tags">${p.tags.map((t) => `<li>${escapeHtml(t)}</li>`).join("")}</ul>` : "";
        const extra = renderExtraLinksStatic(p.githubUrl, p.blogPosts, p.youtubeUrl, p.screenshots, idx, p.title);
        const detailBtn = p.detailUrl
          ? `\n        <a class="btn btn-secondary" href="${escapeHtml(p.detailUrl)}">${escapeHtml(p.detailLabel || p.title + " details")} →</a>`
          : "";
        const titleHtml = p.detailUrl ? `<a href="${escapeHtml(p.detailUrl)}">${escapeHtml(p.title)}</a>` : escapeHtml(p.title);
        return `    <article class="card">
      ${cover}<div class="card-top">
        <h3>${titleHtml}</h3>
        ${p.status ? `<span class="badge ${statusBadgeClass(p.status)}">${escapeHtml(p.status)}</span>` : ""}
      </div>
      <p>${escapeHtml(p.description)}</p>
      ${tags}
      ${extra}
      <div class="card-actions">
        <a class="btn btn-primary" href="${escapeHtml(p.liveUrl)}" target="_blank" rel="noopener noreferrer">Open Live ↗</a>${detailBtn}
      </div>
    </article>`;
      })
      .join("\n");

    const toolsHtml = (data.openSourceTools || [])
      .map((t) => `    <article class="card"><div class="card-top"><h3>${escapeHtml(t.title)}</h3>${t.tag ? `<span class="badge badge-neutral">${escapeHtml(t.tag)}</span>` : ""}</div><p>${escapeHtml(t.description)}</p><div class="card-actions"><a class="btn btn-secondary" href="${escapeHtml(t.url)}" target="_blank" rel="noopener noreferrer">View on GitHub ↗</a></div></article>`)
      .join("\n");

    const blogCardsHtml = articles.length
      ? articles
          .map((art) => {
            const cover = art.coverImage ? `<div class="project-cover"><img src="${escapeHtml(art.coverImage)}" alt="${escapeHtml(art.coverAlt || art.title)}" title="${escapeHtml(art.coverTitle || art.title)}" loading="lazy"></div>` : "";
            return `<article class="card">${cover}<div class="blog-meta">${art.platform ? `<span class="badge badge-neutral">${escapeHtml(art.platform)}</span>` : ""}${art.publishedDate ? `<span>${escapeHtml(art.publishedDate)}</span>` : ""}${art.projectTag ? `<span class="badge badge-accent">${escapeHtml(art.projectTag)}</span>` : ""}</div><div class="card-top"><h3>${escapeHtml(art.title)}</h3></div><p>${escapeHtml(art.summary || "")}</p><div class="card-actions"><a class="btn btn-primary" href="${escapeHtml(art.url)}" target="_blank" rel="noopener noreferrer">Read Article ↗</a></div></article>`;
          })
          .join("\n")
      : '<div class="about-card"><p>No articles added yet.</p></div>';

    const customMap = new Map();
    (data.customSections || []).forEach((sec) => {
      const items = sec.items || [];
      const body = sec.body ? `<div class="about-card" style="margin-bottom:16px"><p>${formatInlineBold(sec.body)}</p></div>` : "";
      let inner = "";
      if (sec.layout === "list") {
        inner = `<div class="custom-list">${items.map((it) => `<article class="list-row"><div class="list-row-main"><h3>${escapeHtml(it.title)}</h3>${it.text ? `<p>${escapeHtml(it.text)}</p>` : ""}</div><div class="list-row-actions">${it.externalUrl ? `<a class="btn btn-primary" href="${escapeHtml(it.externalUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(it.externalLabel || "Visit")} ↗</a>` : ""}</div></article>`).join("")}</div>`;
      } else if (sec.layout === "text") {
        inner = items.map((it) => `<div class="about-card" style="margin-bottom:14px">${it.title ? `<h3 style="margin-bottom:8px">${escapeHtml(it.title)}</h3>` : ""}<p>${formatInlineBold(it.text || "")}</p></div>`).join("");
      } else if (sec.layout === "gallery") {
        inner = `<div class="grid gallery-grid">${items.map((it) => `<figure class="card gallery-card">${it.image ? `<div class="gallery-media" role="button" tabindex="0" data-lightbox-src="${escapeHtml(it.image)}" data-lightbox-caption="${escapeHtml(it.text || it.title || "")}"><img src="${escapeHtml(it.image)}" alt="${escapeHtml(it.imageAlt || it.title || "")}" title="${escapeHtml(it.imageTitle || it.title || "")}" loading="lazy"></div>` : ""}<figcaption>${escapeHtml(it.text || it.title || "")}</figcaption></figure>`).join("")}</div>`;
      } else {
        inner = `<div class="grid projects-grid">${items.map((it) => `<article class="card">${it.image ? `<div class="project-cover"><img src="${escapeHtml(it.image)}" alt="${escapeHtml(it.imageAlt || it.title || "")}" title="${escapeHtml(it.imageTitle || it.title || "")}" loading="lazy"></div>` : ""}<div class="card-top"><h3>${escapeHtml(it.title)}</h3></div><p>${escapeHtml(it.text || "")}</p>${renderExtraLinksStatic("", it.blogUrl ? [{ title: it.blogLabel || "Read Article", url: it.blogUrl }] : [], it.youtubeUrl, [], 0, it.title)}${it.externalUrl ? `<div class="card-actions"><a class="btn btn-primary" href="${escapeHtml(it.externalUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(it.externalLabel || "Open Link")} ↗</a></div>` : ""}</article>`).join("")}</div>`;
      }
      customMap.set(sec.id, `<section id="section-${escapeHtml(sec.id)}" class="section"${sec.visible === false ? " hidden" : ""}><div class="section-header"><h2>${escapeHtml(sec.title)}</h2><span class="section-kicker">${escapeHtml(sec.kicker || "Featured")}</span></div>${sec.subtitle ? `<p class="section-subtitle">${escapeHtml(sec.subtitle)}</p>` : ""}${body}${inner}</section>`);
    });

    const coreHtmlMap = {
      about: (vis) => `<section id="about" class="section"${vis ? "" : " hidden"}><div class="section-header"><h2 id="about-heading">${escapeHtml(about.heading || "About Pratik Mule")}</h2><span class="section-kicker">Profile</span></div><div class="about-card"><p id="about-text">${formatInlineBold(about.text || "")}</p></div></section>`,
      projects: (vis) => `<section id="projects" class="section"${vis ? "" : " hidden"}><div class="section-header"><h2>Live Projects by Pratik Mule</h2><span class="section-kicker">Production</span></div><div id="projects-grid" class="grid projects-grid">\n${projectsHtml}\n</div></section>`,
      openSource: (vis) => `<section id="open-source" class="section"${vis ? "" : " hidden"}><div class="section-header"><h2>Open Source Tools</h2><span class="section-kicker">GitHub</span></div><div id="tools-grid" class="grid tools-grid">\n${toolsHtml}\n</div></section>`,
      blog: (vis) => `<section id="blog" class="section"${vis && (articles.length > 0 || blogData.showWhenEmpty) ? "" : " hidden"}><div class="section-header"><h2 id="blog-heading">${escapeHtml(blogData.heading || "Blog & Articles")}</h2><span class="section-kicker">Writing</span></div><p id="blog-intro" class="section-subtitle">${escapeHtml(blogData.intro || "")}</p><div id="blog-grid" class="grid blog-grid">${blogCardsHtml}</div></section>`,
      photography: (vis) => `<section id="photography" class="section"${vis && (photos.length > 0 || photo.showWhenEmpty !== false) ? "" : " hidden"}><div class="section-header"><h2 id="photography-heading">${escapeHtml(photo.heading || "Photography by Pratik Mule")}</h2><span class="section-kicker">Visuals</span></div><div class="photo-feature"><div class="photo-feature-text"><p id="photography-intro">${escapeHtml(photo.intro || "")}</p></div><span class="badge badge-neutral">Curated Visual Log</span></div><div id="photo-carousel-wrap" class="photo-carousel-wrap"${photos.length === 0 ? " hidden" : ""}><div class="photo-carousel-toolbar"><button id="photo-prev" class="carousel-btn" type="button" aria-label="Previous photo">←</button><button id="photo-next" class="carousel-btn" type="button" aria-label="Next photo">→</button></div><div id="photography-gallery" class="photo-carousel-track" tabindex="0" aria-label="Photography carousel">${photos.map((item) => `<figure class="card gallery-card photo-slide"><div class="gallery-media" role="button" tabindex="0" data-lightbox-src="${escapeHtml(item.src)}" data-lightbox-caption="${escapeHtml(item.caption || item.alt || "")}"><img src="${escapeHtml(item.src)}" alt="${escapeHtml(item.alt || item.caption || "")}" title="${escapeHtml(item.title || item.caption || "")}" loading="lazy"></div><figcaption>${escapeHtml(item.caption || "")}</figcaption></figure>`).join("\n")}</div></div></section>`,
      skills: (vis) => `<section id="skills" class="section"${vis ? "" : " hidden"}><div class="section-header"><h2>Skills</h2><span class="section-kicker">Stack</span></div><ul id="skills-list" class="tags">${(data.skills || []).map((s) => `<li>${escapeHtml(s)}</li>`).join("")}</ul></section>`,
      credentials: (vis) => `<section id="credentials" class="section"${vis ? "" : " hidden"}><div class="section-header"><h2>Certification, Education &amp; Community</h2><span class="section-kicker">Credentials</span></div><div id="credentials-grid" class="grid credentials-grid">${(data.credentials || []).map((c) => `<div class="card"><div class="card-top"><h3>${escapeHtml(c.title)}</h3>${c.badge ? `<span class="badge badge-accent">${escapeHtml(c.badge)}</span>` : ""}</div><p>${escapeHtml(c.description)}</p></div>`).join("")}</div></section>`,
      talks: (vis) => `<section id="talks" class="section"${vis ? "" : " hidden"}><div class="section-header"><h2>Community Talks &amp; Sessions</h2><span class="section-kicker">Gallery</span></div><div id="talks-grid" class="grid gallery-grid">${(data.talks || []).map((t) => `<figure class="card gallery-card"><div class="gallery-media" role="button" tabindex="0" data-lightbox-src="${escapeHtml(t.image)}" data-lightbox-caption="${escapeHtml(t.caption || t.alt || "")}"><img src="${escapeHtml(t.image)}" alt="${escapeHtml(t.alt || "")}" title="${escapeHtml(t.title || "")}" loading="lazy"></div><figcaption>${escapeHtml(t.caption)}</figcaption></figure>`).join("")}</div></section>`
    };

    const orderedSectionsHtml = (data.sectionOrder || DEFAULT_CORE_SECTIONS)
      .map((entry) => {
        if (entry.kind === "custom") return customMap.get(entry.key) || "";
        return coreHtmlMap[entry.key] ? coreHtmlMap[entry.key](entry.visible !== false) : "";
      })
      .join("\n");

    return `<!doctype html>
<html lang="en">
<head>
${seo.domainVerify ? `<meta name="p:domain_verify" content="${escapeHtml(seo.domainVerify)}"/>\n` : ""}<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(seo.title)}</title>
<meta name="description" content="${escapeHtml(seo.description)}">
<meta name="keywords" content="${escapeHtml(seo.keywords)}">
<meta name="author" content="${escapeHtml(seo.author)}">
<meta name="robots" content="${escapeHtml(seo.robots)}">
<link rel="canonical" href="${escapeHtml(seo.canonical)}">
<meta property="og:type" content="${escapeHtml(seo.ogType || "profile")}">
<meta property="profile:first_name" content="${escapeHtml(seo.profileFirstName || "Pratik")}">
<meta property="profile:last_name" content="${escapeHtml(seo.profileLastName || "Mule")}">
<meta property="og:title" content="${escapeHtml(seo.ogTitle)}">
<meta property="og:description" content="${escapeHtml(seo.ogDescription)}">
<meta property="og:url" content="${escapeHtml(seo.ogUrl)}">
<meta property="og:image" content="${escapeHtml(seo.ogImage)}">
<meta property="og:image:alt" content="${escapeHtml(seo.ogImageAlt)}">
<meta name="twitter:card" content="${escapeHtml(seo.twitterCard || "summary_large_image")}">
<meta name="twitter:title" content="${escapeHtml(seo.twitterTitle)}">
<meta name="twitter:description" content="${escapeHtml(seo.twitterDescription)}">
<meta name="twitter:image" content="${escapeHtml(seo.twitterImage)}">
<script type="application/ld+json" id="json-ld-data">
${jsonLdString}
</script>
<link rel="stylesheet" href="assets/css/styles.css">
<script defer src="assets/js/portfolio.js"></script>
</head>
<body>
<div class="topbar">
  <div class="topbar-inner">
    <a class="brand-mark" href="./"><span class="prompt">$</span> pratikmule127</a>
    <nav class="topnav" aria-label="Page sections">
      <a href="#about">About</a>
      <a href="#projects">Projects</a>
      <a href="#open-source">Open Source</a>
      <a id="nav-blog" href="#blog"${articles.length > 0 || blogData.showWhenEmpty ? "" : " hidden"}>Blog</a>
      <a href="#skills">Skills</a>
      <a href="#talks">Talks</a>
      <a id="nav-resume-link" class="nav-resume-btn" href="${showResume ? escapeHtml(activeResume.path) : "#"}"${showResume ? ` download="${escapeHtml(activeResume.filename)}" target="_blank" rel="noopener noreferrer"` : " hidden"}>${resumeBtnLabel}</a>
    </nav>
  </div>
</div>
<main>
<header class="hero">
  <div class="avatar-wrap">
    <img id="hero-avatar" class="avatar" src="${escapeHtml(prof.photo || "images/profile/pratik-mule.jpeg")}" alt="${escapeHtml(prof.photoAlt || prof.name)}" title="${escapeHtml(prof.photoTitle || prof.name)}" width="136" height="136">
  </div>
  <div><span id="hero-status" class="status-pill"${prof.statusText ? "" : ' style="display:none"'}><span class="status-dot" aria-hidden="true"></span>${escapeHtml(prof.statusText || "")}</span></div>
  <h1 id="hero-name">${escapeHtml(prof.name)}</h1>
  <p id="hero-headline" class="role">${escapeHtml(prof.headline)}</p>
  <p class="location"><span id="hero-location-text">${escapeHtml(prof.location)}</span></p>
  <nav id="hero-links" class="links" aria-label="Social and Professional Profiles">
${socialHtml}
  </nav>
  <div id="hero-resume-wrap" class="hero-cta-row"${showResume ? "" : " hidden"}>${showResume ? `<a class="btn btn-primary" href="${escapeHtml(activeResume.path)}" download="${escapeHtml(activeResume.filename)}" target="_blank" rel="noopener noreferrer">↓ ${resumeBtnLabel}</a>` : ""}</div>
</header>
<div id="sections-container">
${orderedSectionsHtml}
</div>
<div id="custom-sections-root"></div>
<footer><p id="footer-text">${escapeHtml(data.footer?.text || "© 2026 Pratik Mule")}</p></footer>
</main>
<div id="lightbox" class="lightbox" aria-hidden="true" role="dialog" aria-label="Image preview"><div class="lightbox-content"><img id="lightbox-img" src="" alt=""><div class="lightbox-bar"><p id="lightbox-caption" class="lightbox-caption"></p><div class="screenshots-modal-nav"><span id="lightbox-counter" class="mute" style="font-size:0.82rem"></span><button id="lightbox-prev" class="lightbox-close" type="button" aria-label="Previous image">← Prev</button><button id="lightbox-next" class="lightbox-close" type="button" aria-label="Next image">Next →</button><button id="lightbox-close" class="lightbox-close" type="button">Close ✕</button></div></div></div></div>
<div id="video-modal" class="lightbox" aria-hidden="true" role="dialog" aria-label="Video player"><div class="lightbox-content"><div id="video-frame-wrap" class="video-frame-wrap"></div><div class="lightbox-bar"><p id="video-modal-title" class="lightbox-caption"></p><button id="video-modal-close" class="lightbox-close" type="button">Close ✕</button></div></div></div>
<div id="screenshots-modal" class="lightbox" aria-hidden="true" role="dialog" aria-label="Project screenshots"><div class="lightbox-content"><img id="shots-img" src="" alt=""><div class="lightbox-bar"><p id="shots-caption" class="lightbox-caption"></p><div class="screenshots-modal-nav"><span id="shots-counter" class="mute" style="font-size:0.82rem"></span><button id="shots-prev" class="lightbox-close" type="button">← Prev</button><button id="shots-next" class="lightbox-close" type="button">Next →</button><button id="shots-close" class="lightbox-close" type="button">Close ✕</button></div></div></div></div>
</body>
</html>
`;
  }

  function collectSitemapEntries(data) {
    const base = (data.seo?.canonical || "https://pratikmule127.github.io/").replace(/\/+$/, "");
    const today = new Date().toISOString().slice(0, 10);
    const entries = new Map();

    function addImage(pageUrl, pathOrUrl, title) {
      if (!pathOrUrl || String(pathOrUrl).startsWith("data:")) return;
      const loc = absSiteUrl(pathOrUrl, base);
      if (!loc) return;
      const entry = entries.get(pageUrl);
      if (!entry) return;
      if (!entry.images.has(loc)) {
        entry.images.set(loc, String(title || "").trim());
      }
    }

    const homeUrl = `${base}/`;
    entries.set(homeUrl, { lastmod: today, images: new Map() });
    if (data.profile?.photo) {
      addImage(homeUrl, data.profile.photo, data.profile.photoTitle || data.profile.name || "");
    }
    (data.projects || []).forEach((p) => {
      if (p.coverImage) addImage(homeUrl, p.coverImage, p.coverTitle || p.title || "");
    });
    (data.blog?.articles || []).forEach((a) => {
      if (a.coverImage) addImage(homeUrl, a.coverImage, a.coverTitle || a.title || "");
    });
    (data.photography?.photos || []).forEach((ph) => {
      if (ph.src) addImage(homeUrl, ph.src, ph.title || ph.alt || ph.caption || "");
    });
    (data.talks || []).forEach((t) => {
      if (t.image) addImage(homeUrl, t.image, t.title || t.alt || t.caption || "");
    });
    (data.customSections || []).forEach((sec) => {
      if (sec.visible === false) return;
      (sec.items || []).forEach((it) => {
        if (it.image) addImage(homeUrl, it.image, it.imageTitle || it.title || it.imageAlt || "");
      });
    });

    const coreDetailPages = [
      "projects/html/dblab.html",
      "projects/html/linuxlab.html",
      "projects/html/nexvelor-cloud.html",
      "projects/html/sanskrit-ai.html"
    ];
    coreDetailPages.forEach((p) => {
      const url = `${base}/${p}`;
      if (!entries.has(url)) entries.set(url, { lastmod: today, images: new Map() });
    });

    (data.projects || []).forEach((p) => {
      if (p.detailUrl && !/^https?:\/\//i.test(p.detailUrl) && !p.detailUrl.startsWith("admin")) {
        const clean = p.detailUrl.replace(/^\/+/, "");
        const finalPath = clean.startsWith("projects/html/") ? clean : `projects/html/${clean.split("/").pop()}`;
        const url = `${base}/${finalPath}`;
        if (!entries.has(url)) entries.set(url, { lastmod: today, images: new Map() });
        if (p.coverImage) addImage(url, p.coverImage, p.coverTitle || p.title || "");
        (p.screenshots || []).forEach((sh) => {
          if (sh.src) addImage(url, sh.src, sh.title || sh.caption || sh.alt || p.title || "");
        });
      }
    });

    return entries;
  }

  function generateSitemapXml(data) {
    const entries = collectSitemapEntries(data);
    const rows = Array.from(entries.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([loc, info]) => {
        const imgs = Array.from(info.images.entries())
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([imgLoc, imgTitle]) => {
            const titleXml = imgTitle ? `\n      <image:title>${escapeHtml(imgTitle)}</image:title>` : "";
            return `    <image:image>\n      <image:loc>${escapeHtml(imgLoc)}</image:loc>${titleXml}\n    </image:image>`;
          })
          .join("\n");
        const body = imgs ? `\n${imgs}\n  ` : "\n  ";
        return `  <url>\n    <loc>${escapeHtml(loc)}</loc>\n    <lastmod>${info.lastmod}</lastmod>${body}</url>`;
      })
      .join("\n");
    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${rows}\n</urlset>\n`;
  }

  function renderOverview() {
    const stats = $("overview-stats");
    if (!stats || !state) return;
    const cards = [
      { label: "Live Projects", value: state.projects?.length || 0 },
      { label: "Open Source Tools", value: state.openSourceTools?.length || 0 },
      { label: "Blog Articles", value: state.blog?.articles?.length || 0 },
      { label: "Sections Configured", value: state.sectionOrder?.length || 0 },
      { label: "Skills", value: state.skills?.length || 0 },
      { label: "Resumes", value: state.resume?.files?.length || 0 }
    ];
    stats.innerHTML = cards
      .map((c) => `<div class="stat-box"><div class="stat-value">${c.value}</div><div class="stat-label">${c.label}</div></div>`)
      .join("");
  }

  function renderProfileTab() {
    const p = state.profile;
    $("prof-name").value = p.name || "";
    $("prof-status").value = p.statusText || "";
    $("prof-headline").value = p.headline || "";
    $("prof-location").value = p.location || "";

    const uploaderHost = $("profile-image-uploader");
    uploaderHost.innerHTML = "";
    uploaderHost.appendChild(
      createImageUploader({
        src: p.photo || "",
        alt: p.photoAlt || "",
        title: p.photoTitle || "",
        defaultFolder: "images/profile",
        allowClear: false,
        onChangeSrc: (val) => { p.photo = val; },
        onChangeAlt: (val) => { p.photoAlt = val; },
        onChangeTitle: (val) => { p.photoTitle = val; }
      })
    );

    const list = $("social-links-list");
    list.innerHTML = "";
    (p.socialLinks || []).forEach((link, idx) => {
      const card = document.createElement("div");
      card.className = "crud-item";
      card.innerHTML = `
        <div class="crud-item-bar">
          <span class="crud-item-title">#${idx + 1} · <span class="item-label-txt">${escapeHtml(link.label || "Link")}</span></span>
          <div class="crud-controls">
            <button type="button" class="btn btn-ghost btn-sm" data-act="up">↑</button>
            <button type="button" class="btn btn-ghost btn-sm" data-act="down">↓</button>
            <button type="button" class="btn btn-danger-ghost btn-sm" data-act="del">Delete</button>
          </div>
        </div>
        <div class="field-grid-3">
          <div class="field"><label>Label</label><input type="text" data-k="label" value="${escapeHtml(link.label)}"></div>
          <div class="field"><label>URL</label><input type="url" data-k="url" value="${escapeHtml(link.url)}"></div>
          <div class="field"><label>rel attribute</label><input type="text" data-k="rel" value="${escapeHtml(link.rel || "me")}"></div>
        </div>
      `;
      card.querySelectorAll("input").forEach((inp) => {
        inp.addEventListener("input", (e) => {
          link[e.target.dataset.k] = e.target.value;
          if (e.target.dataset.k === "label") {
            card.querySelector(".item-label-txt").textContent = link.label || "Link";
          }
          onEdit();
        });
      });
      card.querySelector('[data-act="up"]').addEventListener("click", () => {
        if (moveItem(p.socialLinks, idx, -1)) { renderProfileTab(); onEdit(); }
      });
      card.querySelector('[data-act="down"]').addEventListener("click", () => {
        if (moveItem(p.socialLinks, idx, 1)) { renderProfileTab(); onEdit(); }
      });
      card.querySelector('[data-act="del"]').addEventListener("click", () => {
        confirmDelete({
          itemName: link.label || "Social Link",
          itemType: "social link",
          onConfirm: () => {
            p.socialLinks.splice(idx, 1);
            renderProfileTab();
            onEdit();
          }
        });
      });
      list.appendChild(card);
    });
  }

  function renderAboutTab() {
    $("about-heading-input").value = state.about?.heading || "";
    $("about-text-input").value = state.about?.text || "";
    $("about-preview").innerHTML = formatInlineBold(state.about?.text || "");
  }

  function renderProjectsMediaSummary() {
    const host = $("projects-media-summary");
    if (!host || !state) return;
    const chips = [];
    (state.projects || []).forEach((proj) => {
      if (proj.coverImage) {
        chips.push({
          label: `${proj.title} (Cover)`,
          src: proj.coverImage,
          altOk: Boolean(proj.coverAlt?.trim())
        });
      }
      (proj.screenshots || []).forEach((shot, i) => {
        if (shot.src) {
          chips.push({
            label: `${proj.title} (Shot #${i + 1})`,
            src: shot.src,
            altOk: Boolean(shot.alt?.trim())
          });
        }
      });
    });
    if (!chips.length) {
      host.innerHTML = '<p class="help-text" style="margin:0">No project covers or screenshots uploaded yet.</p>';
      return;
    }
    host.innerHTML = chips
      .map(
        (c) => `
          <div class="uploaded-chip">
            <img src="${escapeHtml(resolveAdminImageSrc(c.src))}" alt="${escapeHtml(c.label)}">
            <div class="uploaded-chip-meta">
              <div class="uploaded-chip-name">${escapeHtml(c.label)}</div>
              <div class="uploaded-chip-path">${escapeHtml(c.src)}</div>
            </div>
            <span class="badge ${c.altOk ? "badge-gh" : "badge-local"}">${c.altOk ? "Active" : "No Alt"}</span>
          </div>
        `
      )
      .join("");
  }

  function renderProjectsTab() {
    renderProjectsMediaSummary();
    const list = $("projects-list");
    list.innerHTML = "";
    (state.projects || []).forEach((proj, idx) => {
      proj.blogPosts = Array.isArray(proj.blogPosts) ? proj.blogPosts : [];
      proj.screenshots = Array.isArray(proj.screenshots) ? proj.screenshots : [];
      const card = document.createElement("div");
      card.className = "crud-item";
      const ytId = extractYouTubeId(proj.youtubeUrl);

      card.innerHTML = `
        <div class="crud-item-bar">
          <span class="crud-item-title">#${idx + 1} · <span class="proj-title-txt">${escapeHtml(proj.title || "Untitled Project")}</span></span>
          <div class="crud-controls">
            <button type="button" class="btn btn-ghost btn-sm" data-act="up">↑</button>
            <button type="button" class="btn btn-ghost btn-sm" data-act="down">↓</button>
            <button type="button" class="btn btn-danger-ghost btn-sm" data-act="del">Delete</button>
          </div>
        </div>
        <div class="field-grid-2">
          <div class="field"><label>Project Title</label><input type="text" data-k="title" value="${escapeHtml(proj.title)}"></div>
          <div class="field">
            <label>Status Badge</label>
            <select data-k="status">
              ${["Live", "Beta", "Open Source", "Archived"].map((st) => `<option value="${st}"${proj.status === st ? " selected" : ""}>${st}</option>`).join("")}
            </select>
          </div>
        </div>
        <div class="field"><label>Description</label><textarea rows="2" data-k="description">${escapeHtml(proj.description)}</textarea></div>
        <div class="field-grid-2">
          <div class="field"><label>Meta Description (SEO, ~150 chars)</label><input type="text" data-k="metaDescription" value="${escapeHtml(proj.metaDescription || "")}" placeholder="Optional shorter summary for meta/og/twitter description"></div>
          <div class="field"><label>Social Preview Image (og:image / twitter:image, optional PNG/JPG)</label><input type="text" data-k="ogImage" value="${escapeHtml(proj.ogImage || "")}" placeholder="projects/images/cover/example.png"></div>
        </div>
        <div class="field-grid-2">
          <div class="field"><label>Live Demo URL</label><input type="url" data-k="liveUrl" value="${escapeHtml(proj.liveUrl)}"></div>
          <div class="field"><label>GitHub Repo URL</label><input type="url" data-k="githubUrl" value="${escapeHtml(proj.githubUrl || "")}" placeholder="https://github.com/..."></div>
        </div>
        <div class="field-grid-2">
          <div class="field">
            <label>Detail Page Link <span class="char-count">${PROTECTED_CORE_DETAIL_PAGES.has((proj.detailUrl || "").trim()) ? "Core Page (Protected)" : "Auto-generated on GitHub Commit"}</span></label>
            <div class="inline-helper" style="margin-top:0">
              <input type="text" data-k="detailUrl" value="${escapeHtml(proj.detailUrl || "")}" placeholder="projects/html/${escapeHtml(slugify(proj.title, "project"))}.html">
              <button type="button" class="btn btn-secondary btn-sm" data-auto-slug title="Fill <slug>.html">Auto .html</button>
            </div>
          </div>
          <div class="field"><label>Detail Button Label</label><input type="text" data-k="detailLabel" value="${escapeHtml(proj.detailLabel || "")}" placeholder="View Details"></div>
        </div>
        <div class="btn-row" style="margin-bottom:14px">
          <button type="button" class="btn btn-secondary btn-sm" data-dl-detail>Download ${escapeHtml(resolveProjectDetailFile(proj))}</button>
          <button type="button" class="btn btn-secondary btn-sm" data-sync-detail${session?.mode === "github" ? "" : " hidden"}>Commit ${escapeHtml(resolveProjectDetailFile(proj))} to GitHub</button>
        </div>
        <div class="field-grid-2">
          <div class="field">
            <label>YouTube Video URL <span class="seo-req-tag ${ytId ? "seo-req-ok" : "seo-req-warn"}" data-yt-status>${ytId ? "Video ID: " + ytId : "Optional"}</span></label>
            <input type="url" data-k="youtubeUrl" value="${escapeHtml(proj.youtubeUrl || "")}" placeholder="https://youtube.com/watch?v=... or youtu.be/...">
          </div>
          <div class="field"><label>Tech Stack Tags (comma-separated)</label><input type="text" data-k="tags" value="${escapeHtml((proj.tags || []).join(", "))}"></div>
        </div>
        <div class="field">
          <label>Project Cover Image (auto-targets <code>projects/images/cover/</code>)</label>
          <div data-proj-cover></div>
        </div>
        <div class="sub-panel">
          <div class="card-head-row" style="margin-bottom:8px">
            <strong style="font-size:0.88rem">Currently Uploaded Screenshots (<span data-shots-count>${proj.screenshots.length}</span>)</strong>
          </div>
          <div data-shots-host></div>
          <div style="margin-top:10px">
            <button type="button" class="btn btn-secondary btn-sm" data-add-shot>+ Add / Upload New Screenshot</button>
          </div>
        </div>
        <div class="sub-panel">
          <div class="card-head-row" style="margin-bottom:8px">
            <strong style="font-size:0.88rem">Related Blog Posts (<span data-blogs-count>${proj.blogPosts.length}</span>)</strong>
            <button type="button" class="btn btn-secondary btn-sm" data-add-blog>+ Add Blog Link</button>
          </div>
          <div data-blogs-host></div>
        </div>
      `;

      const coverHost = card.querySelector("[data-proj-cover]");
      coverHost.appendChild(
        createImageUploader({
          src: proj.coverImage || "",
          alt: proj.coverAlt || "",
          title: proj.coverTitle || "",
          getContextFolder: () => "projects/images/cover",
          allowClear: true,
          onChangeSrc: (val) => { proj.coverImage = val; renderProjectsMediaSummary(); },
          onChangeAlt: (val) => { proj.coverAlt = val; renderProjectsMediaSummary(); },
          onChangeTitle: (val) => { proj.coverTitle = val; }
        })
      );

      // Screenshots Gallery CRUD
      const shotsHost = card.querySelector("[data-shots-host]");
      function renderShots() {
        card.querySelector("[data-shots-count]").textContent = proj.screenshots.length;
        shotsHost.innerHTML = "";
        proj.screenshots.forEach((shot, sIdx) => {
          const sRow = document.createElement("div");
          sRow.className = "sub-item-row";
          sRow.innerHTML = `
            <div class="crud-item-bar" style="padding-bottom:8px;margin-bottom:10px">
              <span class="crud-item-title" style="font-size:0.86rem">Screenshot #${sIdx + 1}</span>
              <div class="crud-controls">
                <button type="button" class="btn btn-ghost btn-sm" data-s-up>↑</button>
                <button type="button" class="btn btn-ghost btn-sm" data-s-down>↓</button>
                <button type="button" class="btn btn-danger-ghost btn-sm" data-s-del>Delete</button>
              </div>
            </div>
            <div data-s-uploader></div>
            <div class="field" style="margin-top:10px"><label>Screenshot Caption</label><input type="text" data-sk="caption" value="${escapeHtml(shot.caption || "")}"></div>
          `;
          sRow.querySelector("[data-s-uploader]").appendChild(
            createImageUploader({
              src: shot.src || "",
              alt: shot.alt || "",
              title: shot.title || "",
              getContextFolder: () => "projects/images/screenshots",
              allowClear: true,
              onChangeSrc: (val) => { shot.src = val; renderProjectsMediaSummary(); },
              onChangeAlt: (val) => { shot.alt = val; renderProjectsMediaSummary(); },
              onChangeTitle: (val) => { shot.title = val; }
            })
          );
          sRow.querySelector('[data-sk="caption"]').addEventListener("input", (e) => {
            shot.caption = e.target.value;
            onEdit();
          });
          sRow.querySelector("[data-s-up]").addEventListener("click", () => {
            if (moveItem(proj.screenshots, sIdx, -1)) { renderShots(); onEdit(); }
          });
          sRow.querySelector("[data-s-down]").addEventListener("click", () => {
            if (moveItem(proj.screenshots, sIdx, 1)) { renderShots(); onEdit(); }
          });
          sRow.querySelector("[data-s-del]").addEventListener("click", () => {
            confirmDelete({
              itemName: shot.caption || shot.src || `Screenshot #${sIdx + 1}`,
              itemType: "project screenshot",
              onConfirm: () => {
                proj.screenshots.splice(sIdx, 1);
                renderShots();
                onEdit();
              }
            });
          });
          shotsHost.appendChild(sRow);
        });
      }
      renderShots();

      card.querySelector("[data-add-shot]").addEventListener("click", () => {
        proj.screenshots.push({ id: "shot-" + Date.now(), src: "", alt: "", title: "", caption: "" });
        renderShots();
        onEdit();
      });

      // Related Blog Posts CRUD
      const blogsHost = card.querySelector("[data-blogs-host]");
      function renderBlogs() {
        card.querySelector("[data-blogs-count]").textContent = proj.blogPosts.length;
        blogsHost.innerHTML = "";
        proj.blogPosts.forEach((post, bIdx) => {
          const row = document.createElement("div");
          row.className = "sub-item-row";
          row.innerHTML = `
            <div class="field-grid-3" style="align-items:end">
              <div class="field"><label>Button Label / Title</label><input type="text" data-bk="title" value="${escapeHtml(post.title || "")}" placeholder="How I Built LinuxLab"></div>
              <div class="field"><label>Blog URL</label><input type="url" data-bk="url" value="${escapeHtml(post.url || "")}" placeholder="https://hashnode.dev/..."></div>
              <div class="field"><button type="button" class="btn btn-danger-ghost btn-sm" data-b-del>Remove</button></div>
            </div>
          `;
          row.querySelectorAll("input").forEach((inp) => {
            inp.addEventListener("input", (e) => {
              post[e.target.dataset.bk] = e.target.value;
              onEdit();
            });
          });
          row.querySelector("[data-b-del]").addEventListener("click", () => {
            confirmDelete({
              itemName: post.title || "Blog Link",
              itemType: "project blog link",
              onConfirm: () => {
                proj.blogPosts.splice(bIdx, 1);
                renderBlogs();
                onEdit();
              }
            });
          });
          blogsHost.appendChild(row);
        });
      }
      renderBlogs();

      card.querySelector("[data-add-blog]").addEventListener("click", () => {
        proj.blogPosts.push({ title: "Read Blog Post", url: "https://" });
        renderBlogs();
        onEdit();
      });

      card.querySelector("[data-auto-slug]")?.addEventListener("click", () => {
        const autoFile = `projects/html/${slugify(proj.title, proj.id || "project")}.html`;
        proj.detailUrl = autoFile;
        card.querySelector('input[data-k="detailUrl"]').value = autoFile;
        if (!proj.detailLabel) {
          proj.detailLabel = `${proj.title || "Project"} details`;
          card.querySelector('input[data-k="detailLabel"]').value = proj.detailLabel;
        }
        onEdit();
        showToast(`Set detailUrl to ${autoFile}`);
      });

      card.querySelector("[data-dl-detail]")?.addEventListener("click", () => {
        const file = resolveProjectDetailFile(proj);
        downloadFile(file, buildProjectDetailHtml(proj, state), "text/html");
        showToast(`Downloaded ${file}`);
      });

      card.querySelector("[data-sync-detail]")?.addEventListener("click", () => {
        const file = resolveProjectDetailFile(proj);
        publishTextFile(file, buildProjectDetailHtml(proj, state));
      });

      card.querySelectorAll("input[data-k], textarea[data-k], select[data-k]").forEach((inp) => {
        const evt = inp.tagName === "SELECT" ? "change" : "input";
        inp.addEventListener(evt, (e) => {
          const k = e.target.dataset.k;
          if (k === "tags") {
            proj.tags = e.target.value.split(",").map((s) => s.trim()).filter(Boolean);
          } else {
            proj[k] = e.target.value;
          }
          if (k === "title") {
            card.querySelector(".proj-title-txt").textContent = proj.title || "Untitled Project";
          }
          if (k === "youtubeUrl") {
            const id = extractYouTubeId(proj.youtubeUrl);
            const badge = card.querySelector("[data-yt-status]");
            badge.className = `seo-req-tag ${id ? "seo-req-ok" : "seo-req-warn"}`;
            badge.textContent = id ? `Video ID: ${id}` : (proj.youtubeUrl ? "Invalid YT URL" : "Optional");
          }
          onEdit();
        });
      });

      card.querySelector('[data-act="up"]').addEventListener("click", () => {
        if (moveItem(state.projects, idx, -1)) { renderProjectsTab(); renderOverview(); onEdit(); }
      });
      card.querySelector('[data-act="down"]').addEventListener("click", () => {
        if (moveItem(state.projects, idx, 1)) { renderProjectsTab(); renderOverview(); onEdit(); }
      });
      card.querySelector('[data-act="del"]').addEventListener("click", () => {
        confirmDelete({
          itemName: proj.title || "Live Project",
          itemType: "live project",
          requireTypeDelete: true,
          onConfirm: () => {
            state.projects.splice(idx, 1);
            renderProjectsTab();
            renderOverview();
            onEdit();
          }
        });
      });
      list.appendChild(card);
    });
  }

  function renderToolsTab() {
    const list = $("tools-list");
    list.innerHTML = "";
    (state.openSourceTools || []).forEach((tool, idx) => {
      const card = document.createElement("div");
      card.className = "crud-item";
      card.innerHTML = `
        <div class="crud-item-bar">
          <span class="crud-item-title">#${idx + 1} · <span class="tool-title-txt">${escapeHtml(tool.title || "Untitled Tool")}</span></span>
          <div class="crud-controls">
            <button type="button" class="btn btn-ghost btn-sm" data-act="up">↑</button>
            <button type="button" class="btn btn-ghost btn-sm" data-act="down">↓</button>
            <button type="button" class="btn btn-danger-ghost btn-sm" data-act="del">Delete</button>
          </div>
        </div>
        <div class="field-grid-2">
          <div class="field"><label>Tool Title</label><input type="text" data-k="title" value="${escapeHtml(tool.title)}"></div>
          <div class="field"><label>Badge / Stack Tag</label><input type="text" data-k="tag" value="${escapeHtml(tool.tag || "")}"></div>
        </div>
        <div class="field"><label>Description</label><textarea rows="2" data-k="description">${escapeHtml(tool.description)}</textarea></div>
        <div class="field"><label>GitHub URL</label><input type="url" data-k="url" value="${escapeHtml(tool.url)}"></div>
      `;
      card.querySelectorAll("input, textarea").forEach((inp) => {
        inp.addEventListener("input", (e) => {
          tool[e.target.dataset.k] = e.target.value;
          if (e.target.dataset.k === "title") {
            card.querySelector(".tool-title-txt").textContent = tool.title || "Untitled Tool";
          }
          onEdit();
        });
      });
      card.querySelector('[data-act="up"]').addEventListener("click", () => {
        if (moveItem(state.openSourceTools, idx, -1)) { renderToolsTab(); onEdit(); }
      });
      card.querySelector('[data-act="down"]').addEventListener("click", () => {
        if (moveItem(state.openSourceTools, idx, 1)) { renderToolsTab(); onEdit(); }
      });
      card.querySelector('[data-act="del"]').addEventListener("click", () => {
        confirmDelete({
          itemName: tool.title || "Open Source Tool",
          itemType: "open source tool",
          onConfirm: () => {
            state.openSourceTools.splice(idx, 1);
            renderToolsTab();
            renderOverview();
            onEdit();
          }
        });
      });
      list.appendChild(card);
    });
  }

  function renderBlogTab() {
    const b = state.blog || (state.blog = { heading: "Blog & Articles", intro: "", showWhenEmpty: false, articles: [] });
    $("blog-heading-input").value = b.heading || "";
    $("blog-intro-input").value = b.intro || "";
    $("blog-show-empty").checked = Boolean(b.showWhenEmpty);

    const list = $("blog-articles-list");
    list.innerHTML = "";
    if (!b.articles.length) {
      list.innerHTML = '<div class="panel-card"><p class="help-text" style="margin:0">No blog articles added yet. Click <strong>+ Add Article</strong> above to publish an article card.</p></div>';
      return;
    }

    b.articles.forEach((art, idx) => {
      const card = document.createElement("div");
      card.className = "crud-item";
      card.innerHTML = `
        <div class="crud-item-bar">
          <span class="crud-item-title">#${idx + 1} · <span class="art-title-txt">${escapeHtml(art.title || "Untitled Article")}</span></span>
          <div class="crud-controls">
            <button type="button" class="btn btn-ghost btn-sm" data-act="up">↑</button>
            <button type="button" class="btn btn-ghost btn-sm" data-act="down">↓</button>
            <button type="button" class="btn btn-danger-ghost btn-sm" data-act="del">Delete</button>
          </div>
        </div>
        <div class="field-grid-2">
          <div class="field"><label>Article Title</label><input type="text" data-k="title" value="${escapeHtml(art.title || "")}"></div>
          <div class="field">
            <label>Platform</label>
            <select data-k="platform">
              ${["Hashnode", "Dev.to", "Medium", "Own Site"].map((pl) => `<option value="${pl}"${art.platform === pl ? " selected" : ""}>${pl}</option>`).join("")}
            </select>
          </div>
        </div>
        <div class="field"><label>Short Summary</label><textarea rows="2" data-k="summary">${escapeHtml(art.summary || "")}</textarea></div>
        <div class="field-grid-3">
          <div class="field"><label>Article URL</label><input type="url" data-k="url" value="${escapeHtml(art.url || "")}" placeholder="https://pratikmule.hashnode.dev/..."></div>
          <div class="field"><label>Publish Date</label><input type="text" data-k="publishedDate" value="${escapeHtml(art.publishedDate || "")}" placeholder="2026-12-15"></div>
          <div class="field"><label>Related Project Tag</label><input type="text" data-k="projectTag" value="${escapeHtml(art.projectTag || "")}" placeholder="LinuxLab"></div>
        </div>
        <div class="field">
          <label>Optional Cover Image (auto-targets <code>images/blog/&lt;slug&gt;/</code>)</label>
          <div data-art-cover></div>
        </div>
      `;

      card.querySelector("[data-art-cover]").appendChild(
        createImageUploader({
          src: art.coverImage || "",
          alt: art.coverAlt || "",
          title: art.coverTitle || "",
          getContextFolder: () => `images/blog/${slugify(art.title, art.id || "article")}`,
          allowClear: true,
          onChangeSrc: (val) => { art.coverImage = val; },
          onChangeAlt: (val) => { art.coverAlt = val; },
          onChangeTitle: (val) => { art.coverTitle = val; }
        })
      );

      card.querySelectorAll("[data-k]").forEach((inp) => {
        const evt = inp.tagName === "SELECT" ? "change" : "input";
        inp.addEventListener(evt, (e) => {
          const k = e.target.dataset.k;
          art[k] = e.target.value;
          if (k === "title") card.querySelector(".art-title-txt").textContent = art.title || "Untitled Article";
          onEdit();
        });
      });

      card.querySelector('[data-act="up"]').addEventListener("click", () => {
        if (moveItem(b.articles, idx, -1)) { renderBlogTab(); onEdit(); }
      });
      card.querySelector('[data-act="down"]').addEventListener("click", () => {
        if (moveItem(b.articles, idx, 1)) { renderBlogTab(); onEdit(); }
      });
      card.querySelector('[data-act="del"]').addEventListener("click", () => {
        confirmDelete({
          itemName: art.title || "Blog Article",
          itemType: "blog article",
          requireTypeDelete: true,
          onConfirm: () => {
            b.articles.splice(idx, 1);
            renderBlogTab();
            renderOverview();
            onEdit();
          }
        });
      });

      list.appendChild(card);
    });
  }

  /**
   * Unified Manage Sections: shows ALL Core Sections + Custom Sections in display order.
   * Zero DOM re-render on text input so cursor never jumps or loses focus.
   */
  function renderSectionsManager() {
    const list = $("sections-manager-list");
    list.innerHTML = "";
    const order = state.sectionOrder || [];
    const customMap = new Map((state.customSections || []).map((s) => [s.id, s]));

    order.forEach((entry, idx) => {
      const card = document.createElement("div");
      card.className = "crud-item";

      if (entry.kind === "core") {
        card.innerHTML = `
          <div class="crud-item-bar" style="border-bottom:0;margin-bottom:0;padding-bottom:0">
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
              <span class="crud-item-title">#${idx + 1} · ${escapeHtml(entry.label)}</span>
              <span class="badge badge-local">Core Section</span>
              <span class="badge ${entry.visible !== false ? "badge-gh" : "badge-danger"}" data-vis-badge>${entry.visible !== false ? "Visible" : "Hidden"}</span>
            </div>
            <div class="crud-controls" style="align-items:center">
              <label class="checkbox-row" style="margin-right:6px"><input type="checkbox" data-vis-toggle${entry.visible !== false ? " checked" : ""}><span>Show</span></label>
              <button type="button" class="btn btn-secondary btn-sm" data-edit-tab>Edit Content →</button>
              <button type="button" class="btn btn-ghost btn-sm" data-act="up">↑</button>
              <button type="button" class="btn btn-ghost btn-sm" data-act="down">↓</button>
            </div>
          </div>
        `;
        const visBadge = card.querySelector("[data-vis-badge]");
        card.querySelector("[data-vis-toggle]").addEventListener("change", (e) => {
          entry.visible = e.target.checked;
          visBadge.textContent = entry.visible ? "Visible" : "Hidden";
          visBadge.className = `badge ${entry.visible ? "badge-gh" : "badge-danger"}`;
          onEdit();
        });
        card.querySelector("[data-edit-tab]").addEventListener("click", () => {
          if (entry.tab) switchTab(entry.tab);
        });
        card.querySelector('[data-act="up"]').addEventListener("click", () => {
          if (moveItem(state.sectionOrder, idx, -1)) { renderSectionsManager(); onEdit(); }
        });
        card.querySelector('[data-act="down"]').addEventListener("click", () => {
          if (moveItem(state.sectionOrder, idx, 1)) { renderSectionsManager(); onEdit(); }
        });
        list.appendChild(card);
        return;
      }

      // Custom Section
      const sec = customMap.get(entry.key);
      if (!sec) return;
      sec.items = Array.isArray(sec.items) ? sec.items : [];
      card.innerHTML = `
        <div class="crud-item-bar">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
            <span class="crud-item-title">#${idx + 1} · <span class="sec-title-label">${escapeHtml(sec.title || "Untitled Section")}</span></span>
            <span class="badge badge-local">Custom Section</span>
            <span class="badge ${entry.visible !== false ? "badge-gh" : "badge-danger"}" data-vis-badge>${entry.visible !== false ? "Visible" : "Hidden"}</span>
          </div>
          <div class="crud-controls">
            <button type="button" class="btn btn-ghost btn-sm" data-act="up">↑</button>
            <button type="button" class="btn btn-ghost btn-sm" data-act="down">↓</button>
            <button type="button" class="btn btn-danger-ghost btn-sm" data-act="del">Delete Section</button>
          </div>
        </div>
        <div class="field-grid-3">
          <div class="field"><label>Section Title</label><input type="text" data-sk="title" value="${escapeHtml(sec.title || "")}"></div>
          <div class="field"><label>Kicker Label</label><input type="text" data-sk="kicker" value="${escapeHtml(sec.kicker || "Featured")}"></div>
          <div class="field">
            <label>Layout Type</label>
            <select data-sk="layout">
              ${[
                ["cards", "Card Grid"],
                ["list", "List"],
                ["text", "Text Block"],
                ["gallery", "Gallery"],
                ["mixed", "Mixed Media"]
              ].map(([val, lbl]) => `<option value="${val}"${sec.layout === val ? " selected" : ""}>${lbl}</option>`).join("")}
            </select>
          </div>
        </div>
        <div class="field"><label>Subtitle / Description</label><input type="text" data-sk="subtitle" value="${escapeHtml(sec.subtitle || "")}"></div>
        <div class="field"><label>Optional Intro Body Text (**bold** supported)</label><textarea rows="2" data-sk="body">${escapeHtml(sec.body || "")}</textarea></div>
        <label class="checkbox-row" style="margin-bottom:12px">
          <input type="checkbox" data-sk="visible"${entry.visible !== false ? " checked" : ""}>
          <span>Visible on live portfolio</span>
        </label>
        <div class="sub-panel">
          <div class="card-head-row" style="margin-bottom:8px">
            <strong style="font-size:0.9rem">Section Items (<span data-sec-items-count>${sec.items.length}</span>)</strong>
            <button type="button" class="btn btn-primary btn-sm" data-add-sec-item>+ Add Item</button>
          </div>
          <div data-sec-items></div>
        </div>
      `;

      const itemsHost = card.querySelector("[data-sec-items]");
      function renderSecItems() {
        card.querySelector("[data-sec-items-count]").textContent = sec.items.length;
        itemsHost.innerHTML = "";
        sec.items.forEach((item, iIdx) => {
          const row = document.createElement("div");
          row.className = "sub-item-row";
          row.innerHTML = `
            <div class="crud-item-bar" style="padding-bottom:8px;margin-bottom:10px">
              <span class="crud-item-title" style="font-size:0.88rem">Item #${iIdx + 1} · <span class="sec-item-title-txt">${escapeHtml(item.title || "Untitled")}</span></span>
              <div class="crud-controls">
                <button type="button" class="btn btn-ghost btn-sm" data-i-up>↑</button>
                <button type="button" class="btn btn-ghost btn-sm" data-i-down>↓</button>
                <button type="button" class="btn btn-danger-ghost btn-sm" data-i-del>Remove</button>
              </div>
            </div>
            <div class="field-grid-2">
              <div class="field"><label>Title</label><input type="text" data-ik="title" value="${escapeHtml(item.title || "")}"></div>
              <div class="field"><label>Tags (comma-separated)</label><input type="text" data-ik="tags" value="${escapeHtml((item.tags || []).join(", "))}"></div>
            </div>
            <div class="field"><label>Text / Description</label><textarea rows="2" data-ik="text">${escapeHtml(item.text || "")}</textarea></div>
            <div class="field-grid-2">
              <div class="field"><label>External Link URL</label><input type="url" data-ik="externalUrl" value="${escapeHtml(item.externalUrl || "")}"></div>
              <div class="field"><label>External Link Label</label><input type="text" data-ik="externalLabel" value="${escapeHtml(item.externalLabel || "Open Link")}"></div>
            </div>
            <div class="field-grid-3">
              <div class="field"><label>Blog Post URL</label><input type="url" data-ik="blogUrl" value="${escapeHtml(item.blogUrl || "")}"></div>
              <div class="field"><label>Blog Button Label</label><input type="text" data-ik="blogLabel" value="${escapeHtml(item.blogLabel || "Read Article")}"></div>
              <div class="field"><label>YouTube Video URL</label><input type="url" data-ik="youtubeUrl" value="${escapeHtml(item.youtubeUrl || "")}"></div>
            </div>
            <div class="field"><label>Item Image (Optional)</label><div data-item-uploader></div></div>
          `;
          row.querySelector("[data-item-uploader]").appendChild(
            createImageUploader({
              src: item.image || "",
              alt: item.imageAlt || "",
              title: item.imageTitle || "",
              getContextFolder: () => `images/${sec.layout === "gallery" ? "photography" : "projects/" + slugify(sec.title, "custom")}`,
              allowClear: true,
              onChangeSrc: (val) => { item.image = val; },
              onChangeAlt: (val) => { item.imageAlt = val; },
              onChangeTitle: (val) => { item.imageTitle = val; }
            })
          );
          row.querySelectorAll("input[data-ik], textarea[data-ik]").forEach((inp) => {
            inp.addEventListener("input", (e) => {
              const k = e.target.dataset.ik;
              if (k === "tags") {
                item.tags = e.target.value.split(",").map((s) => s.trim()).filter(Boolean);
              } else {
                item[k] = e.target.value;
              }
              if (k === "title") {
                row.querySelector(".sec-item-title-txt").textContent = item.title || "Untitled";
              }
              onEdit();
            });
          });
          row.querySelector("[data-i-up]").addEventListener("click", () => {
            if (moveItem(sec.items, iIdx, -1)) { renderSecItems(); onEdit(); }
          });
          row.querySelector("[data-i-down]").addEventListener("click", () => {
            if (moveItem(sec.items, iIdx, 1)) { renderSecItems(); onEdit(); }
          });
          row.querySelector("[data-i-del]").addEventListener("click", () => {
            confirmDelete({
              itemName: item.title || `Item #${iIdx + 1}`,
              itemType: "section item",
              onConfirm: () => {
                sec.items.splice(iIdx, 1);
                renderSecItems();
                onEdit();
              }
            });
          });
          itemsHost.appendChild(row);
        });
      }
      renderSecItems();

      card.querySelector("[data-add-sec-item]").addEventListener("click", () => {
        sec.items.push({
          id: "item-" + Date.now(),
          title: "New Item",
          text: "",
          image: "",
          imageAlt: "",
          imageTitle: "",
          externalUrl: "",
          externalLabel: "Open Link",
          blogUrl: "",
          blogLabel: "Read Article",
          youtubeUrl: "",
          tags: []
        });
        renderSecItems();
        onEdit();
      });

      const titleLabelEl = card.querySelector(".sec-title-label");
      const visBadgeEl = card.querySelector("[data-vis-badge]");

      card.querySelectorAll("[data-sk]").forEach((inp) => {
        const evt = inp.type === "checkbox" || inp.tagName === "SELECT" ? "change" : "input";
        inp.addEventListener(evt, (e) => {
          const k = e.target.dataset.sk;
          if (k === "visible") {
            sec.visible = e.target.checked;
            entry.visible = e.target.checked;
            visBadgeEl.textContent = sec.visible ? "Visible" : "Hidden";
            visBadgeEl.className = `badge ${sec.visible ? "badge-gh" : "badge-danger"}`;
          } else {
            sec[k] = e.target.value;
            if (k === "title") {
              entry.label = sec.title || "Custom Section";
              titleLabelEl.textContent = sec.title || "Untitled Section";
            }
          }
          onEdit();
        });
      });

      card.querySelector('[data-act="up"]').addEventListener("click", () => {
        if (moveItem(state.sectionOrder, idx, -1)) { renderSectionsManager(); onEdit(); }
      });
      card.querySelector('[data-act="down"]').addEventListener("click", () => {
        if (moveItem(state.sectionOrder, idx, 1)) { renderSectionsManager(); onEdit(); }
      });
      card.querySelector('[data-act="del"]').addEventListener("click", () => {
        confirmDelete({
          itemName: sec.title || "Custom Section",
          itemType: "custom section",
          requireTypeDelete: true,
          onConfirm: () => {
            state.sectionOrder.splice(idx, 1);
            state.customSections = state.customSections.filter((s) => s.id !== sec.id);
            renderSectionsManager();
            renderOverview();
            onEdit();
          }
        });
      });

      list.appendChild(card);
    });
  }

  function renderResumeTab() {
    const r = state.resume || (state.resume = { visible: true, buttonLabel: "Download Resume", activeId: "", files: [] });
    $("resume-btn-label").value = r.buttonLabel || "Download Resume";
    $("resume-visible-toggle").checked = r.visible !== false;

    const list = $("resumes-list");
    list.innerHTML = "";
    if (!r.files.length) {
      list.innerHTML = '<p class="help-text" style="margin:0">No resumes uploaded yet. Choose a PDF file above and click <strong>Upload &amp; Save Resume</strong>.</p>';
      return;
    }

    r.files.forEach((fileObj, idx) => {
      const isActive = r.activeId === fileObj.id || (!r.activeId && idx === 0);
      if (isActive && !r.activeId) r.activeId = fileObj.id;
      const href = resolveAdminFileSrc(fileObj.path);
      const previewAttrs = href.startsWith("data:")
        ? `download="${escapeHtml(fileObj.filename || "resume.pdf")}"`
        : 'target="_blank" rel="noopener noreferrer"';
      const card = document.createElement("div");
      card.className = "crud-item";
      card.innerHTML = `
        <div class="crud-item-bar">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
            <span class="crud-item-title">${escapeHtml(fileObj.title || fileObj.filename)}</span>
            ${isActive ? '<span class="badge badge-gh">Active</span>' : '<span class="badge badge-local">Inactive</span>'}
          </div>
          <div class="crud-controls">
            ${!isActive ? `<button type="button" class="btn btn-primary btn-sm" data-r-active>Set Active</button>` : ""}
            <a class="btn btn-secondary btn-sm" href="${escapeHtml(href)}" ${previewAttrs}>${href.startsWith("data:") ? "Download PDF ↓" : "Preview / Download ↗"}</a>
            <label class="btn btn-secondary btn-sm">Replace PDF<input type="file" accept="application/pdf,.pdf" data-r-replace hidden></label>
            <button type="button" class="btn btn-danger-ghost btn-sm" data-r-del>Delete</button>
          </div>
        </div>
        <p class="help-text" style="margin:0">Path: <code>${escapeHtml(fileObj.path)}</code> · Size: ${fileObj.sizeKb || "?"} KB · Uploaded: ${escapeHtml(fileObj.uploadedAt || "")}</p>
        <div class="staged-banner" data-r-replace-banner hidden style="margin-top:10px">
          <span data-r-replace-info></span>
          <div class="btn-row">
            <button type="button" class="btn btn-primary btn-sm" data-r-replace-commit>Confirm Replace PDF</button>
            <button type="button" class="btn btn-ghost btn-sm" data-r-replace-cancel>Cancel</button>
          </div>
        </div>
      `;

      let stagedReplace = null;
      const banner = card.querySelector("[data-r-replace-banner]");
      const info = card.querySelector("[data-r-replace-info]");

      card.querySelector("[data-r-active]")?.addEventListener("click", () => {
        r.activeId = fileObj.id;
        renderResumeTab();
        onEdit();
        showToast(`Active resume set to ${fileObj.title || fileObj.filename}`);
      });

      card.querySelector("[data-r-replace]").addEventListener("change", (e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = String(reader.result || "");
          const base64 = dataUrl.includes(",") ? dataUrl.split(",")[1] : "";
          stagedReplace = { dataUrl, base64, sizeKb: Math.max(1, Math.round(f.size / 1024)), filename: f.name };
          info.textContent = `Ready to replace ${fileObj.path} with ${f.name} (${stagedReplace.sizeKb} KB)`;
          banner.hidden = false;
        };
        reader.readAsDataURL(f);
      });

      card.querySelector("[data-r-replace-cancel]").addEventListener("click", () => {
        stagedReplace = null;
        banner.hidden = true;
      });

      card.querySelector("[data-r-replace-commit]").addEventListener("click", async (e) => {
        if (!stagedReplace) return;
        const btn = e.currentTarget;
        btn.disabled = true;
        btn.textContent = "Replacing…";
        try {
          if (session?.mode === "github") {
            await commitToGitHubRaw(fileObj.path, stagedReplace.base64, `chore: replace resume ${fileObj.path} via admin CMS`);
            removeStoreItem(LOCAL_FILES_KEY, fileObj.path);
            showToast(`Replaced ${fileObj.path} on GitHub!`);
          } else {
            saveStoreItem(LOCAL_FILES_KEY, fileObj.path, stagedReplace.dataUrl);
            showToast(`Replaced local preview for ${fileObj.path}`);
          }
          fileObj.sizeKb = stagedReplace.sizeKb;
          fileObj.uploadedAt = new Date().toISOString().slice(0, 10);
          renderResumeTab();
          onEdit();
        } catch (err) {
          showToast("Replace failed: " + err.message);
          btn.disabled = false;
          btn.textContent = "Confirm Replace PDF";
        }
      });

      card.querySelector("[data-r-del]").addEventListener("click", () => {
        confirmDelete({
          itemName: fileObj.title || fileObj.path,
          itemType: "PDF resume",
          requireTypeDelete: true,
          onConfirm: async () => {
            if (session?.mode === "github") {
              try {
                await deleteFromGitHubRaw(fileObj.path, `chore: delete resume ${fileObj.path} via admin CMS`);
              } catch (err) {
                showToast("Warning deleting file on GitHub: " + err.message);
              }
            }
            removeStoreItem(LOCAL_FILES_KEY, fileObj.path);
            r.files.splice(idx, 1);
            if (r.activeId === fileObj.id) r.activeId = r.files[0]?.id || "";
            renderResumeTab();
            renderOverview();
            onEdit();
          }
        });
      });

      list.appendChild(card);
    });
  }

  function renderPhotosUploadedSummary() {
    const host = $("photos-uploaded-summary");
    if (!host) return;
    const saved = (state.photography?.photos || []).filter((p) => p.src);
    if (!saved.length) {
      host.innerHTML = '<p class="help-text" style="margin:0">No uploaded photos yet.</p>';
      return;
    }
    host.innerHTML = saved
      .map(
        (p, i) => `
          <div class="uploaded-chip">
            <img src="${escapeHtml(resolveAdminImageSrc(p.src))}" alt="${escapeHtml(p.alt || "Photo")}">
            <div class="uploaded-chip-meta">
              <div class="uploaded-chip-name">${escapeHtml(p.caption || p.title || `Photo #${i + 1}`)}</div>
              <div class="uploaded-chip-path">${escapeHtml(p.src)}</div>
            </div>
            <span class="badge ${p.alt?.trim() ? "badge-gh" : "badge-local"}">${p.alt?.trim() ? "Active" : "No Alt"}</span>
          </div>
        `
      )
      .join("");
  }

  function renderPhotographyTab() {
    const ph = state.photography || (state.photography = { heading: "Photography by Pratik Mule", intro: "", showWhenEmpty: true, photos: [] });
    $("photo-heading-input").value = ph.heading || "";
    $("photo-intro-input").value = ph.intro || "";
    $("photo-show-empty").checked = ph.showWhenEmpty !== false;
    renderPhotosUploadedSummary();

    const list = $("photos-list");
    list.innerHTML = "";
    if (!ph.photos.length) {
      list.innerHTML = '<p class="help-text" style="margin:0">No gallery photos added yet. Click <strong>+ Add / Upload New Photo</strong> below to upload a photo.</p>';
      return;
    }

    ph.photos.forEach((item, idx) => {
      const card = document.createElement("div");
      card.className = "crud-item";
      card.innerHTML = `
        <div class="crud-item-bar">
          <span class="crud-item-title">Photo #${idx + 1}</span>
          <div class="crud-controls">
            <button type="button" class="btn btn-ghost btn-sm" data-act="up">↑</button>
            <button type="button" class="btn btn-ghost btn-sm" data-act="down">↓</button>
            <button type="button" class="btn btn-danger-ghost btn-sm" data-act="del">Delete</button>
          </div>
        </div>
        <div data-photo-uploader></div>
        <div class="field" style="margin-top:12px"><label>Caption</label><input type="text" data-k="caption" value="${escapeHtml(item.caption || "")}"></div>
      `;
      card.querySelector("[data-photo-uploader]").appendChild(
        createImageUploader({
          src: item.src || "",
          alt: item.alt || "",
          title: item.title || "",
          defaultFolder: "images/photography",
          allowClear: true,
          onChangeSrc: (val) => { item.src = val; renderPhotosUploadedSummary(); },
          onChangeAlt: (val) => { item.alt = val; renderPhotosUploadedSummary(); },
          onChangeTitle: (val) => { item.title = val; renderPhotosUploadedSummary(); }
        })
      );
      card.querySelector('[data-k="caption"]').addEventListener("input", (e) => {
        item.caption = e.target.value;
        onEdit();
      });
      card.querySelector('[data-act="up"]').addEventListener("click", () => {
        if (moveItem(ph.photos, idx, -1)) { renderPhotographyTab(); onEdit(); }
      });
      card.querySelector('[data-act="down"]').addEventListener("click", () => {
        if (moveItem(ph.photos, idx, 1)) { renderPhotographyTab(); onEdit(); }
      });
      card.querySelector('[data-act="del"]').addEventListener("click", () => {
        confirmDelete({
          itemName: item.caption || item.src || `Photo #${idx + 1}`,
          itemType: "gallery photo",
          onConfirm: () => {
            ph.photos.splice(idx, 1);
            renderPhotographyTab();
            renderOverview();
            onEdit();
          }
        });
      });
      list.appendChild(card);
    });
  }

  function renderSkillsTab() {
    const list = $("skills-crud-list");
    list.innerHTML = "";
    (state.skills || []).forEach((skill, idx) => {
      const row = document.createElement("div");
      row.className = "skill-chip-row";
      row.innerHTML = `
        <input type="text" value="${escapeHtml(skill)}" aria-label="Skill ${idx + 1}">
        <button type="button" class="btn btn-ghost btn-sm" data-act="up" title="Move up">↑</button>
        <button type="button" class="btn btn-ghost btn-sm" data-act="down" title="Move down">↓</button>
        <button type="button" class="btn btn-danger-ghost btn-sm" data-act="del" title="Remove">✕</button>
      `;
      row.querySelector("input").addEventListener("input", (e) => {
        state.skills[idx] = e.target.value;
        onEdit();
      });
      row.querySelector('[data-act="up"]').addEventListener("click", () => {
        if (moveItem(state.skills, idx, -1)) { renderSkillsTab(); onEdit(); }
      });
      row.querySelector('[data-act="down"]').addEventListener("click", () => {
        if (moveItem(state.skills, idx, 1)) { renderSkillsTab(); onEdit(); }
      });
      row.querySelector('[data-act="del"]').addEventListener("click", () => {
        state.skills.splice(idx, 1); renderSkillsTab(); renderOverview(); onEdit();
      });
      list.appendChild(row);
    });
  }

  function renderCredentialsTab() {
    const list = $("credentials-crud-list");
    list.innerHTML = "";
    (state.credentials || []).forEach((cred, idx) => {
      const card = document.createElement("div");
      card.className = "crud-item";
      card.innerHTML = `
        <div class="crud-item-bar">
          <span class="crud-item-title">#${idx + 1} · <span class="cred-title-txt">${escapeHtml(cred.title || "Credential")}</span></span>
          <div class="crud-controls">
            <button type="button" class="btn btn-ghost btn-sm" data-act="up">↑</button>
            <button type="button" class="btn btn-ghost btn-sm" data-act="down">↓</button>
            <button type="button" class="btn btn-danger-ghost btn-sm" data-act="del">Delete</button>
          </div>
        </div>
        <div class="field-grid-2">
          <div class="field"><label>Title</label><input type="text" data-k="title" value="${escapeHtml(cred.title)}"></div>
          <div class="field"><label>Badge</label><input type="text" data-k="badge" value="${escapeHtml(cred.badge || "")}" placeholder="Certification"></div>
        </div>
        <div class="field"><label>Description</label><input type="text" data-k="description" value="${escapeHtml(cred.description)}"></div>
      `;
      card.querySelectorAll("input").forEach((inp) => {
        inp.addEventListener("input", (e) => {
          cred[e.target.dataset.k] = e.target.value;
          if (e.target.dataset.k === "title") {
            card.querySelector(".cred-title-txt").textContent = cred.title || "Credential";
          }
          onEdit();
        });
      });
      card.querySelector('[data-act="up"]').addEventListener("click", () => {
        if (moveItem(state.credentials, idx, -1)) { renderCredentialsTab(); onEdit(); }
      });
      card.querySelector('[data-act="down"]').addEventListener("click", () => {
        if (moveItem(state.credentials, idx, 1)) { renderCredentialsTab(); onEdit(); }
      });
      card.querySelector('[data-act="del"]').addEventListener("click", () => {
        confirmDelete({
          itemName: cred.title || "Credential",
          itemType: "credential",
          onConfirm: () => {
            state.credentials.splice(idx, 1);
            renderCredentialsTab();
            renderOverview();
            onEdit();
          }
        });
      });
      list.appendChild(card);
    });
  }

  function renderTalksUploadedSummary() {
    const host = $("talks-uploaded-summary");
    if (!host) return;
    const saved = (state.talks || []).filter((t) => t.image);
    if (!saved.length) {
      host.innerHTML = '<p class="help-text" style="margin:0">No event photos uploaded yet.</p>';
      return;
    }
    host.innerHTML = saved
      .map(
        (t, i) => `
          <div class="uploaded-chip">
            <img src="${escapeHtml(resolveAdminImageSrc(t.image))}" alt="${escapeHtml(t.alt || "Event")}">
            <div class="uploaded-chip-meta">
              <div class="uploaded-chip-name">${escapeHtml(t.title || `Talk #${i + 1}`)}</div>
              <div class="uploaded-chip-path">${escapeHtml(t.image)}</div>
            </div>
            <span class="badge ${t.alt?.trim() ? "badge-gh" : "badge-local"}">${t.alt?.trim() ? "Active" : "No Alt"}</span>
          </div>
        `
      )
      .join("");
  }

  function renderTalksTab() {
    renderTalksUploadedSummary();
    const list = $("talks-crud-list");
    list.innerHTML = "";
    (state.talks || []).forEach((talk, idx) => {
      const card = document.createElement("div");
      card.className = "crud-item";
      card.innerHTML = `
        <div class="crud-item-bar">
          <span class="crud-item-title">Talk #${idx + 1} · <span class="talk-title-txt">${escapeHtml(talk.title || "Event")}</span></span>
          <div class="crud-controls">
            <button type="button" class="btn btn-ghost btn-sm" data-act="up">↑</button>
            <button type="button" class="btn btn-ghost btn-sm" data-act="down">↓</button>
            <button type="button" class="btn btn-danger-ghost btn-sm" data-act="del">Delete</button>
          </div>
        </div>
        <div data-talk-uploader></div>
        <div class="field" style="margin-top:12px"><label>Caption</label><textarea rows="2" data-k="caption">${escapeHtml(talk.caption)}</textarea></div>
      `;
      card.querySelector("[data-talk-uploader]").appendChild(
        createImageUploader({
          src: talk.image || "",
          alt: talk.alt || "",
          title: talk.title || "",
          getContextFolder: () => `images/events/${slugify(talk.title || talk.caption, talk.id || "event")}`,
          allowClear: true,
          onChangeSrc: (val) => { talk.image = val; renderTalksUploadedSummary(); },
          onChangeAlt: (val) => { talk.alt = val; renderTalksUploadedSummary(); },
          onChangeTitle: (val) => {
            talk.title = val;
            card.querySelector(".talk-title-txt").textContent = val || "Event";
            renderTalksUploadedSummary();
          }
        })
      );
      card.querySelector('[data-k="caption"]').addEventListener("input", (e) => {
        talk.caption = e.target.value;
        onEdit();
      });
      card.querySelector('[data-act="up"]').addEventListener("click", () => {
        if (moveItem(state.talks, idx, -1)) { renderTalksTab(); onEdit(); }
      });
      card.querySelector('[data-act="down"]').addEventListener("click", () => {
        if (moveItem(state.talks, idx, 1)) { renderTalksTab(); onEdit(); }
      });
      card.querySelector('[data-act="del"]').addEventListener("click", () => {
        confirmDelete({
          itemName: talk.title || talk.caption || `Talk #${idx + 1}`,
          itemType: "community talk / event",
          onConfirm: () => {
            state.talks.splice(idx, 1);
            renderTalksTab();
            renderOverview();
            onEdit();
          }
        });
      });
      list.appendChild(card);
    });
  }

  function renderSeoAudit() {
    const host = $("seo-audit-list");
    if (!host || !state) return;
    const seo = state.seo || {};
    const checks = [];

    const tLen = (seo.title || "").trim().length;
    checks.push({
      level: tLen >= 30 && tLen <= 65 ? "pass" : "warn",
      label: `Page <title> length (${tLen} chars, ideal 30–65)`
    });

    const dLen = (seo.description || "").trim().length;
    checks.push({
      level: dLen >= 110 && dLen <= 165 ? "pass" : "warn",
      label: `Meta description length (${dLen} chars, ideal 110–165)`
    });

    checks.push({
      level: /^https:\/\//i.test(seo.canonical || "") ? "pass" : "fail",
      label: seo.canonical ? `Canonical URL set: ${seo.canonical}` : "Missing canonical URL"
    });

    const missingAlt = [];
    if (state.profile?.photo && !state.profile?.photoAlt?.trim()) missingAlt.push("Profile Photo");
    (state.projects || []).forEach((p) => {
      if (p.coverImage && !p.coverAlt?.trim()) missingAlt.push(`Project Cover: ${p.title}`);
      (p.screenshots || []).forEach((s, i) => {
        if (s.src && !s.alt?.trim()) missingAlt.push(`${p.title} Screenshot #${i + 1}`);
      });
    });
    (state.blog?.articles || []).forEach((a, i) => {
      if (a.coverImage && !a.coverAlt?.trim()) missingAlt.push(`Article #${i + 1}`);
    });
    (state.photography?.photos || []).forEach((ph, i) => {
      if (ph.src && !ph.alt?.trim()) missingAlt.push(`Photography #${i + 1}`);
    });
    (state.talks || []).forEach((t, i) => {
      if (t.image && !t.alt?.trim()) missingAlt.push(`Talk #${i + 1}`);
    });
    (state.customSections || []).forEach((s) => {
      (s.items || []).forEach((it, i) => {
        if (it.image && !it.imageAlt?.trim()) missingAlt.push(`${s.title} Item #${i + 1}`);
      });
    });

    checks.push({
      level: missingAlt.length === 0 ? "pass" : "fail",
      label: missingAlt.length === 0 ? "All active images have SEO Alt Text" : `Missing Alt Text on: ${missingAlt.join(", ")}`
    });

    const badLinks = [];
    (state.profile?.socialLinks || []).forEach((l) => {
      if (!l.url || l.url.trim() === "https://") badLinks.push(`Social: ${l.label}`);
    });
    (state.projects || []).forEach((p) => {
      if (!p.liveUrl || p.liveUrl.trim() === "https://") badLinks.push(`Project liveUrl: ${p.title}`);
      if (p.youtubeUrl && !extractYouTubeId(p.youtubeUrl)) badLinks.push(`Invalid YouTube URL in ${p.title}`);
    });
    checks.push({
      level: badLinks.length === 0 ? "pass" : "warn",
      label: badLinks.length === 0 ? "All social, project, and YouTube URLs valid" : `Check URLs: ${badLinks.join(", ")}`
    });

    host.innerHTML = checks
      .map(
        (c) => `<div class="audit-row audit-${c.level}"><span>${escapeHtml(c.label)}</span><span class="badge ${c.level === "pass" ? "badge-gh" : "badge-local"}">${c.level.toUpperCase()}</span></div>`
      )
      .join("");

    const smPreview = $("sitemap-preview");
    if (smPreview) smPreview.value = generateSitemapXml(state);
  }

  function updateSerpPreview() {
    const seo = state.seo || {};
    $("serp-url").textContent = seo.canonical || "https://pratikmule127.github.io/";
    $("serp-title").textContent = seo.title || "";
    $("serp-desc").textContent = seo.description || "";
    $("seo-title-len").textContent = `${(seo.title || "").length} chars`;
    $("seo-desc-len").textContent = `${(seo.description || "").length} chars`;
  }

  function renderSeoTab() {
    const seo = state.seo || {};
    const ld = seo.jsonLd || {};
    $("seo-title").value = seo.title || "";
    $("seo-desc").value = seo.description || "";
    $("seo-keywords").value = seo.keywords || "";
    $("seo-canonical").value = seo.canonical || "";
    $("seo-robots").value = seo.robots || "";
    $("seo-author").value = seo.author || "";
    $("seo-domain-verify").value = seo.domainVerify || "";

    $("seo-og-title").value = seo.ogTitle || "";
    $("seo-og-url").value = seo.ogUrl || "";
    $("seo-og-desc").value = seo.ogDescription || "";
    $("seo-og-image").value = seo.ogImage || "";
    $("seo-og-image-alt").value = seo.ogImageAlt || "";
    $("seo-tw-title").value = seo.twitterTitle || "";
    $("seo-tw-image").value = seo.twitterImage || "";
    $("seo-tw-desc").value = seo.twitterDescription || "";

    $("ld-name").value = ld.name || "";
    $("ld-job").value = ld.jobTitle || "";
    $("ld-identifier").value = ld.identifier || "";
    $("ld-modified").value = ld.dateModified || "";
    $("ld-desc").value = ld.description || "";
    $("ld-alt-names").value = (ld.alternateName || []).join(", ");
    $("ld-locality").value = ld.address?.addressLocality || "";
    $("ld-region").value = ld.address?.addressRegion || "";
    $("ld-country").value = ld.address?.addressCountry || "";
    $("ld-knows-about").value = (ld.knowsAbout || []).join(", ");
    $("ld-same-as").value = (ld.sameAs || []).join("\n");
    $("footer-text-input").value = state.footer?.text || "";
    updateSerpPreview();
    renderSeoAudit();
  }

  function renderAllTabs() {
    renderOverview();
    renderProfileTab();
    renderAboutTab();
    renderProjectsTab();
    renderToolsTab();
    renderBlogTab();
    renderSectionsManager();
    renderResumeTab();
    renderPhotographyTab();
    renderSkillsTab();
    renderCredentialsTab();
    renderTalksTab();
    renderSeoTab();
  }

  function bindStaticInputs() {
    $("prof-name").addEventListener("input", (e) => { state.profile.name = e.target.value; onEdit(); });
    $("prof-status").addEventListener("input", (e) => { state.profile.statusText = e.target.value; onEdit(); });
    $("prof-headline").addEventListener("input", (e) => { state.profile.headline = e.target.value; onEdit(); });
    $("prof-location").addEventListener("input", (e) => { state.profile.location = e.target.value; onEdit(); });

    $("btn-add-social").addEventListener("click", () => {
      state.profile.socialLinks.push({ label: "New Link", url: "https://", rel: "me" });
      renderProfileTab();
      onEdit();
    });

    $("about-heading-input").addEventListener("input", (e) => { state.about.heading = e.target.value; onEdit(); });
    $("about-text-input").addEventListener("input", (e) => {
      state.about.text = e.target.value;
      $("about-preview").innerHTML = formatInlineBold(e.target.value);
      onEdit();
    });

    $("btn-add-project").addEventListener("click", () => {
      state.projects.push({
        id: "proj-" + Date.now(),
        title: "New Project",
        description: "Project description",
        coverImage: "",
        coverAlt: "",
        coverTitle: "",
        screenshots: [],
        liveUrl: "https://",
        detailUrl: "",
        detailLabel: "",
        githubUrl: "",
        blogPosts: [],
        youtubeUrl: "",
        status: "Live",
        tags: []
      });
      renderProjectsTab();
      renderOverview();
      onEdit();
    });

    $("btn-add-tool").addEventListener("click", () => {
      state.openSourceTools.push({
        id: "tool-" + Date.now(),
        title: "new-tool",
        description: "Tool description",
        url: "https://github.com/pratikmule127/",
        tag: "Bash"
      });
      renderToolsTab();
      renderOverview();
      onEdit();
    });

    // Blog
    $("blog-heading-input").addEventListener("input", (e) => { state.blog.heading = e.target.value; onEdit(); });
    $("blog-intro-input").addEventListener("input", (e) => { state.blog.intro = e.target.value; onEdit(); });
    $("blog-show-empty").addEventListener("change", (e) => { state.blog.showWhenEmpty = e.target.checked; onEdit(); });
    $("btn-add-article").addEventListener("click", () => {
      state.blog.articles.push({
        id: "art-" + Date.now(),
        title: "New Article",
        summary: "",
        platform: "Hashnode",
        url: "https://",
        coverImage: "",
        coverAlt: "",
        coverTitle: "",
        publishedDate: new Date().toISOString().slice(0, 10),
        projectTag: ""
      });
      renderBlogTab();
      renderOverview();
      onEdit();
    });

    // Manage Sections
    $("btn-add-section").addEventListener("click", () => {
      const id = "sec-" + Date.now();
      state.customSections = state.customSections || [];
      state.customSections.push({
        id,
        title: "New Custom Section",
        subtitle: "",
        kicker: "Featured",
        layout: "cards",
        visible: true,
        body: "",
        items: []
      });
      state.sectionOrder.push({ key: id, kind: "custom", label: "New Custom Section", visible: true });
      renderSectionsManager();
      renderOverview();
      onEdit();
    });

    // Resume / CV
    $("resume-btn-label").addEventListener("input", (e) => { state.resume.buttonLabel = e.target.value; onEdit(); });
    $("resume-visible-toggle").addEventListener("change", (e) => { state.resume.visible = e.target.checked; onEdit(); });

    $("resume-file-input").addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
        showToast("Please select a valid .pdf file.");
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = String(reader.result || "");
        const base64 = dataUrl.includes(",") ? dataUrl.split(",")[1] : "";
        const targetPath = $("resume-new-path").value.trim() || `assets/resume/${sanitizeBaseFilename(file.name, ".pdf")}`;
        if (!$("resume-new-path").value.trim()) $("resume-new-path").value = targetPath;
        if (!$("resume-new-title").value.trim()) $("resume-new-title").value = file.name.replace(/\.pdf$/i, "");
        stagedResume = {
          dataUrl,
          base64,
          sizeKb: Math.max(1, Math.round(file.size / 1024)),
          origName: file.name
        };
        $("resume-staged-info").textContent = `Staged: ${file.name} (${stagedResume.sizeKb} KB)`;
        $("btn-upload-resume").disabled = false;
        $("btn-cancel-resume").hidden = false;
      };
      reader.readAsDataURL(file);
    });

    $("btn-cancel-resume").addEventListener("click", () => {
      stagedResume = null;
      $("resume-staged-info").textContent = "No PDF selected yet.";
      $("btn-upload-resume").disabled = true;
      $("btn-cancel-resume").hidden = true;
      $("resume-file-input").value = "";
    });

    $("btn-upload-resume").addEventListener("click", async () => {
      if (!stagedResume) return;
      let rawPath = $("resume-new-path").value.trim() || `assets/resume/${sanitizeBaseFilename(stagedResume.origName, ".pdf")}`;
      rawPath = rawPath.replace(/^\/+/, "");
      const targetPath = rawPath.startsWith("assets/resume/")
        ? rawPath
        : `assets/resume/${sanitizeBaseFilename(rawPath.split("/").pop(), ".pdf")}`;
      $("resume-new-path").value = targetPath;
      const title = $("resume-new-title").value.trim() || stagedResume.origName;
      const btn = $("btn-upload-resume");
      btn.disabled = true;
      btn.textContent = session?.mode === "github" ? "Committing PDF…" : "Saving PDF…";

      try {
        if (session?.mode === "github") {
          await commitToGitHubRaw(targetPath, stagedResume.base64, `chore: upload resume ${targetPath} via admin CMS`);
          removeStoreItem(LOCAL_FILES_KEY, targetPath);
          showToast(`Uploaded ${targetPath} to GitHub!`);
        } else {
          saveStoreItem(LOCAL_FILES_KEY, targetPath, stagedResume.dataUrl);
          showToast(`Saved local PDF preview at ${targetPath}`);
        }
        const id = "res-" + Date.now();
        state.resume.files.push({
          id,
          title,
          filename: targetPath.split("/").pop(),
          path: targetPath,
          sizeKb: stagedResume.sizeKb,
          uploadedAt: new Date().toISOString().slice(0, 10)
        });
        if (!state.resume.activeId) state.resume.activeId = id;

        stagedResume = null;
        $("resume-new-title").value = "";
        $("resume-new-path").value = "";
        $("resume-file-input").value = "";
        $("resume-staged-info").textContent = "No PDF selected yet.";
        $("btn-cancel-resume").hidden = true;
        renderResumeTab();
        renderOverview();
        onEdit();
      } catch (err) {
        showToast("Resume upload failed: " + err.message);
        btn.disabled = false;
      } finally {
        btn.textContent = "Upload & Save Resume";
      }
    });

    // Photography
    $("photo-heading-input").addEventListener("input", (e) => { state.photography.heading = e.target.value; onEdit(); });
    $("photo-intro-input").addEventListener("input", (e) => { state.photography.intro = e.target.value; onEdit(); });
    $("photo-show-empty").addEventListener("change", (e) => { state.photography.showWhenEmpty = e.target.checked; onEdit(); });
    $("btn-add-photo").addEventListener("click", () => {
      state.photography.photos.push({ id: "photo-" + Date.now(), src: "", alt: "", title: "", caption: "" });
      renderPhotographyTab();
      renderOverview();
      onEdit();
    });

    // Skills
    $("skill-add-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const inp = $("skill-new-input");
      const val = inp.value.trim();
      if (!val) return;
      state.skills.push(val);
      inp.value = "";
      renderSkillsTab();
      renderOverview();
      onEdit();
    });

    // Credentials & Talks
    $("btn-add-credential").addEventListener("click", () => {
      state.credentials.push({ id: "cred-" + Date.now(), title: "New Credential", description: "Details", badge: "Certification" });
      renderCredentialsTab();
      renderOverview();
      onEdit();
    });

    $("btn-add-talk").addEventListener("click", () => {
      state.talks.push({ id: "talk-" + Date.now(), image: "", alt: "", title: "", caption: "" });
      renderTalksTab();
      renderOverview();
      onEdit();
    });

    // SEO
    const seoBindings = [
      ["seo-title", "title"], ["seo-desc", "description"], ["seo-keywords", "keywords"],
      ["seo-canonical", "canonical"], ["seo-robots", "robots"], ["seo-author", "author"],
      ["seo-domain-verify", "domainVerify"], ["seo-og-title", "ogTitle"], ["seo-og-url", "ogUrl"],
      ["seo-og-desc", "ogDescription"], ["seo-og-image", "ogImage"], ["seo-og-image-alt", "ogImageAlt"],
      ["seo-tw-title", "twitterTitle"], ["seo-tw-image", "twitterImage"], ["seo-tw-desc", "twitterDescription"]
    ];
    seoBindings.forEach(([id, key]) => {
      $(id).addEventListener("input", (e) => {
        state.seo[key] = e.target.value;
        updateSerpPreview();
        onEdit();
      });
    });

    const ld = () => state.seo.jsonLd;
    $("ld-name").addEventListener("input", (e) => { ld().name = e.target.value; onEdit(); });
    $("ld-job").addEventListener("input", (e) => { ld().jobTitle = e.target.value; onEdit(); });
    $("ld-identifier").addEventListener("input", (e) => { ld().identifier = e.target.value; onEdit(); });
    $("ld-modified").addEventListener("input", (e) => { ld().dateModified = e.target.value; onEdit(); });
    $("ld-desc").addEventListener("input", (e) => { ld().description = e.target.value; onEdit(); });
    $("ld-alt-names").addEventListener("input", (e) => { ld().alternateName = e.target.value.split(",").map((s) => s.trim()).filter(Boolean); onEdit(); });
    $("ld-locality").addEventListener("input", (e) => { ld().address.addressLocality = e.target.value; onEdit(); });
    $("ld-region").addEventListener("input", (e) => { ld().address.addressRegion = e.target.value; onEdit(); });
    $("ld-country").addEventListener("input", (e) => { ld().address.addressCountry = e.target.value; onEdit(); });
    $("ld-knows-about").addEventListener("input", (e) => { ld().knowsAbout = e.target.value.split(",").map((s) => s.trim()).filter(Boolean); onEdit(); });
    $("ld-same-as").addEventListener("input", (e) => { ld().sameAs = e.target.value.split("\n").map((s) => s.trim()).filter(Boolean); onEdit(); });
    $("btn-ld-touch-date").addEventListener("click", () => {
      const now = new Date().toISOString();
      ld().dateModified = now;
      $("ld-modified").value = now;
      onEdit();
      showToast("Updated JSON-LD dateModified");
    });
    $("footer-text-input").addEventListener("input", (e) => {
      state.footer = state.footer || {};
      state.footer.text = e.target.value;
      onEdit();
    });

    $("btn-rerun-audit").addEventListener("click", () => { renderSeoAudit(); showToast("SEO Audit refreshed"); });
    $("btn-download-sitemap").addEventListener("click", () => {
      downloadFile("sitemap.xml", generateSitemapXml(state), "application/xml");
      showToast("Downloaded sitemap.xml");
    });
    $("btn-gh-commit-sitemap").addEventListener("click", () => publishTextFile("sitemap.xml", generateSitemapXml(state)));

    $("btn-save-local").addEventListener("click", () => saveDraft(false));
    $("btn-export-json").addEventListener("click", () => {
      downloadFile("portfolio.json", JSON.stringify(state, null, 2) + "\n", "application/json");
      showToast("Downloaded portfolio.json");
    });
    $("btn-download-html").addEventListener("click", () => {
      downloadFile("index.html", buildStaticIndexHtml(state), "text/html");
      showToast("Downloaded updated static index.html");
    });

    async function reloadFromRepo() {
      localStorage.removeItem(DRAFT_KEY);
      localStorage.removeItem(LOCAL_IMAGES_KEY);
      localStorage.removeItem(LOCAL_FILES_KEY);
      await loadInitialData(true);
      renderAllTabs();
      markDirty(false);
      showToast("Reloaded latest data from data/portfolio.json");
    }
    $("btn-reload-repo")?.addEventListener("click", () => reloadFromRepo().catch((e) => showToast(e.message)));
    $("btn-reset-repo").addEventListener("click", () => reloadFromRepo().catch((e) => showToast(e.message)));

    $("btn-import-json-trigger").addEventListener("click", () => $("import-json-input").click());
    $("import-json-input").addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = normalizeState(JSON.parse(reader.result));
          state = parsed;
          renderAllTabs();
          saveDraft(true);
          showToast("Imported portfolio.json");
        } catch (err) {
          showToast("Import failed: " + err.message);
        }
      };
      reader.readAsText(file);
    });

    $("btn-publish-gh").addEventListener("click", () => publishPortfolioBundle());
    $("btn-gh-commit-json").addEventListener("click", () => publishPortfolioBundle());
    $("btn-gh-commit-html").addEventListener("click", () => publishTextFile("index.html", buildStaticIndexHtml(state)));

    document.querySelectorAll("#section-nav .nav-item").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    $("btn-logout").addEventListener("click", () => {
      sessionStorage.removeItem(SESSION_KEY);
      session = null;
      $("gh-token").value = "";
      $("app-view").hidden = true;
      $("app-view").classList.add("hidden");
      $("login-view").hidden = false;
      $("login-view").classList.remove("hidden");
      showToast("Logged out and cleared GitHub token from sessionStorage");
    });
  }

  async function publishPortfolioBundle() {
    if (!session || session.mode !== "github") {
      showToast("Connect via GitHub Sync Mode first.");
      return;
    }
    const jsonContent = JSON.stringify(state, null, 2) + "\n";
    const localImgs = getLocalImagesMap();
    const localFiles = getLocalFilesMap();
    const unuploaded = [...Object.keys(localImgs), ...Object.keys(localFiles)].filter((fn) => jsonContent.includes(fn));
    if (unuploaded.length) {
      showToast(`Warning: Local-only asset(s) (${unuploaded.join(", ")}) are only in localStorage. Re-upload them in GitHub Sync Mode first.`);
      return;
    }

    const baseMsg = $("gh-commit-msg").value.trim() || "chore: update portfolio via admin CMS";
    const resultBox = $("gh-sync-result");
    const committed = [];

    try {
      showToast("Publishing data/portfolio.json & new project detail pages...");
      await commitToGitHubRaw("data/portfolio.json", utf8ToBase64(jsonContent), baseMsg);
      committed.push("data/portfolio.json");

      for (const proj of state.projects || []) {
        const rawDetail = String(proj.detailUrl || "").trim().replace(/^\/+/, "");
        if (rawDetail && !/^https?:\/\//i.test(rawDetail) && rawDetail.toLowerCase().endsWith(".html")) {
          const targetHtmlPath = resolveProjectDetailFile(proj);
          if (!PROTECTED_CORE_DETAIL_PAGES.has(targetHtmlPath)) {
            await commitToGitHubRaw(targetHtmlPath, utf8ToBase64(buildProjectDetailHtml(proj, state)), `feat: generate ${targetHtmlPath} via admin CMS`);
            committed.push(targetHtmlPath);
          }
        }
      }

      await commitToGitHubRaw("sitemap.xml", utf8ToBase64(generateSitemapXml(state)), "chore: sync sitemap.xml via admin CMS");
      committed.push("sitemap.xml");

      saveDraft(true);
      if (resultBox) {
        resultBox.hidden = false;
        resultBox.innerHTML = `Committed: ${committed.map((f) => `<code>${escapeHtml(f)}</code>`).join(", ")}`;
      }
      showToast(`Published ${committed.length} file(s) to GitHub!`);
    } catch (err) {
      if (resultBox) {
        resultBox.hidden = false;
        resultBox.textContent = "Sync error: " + err.message;
      }
      showToast("GitHub Sync failed: " + err.message);
    }
  }

  async function publishTextFile(repoPath, content) {
    if (!session || session.mode !== "github") {
      showToast("Connect via GitHub Sync Mode first.");
      return;
    }
    const localImgs = getLocalImagesMap();
    const localFiles = getLocalFilesMap();
    const unuploaded = [...Object.keys(localImgs), ...Object.keys(localFiles)].filter((fn) => content.includes(fn));
    if (unuploaded.length) {
      showToast(`Warning: Local-only asset(s) (${unuploaded.join(", ")}) are only in localStorage. Re-upload them in GitHub Sync Mode first.`);
      return;
    }

    const commitMsg = $("gh-commit-msg").value.trim() || `chore: update ${repoPath} via admin CMS`;
    const resultBox = $("gh-sync-result");
    try {
      showToast(`Committing ${repoPath} to GitHub...`);
      const resData = await commitToGitHubRaw(repoPath, utf8ToBase64(content), commitMsg);
      saveDraft(true);
      if (resultBox) {
        resultBox.hidden = false;
        resultBox.innerHTML = `Committed <code>${escapeHtml(repoPath)}</code> → <a href="${escapeHtml(resData.commit.html_url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(resData.commit.sha.slice(0, 7))}</a>`;
      }
      showToast(`Published ${repoPath}!`);
    } catch (err) {
      if (resultBox) {
        resultBox.hidden = false;
        resultBox.textContent = "Sync error: " + err.message;
      }
      showToast("GitHub Sync failed: " + err.message);
    }
  }

  function migrateLegacyImagePath(p) {
    if (!p) return p;
    let s = LEGACY_IMAGE_MAP[p] || p;
    const covMatch = s.match(/^images\/projects\/[^/]+\/cover\/(.+)$/);
    if (covMatch) s = `projects/images/cover/${covMatch[1]}`;
    const shotMatch = s.match(/^images\/projects\/[^/]+\/screenshots\/(.+)$/);
    if (shotMatch) s = `projects/images/screenshots/${shotMatch[1]}`;
    return s;
  }

  function migrateLegacyDetailUrl(d) {
    if (!d) return d;
    const s = String(d).trim().replace(/^\/+/, "");
    if (/^(https?:\/\/|projects\/html\/)/i.test(s)) return s;
    if (s.toLowerCase().endsWith(".html") && !s.includes("/")) return `projects/html/${s}`;
    return s;
  }

  function normalizeState(raw) {
    const s = raw && typeof raw === "object" ? raw : {};
    s.seo = s.seo || {};
    s.seo.jsonLd = s.seo.jsonLd || {};
    s.seo.jsonLd.address = s.seo.jsonLd.address || {};
    s.profile = s.profile || {};
    s.profile.socialLinks = Array.isArray(s.profile.socialLinks) ? s.profile.socialLinks : [];
    if (s.profile.photo) s.profile.photo = migrateLegacyImagePath(s.profile.photo);
    s.resume = s.resume || { visible: true, buttonLabel: "Download Resume", activeId: "", files: [] };
    s.resume.files = Array.isArray(s.resume.files) ? s.resume.files : [];
    s.about = s.about || { heading: "About Pratik Mule", text: "" };
    s.projects = Array.isArray(s.projects) ? s.projects : [];
    s.projects.forEach((p) => {
      if (p.detailUrl) p.detailUrl = migrateLegacyDetailUrl(p.detailUrl);
      if (p.coverImage) p.coverImage = migrateLegacyImagePath(p.coverImage);
      p.screenshots = Array.isArray(p.screenshots) ? p.screenshots : [];
      p.screenshots.forEach((sh) => {
        if (sh.src) sh.src = migrateLegacyImagePath(sh.src);
      });
      p.blogPosts = Array.isArray(p.blogPosts) ? p.blogPosts : [];
    });
    s.openSourceTools = Array.isArray(s.openSourceTools) ? s.openSourceTools : [];
    s.blog = s.blog || { heading: "Blog & Articles", intro: "Technical write-ups on Linux, Proxmox, Docker, self-hosted cloud architecture, and DevOps.", showWhenEmpty: false, articles: [] };
    s.blog.articles = Array.isArray(s.blog.articles) ? s.blog.articles : [];
    s.customSections = Array.isArray(s.customSections) ? s.customSections : [];
    s.photography = s.photography || { heading: "Photography by Pratik Mule", intro: "", showWhenEmpty: true, photos: [] };
    s.photography.photos = Array.isArray(s.photography.photos) ? s.photography.photos : [];
    s.skills = Array.isArray(s.skills) ? s.skills : [];
    s.credentials = Array.isArray(s.credentials) ? s.credentials : [];
    s.talks = Array.isArray(s.talks) ? s.talks : [];
    s.talks.forEach((t) => {
      if (t.image) t.image = migrateLegacyImagePath(t.image);
    });
    s.footer = s.footer || { text: "© 2026 Pratik Mule" };

    // Ensure sectionOrder contains all core sections + all custom sections
    s.sectionOrder = Array.isArray(s.sectionOrder) && s.sectionOrder.length
      ? s.sectionOrder
      : DEFAULT_CORE_SECTIONS.map((c) => ({ ...c }));
    const presentKeys = new Set(s.sectionOrder.map((e) => e.key));
    DEFAULT_CORE_SECTIONS.forEach((core) => {
      if (!presentKeys.has(core.key)) {
        s.sectionOrder.push({ ...core });
        presentKeys.add(core.key);
      }
    });
    s.customSections.forEach((sec) => {
      if (!presentKeys.has(sec.id)) {
        s.sectionOrder.push({ key: sec.id, kind: "custom", label: sec.title || "Custom Section", visible: sec.visible !== false });
        presentKeys.add(sec.id);
      }
    });

    return s;
  }

  async function fetchPortfolioFromRepo() {
    if (location.protocol === "file:") {
      throw new Error("Opened via file://. Start a local server (python -m http.server 8000) and open http://localhost:8000/admin/ so data/portfolio.json can load.");
    }
    const bust = `t=${Date.now()}`;
    const candidates = [`../data/portfolio.json?${bust}`, `/data/portfolio.json?${bust}`];
    let lastErr = null;
    for (const url of candidates) {
      try {
        const res = await fetch(url, { cache: "no-store" });
        if (res.ok) return normalizeState(await res.json());
        lastErr = new Error(`HTTP ${res.status} fetching ${url}`);
      } catch (err) {
        lastErr = err;
      }
    }
    throw lastErr || new Error("Failed to load data/portfolio.json");
  }

  async function loadInitialData(ignoreDraft = false) {
    if (!ignoreDraft && IS_LOCALHOST) {
      try {
        const draft = localStorage.getItem(DRAFT_KEY);
        if (draft) {
          const parsed = normalizeState(JSON.parse(draft));
          if (parsed.profile?.name || parsed.projects?.length || parsed.skills?.length) {
            state = parsed;
            return;
          }
        }
      } catch (err) {
        console.warn("Draft parse skipped:", err);
      }
    }
    state = await fetchPortfolioFromRepo();
  }

  async function enterDashboard(sess) {
    if (sess.mode === "local" && !IS_LOCALHOST) {
      throw new Error("Local Test Mode is disabled on live domains. Authenticate with GitHub PAT.");
    }
    session = sess;
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(sess));
    await loadInitialData(false);

    const isGh = sess.mode === "github";
    $("mode-indicator").textContent = isGh ? `GitHub Sync (${sess.owner}/${sess.repo})` : "Local Test Mode";
    $("mode-indicator").className = isGh ? "badge badge-gh" : "badge badge-local";
    $("btn-publish-gh").hidden = !isGh;
    $("gh-sync-panel").hidden = !isGh;
    $("btn-gh-commit-sitemap").hidden = !isGh;
    const userBadge = $("gh-user-badge");
    if (isGh && sess.username) {
      userBadge.textContent = `@${sess.username}`;
      userBadge.hidden = false;
    } else {
      userBadge.hidden = true;
    }
    if (isGh) {
      $("gh-repo-label").textContent = `${sess.owner}/${sess.repo} (${sess.branch})`;
    }

    $("login-view").hidden = true;
    $("login-view").classList.add("hidden");
    $("app-view").hidden = false;
    $("app-view").classList.remove("hidden");
    renderAllTabs();
  }

  function initAuth() {
    bindStaticInputs();

    if (location.protocol === "file:") {
      const fileWarn = $("file-protocol-warning");
      if (fileWarn) fileWarn.hidden = false;
    }

    fetchPortfolioFromRepo()
      .then((repoData) => {
        const badge = $("repo-preload-status");
        if (badge) {
          badge.textContent = `Repo data ready: ${repoData.projects.length} projects · ${repoData.skills.length} skills · ${repoData.talks.length} talks`;
        }
      })
      .catch((err) => {
        const badge = $("repo-preload-status");
        if (badge) badge.textContent = "Could not load data/portfolio.json";
        const errBox = $("local-login-error");
        if (errBox) {
          errBox.textContent = err.message;
          errBox.hidden = false;
        }
      });

    if (!IS_LOCALHOST) {
      $("btn-login-local").hidden = true;
      $("local-mode-locked-note").hidden = false;
    } else {
      $("btn-login-local").addEventListener("click", () => {
        const errBox = $("local-login-error");
        if (errBox) errBox.hidden = true;
        enterDashboard({ mode: "local" }).catch((err) => {
          if (errBox) {
            errBox.textContent = err.message;
            errBox.hidden = false;
          }
          showToast(err.message);
        });
      });
    }

    $("github-login-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const errEl = $("login-error");
      errEl.hidden = true;
      const owner = $("gh-owner").value.trim();
      const repo = $("gh-repo").value.trim();
      const branch = $("gh-branch").value.trim() || "main";
      const token = $("gh-token").value.trim();
      const btn = $("btn-login-gh");
      btn.disabled = true;
      btn.textContent = "Verifying Token & User...";

      try {
        const headers = { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json" };
        const [userRes, repoRes] = await Promise.all([
          fetch("https://api.github.com/user", { headers }),
          fetch(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`, { headers })
        ]);
        if (!userRes.ok) throw new Error(`Invalid GitHub token (HTTP ${userRes.status}).`);
        if (!repoRes.ok) throw new Error(`Repository access denied (HTTP ${repoRes.status}). Verify token scope.`);
        const userInfo = await userRes.json();
        const repoInfo = await repoRes.json();
        if (!repoInfo.permissions || repoInfo.permissions.push !== true) {
          throw new Error("Token lacks Contents Read & Write (push) permission on this repository.");
        }
        await enterDashboard({ mode: "github", owner, repo, branch, token, username: userInfo.login });
      } catch (err) {
        errEl.textContent = err.message;
        errEl.hidden = false;
      } finally {
        btn.disabled = false;
        btn.textContent = "Verify Token & Unlock CMS";
      }
    });

    try {
      const saved = sessionStorage.getItem(SESSION_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.mode === "local" && !IS_LOCALHOST) {
          sessionStorage.removeItem(SESSION_KEY);
        } else {
          enterDashboard(parsed).catch(() => sessionStorage.removeItem(SESSION_KEY));
        }
      }
    } catch {
      sessionStorage.removeItem(SESSION_KEY);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAuth);
  } else {
    initAuth();
  }
})();
