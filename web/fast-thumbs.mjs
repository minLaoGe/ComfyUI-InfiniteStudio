// Local previews only. The board, exports and playback continue to use the source URL.
const TTL = 15 * 60_000, MAX_ENTRIES = 1024, MAX_BLOB = 128 * 1024;
const hot = new Map(), pending = new Map();
let dbPromise, generation = 0;

// A blocked upgrade or disabled storage must not hold up the viewport queue.
function optional(operation) {
  return new Promise(resolve => {
    const timer = setTimeout(resolve, 800);
    operation.then(resolve, () => resolve()).finally(() => clearTimeout(timer));
  });
}

function database() {
  return dbPromise ??= new Promise((resolve, reject) => {
    const open = indexedDB.open("InfiniteStudio.thumbnails", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("thumbs").createIndex("time", "time");
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      db.onversionchange = () => { db.close(); dbPromise = null; };
      resolve(db);
    };
  });
}

async function read(key) {
  const db = await database();
  return new Promise((resolve, reject) => {
    const req = db.transaction("thumbs").objectStore("thumbs").get(key);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function persist(key, entry, epoch) {
  const db = await database();
  if (epoch !== generation) return;
  const store = db.transaction("thumbs", "readwrite").objectStore("thumbs");
  store.put(entry, key);
  const count = store.count();
  count.onsuccess = () => {
    if (count.result <= MAX_ENTRIES) return;
    let remove = count.result - MAX_ENTRIES + 64;
    const oldest = store.index("time").openKeyCursor();
    oldest.onsuccess = () => {
      const cursor = oldest.result;
      if (!cursor) return;
      store.delete(cursor.primaryKey);
      if (--remove > 0) cursor.continue();
    };
  };
}

export async function clearThumbnailCache() {
  generation++;
  hot.clear();
  pending.clear();
  try {
    const db = await database();
    db.transaction("thumbs", "readwrite").objectStore("thumbs").clear();
  } catch { /* Browser storage disabled. */ }
}

function encode(source, edge) {
  const width = source.videoWidth || source.width, height = source.videoHeight || source.height;
  if (!width || !height) throw Error("预览尺寸无效");
  const scale = Math.min(1, edge / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingQuality = "medium";
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => {
      canvas.width = canvas.height = 0;
      if (blob) resolve(blob);
      else reject(Error("预览编码失败"));
    }, "image/webp", 0.82);
  });
}

async function picture(src, edge, signal) {
  const request = new AbortController();
  const cancel = () => request.abort(signal.reason);
  signal.addEventListener("abort", cancel, {once:true});
  const timer = setTimeout(() => request.abort(Error("图片预览超时")), 15_000);
  let file;
  try {
    const response = await fetch(src, {signal:request.signal, cache:"no-cache"});
    if (!response.ok) throw Error("无法读取图片 (" + response.status + ")");
    file = await response.blob();
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", cancel);
  }
  signal.throwIfAborted();
  if (typeof createImageBitmap === "function") {
    const bitmap = await createImageBitmap(file);
    try {
      signal.throwIfAborted();
      return encode(bitmap, edge);
    } finally { bitmap.close(); }
  }
  const img = new Image();
  img.src = URL.createObjectURL(file);
  try {
    await img.decode();
    signal.throwIfAborted();
    return encode(img, edge);
  } finally { URL.revokeObjectURL(img.src); }
}

async function poster(src, edge, signal) {
  // Let the media stack use range requests. Never fetch a video as a complete blob.
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "metadata";
  let timer, abort;
  try {
    await new Promise((resolve, reject) => {
      abort = () => reject(signal.reason);
      signal.addEventListener("abort", abort, {once:true});
      video.onloadeddata = () => resolve();
      video.onerror = () => reject(Error("无法读取视频首帧"));
      timer = setTimeout(() => reject(Error("视频封面超时")), 12_000);
      video.src = src.split("#")[0] + "#t=0.05";
    });
    signal.throwIfAborted();
    return encode(video, edge);
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", abort);
    video.onloadeddata = video.onerror = null;
    video.removeAttribute("src");
    video.load();
  }
}

async function generate(src, video, edge, key, signal, epoch) {
  // Continuous reels are rewritten at the same path and carry a fresh v parameter.
  const cache = !new URL(src, location.href).searchParams.has("v");
  let entry = cache && (hot.get(key) || await optional(read(key)));
  signal.throwIfAborted();
  const age = Date.now() - entry?.time;
  if (!(age >= 0 && age < TTL) || !(entry?.blob instanceof Blob)) {
    if (video && entry) {
      // Browsers can reuse an old video byte range even after our own TTL elapsed.
      const updated = new URL(src, location.href);
      updated.searchParams.set("previewTime", Date.now());
      src = updated.href;
    }
    const blob = await (video ? poster : picture)(src, edge, signal);
    signal.throwIfAborted();
    if (!cache || blob.size > MAX_BLOB || epoch !== generation) return blob;
    entry = {time:Date.now(), blob};
    persist(key, entry, epoch).catch(() => {});
  }
  if (epoch === generation) {
    hot.delete(key);
    hot.set(key, entry);
    if (hot.size > 64) hot.delete(hot.keys().next().value);
  }
  return entry.blob;
}

// Each visible copy may unmount independently. Stop decoding only after the last one leaves.
export async function thumbnail(src, video, edge, signal) {
  signal?.throwIfAborted();
  const key = (video ? "v" : "i") + edge + ":" + src;
  let task = pending.get(key);
  if (!task) {
    const controller = new AbortController();
    task = {controller, users:0, promise:generate(src, video, edge, key, controller.signal, generation)};
    pending.set(key, task);
  }
  task.users++;
  let cancel;
  try {
    if (!signal) return await task.promise;
    const cancelled = new Promise((_, reject) => {
      cancel = () => reject(signal.reason);
      signal.addEventListener("abort", cancel, {once:true});
    });
    return await Promise.race([task.promise, cancelled]);
  } finally {
    if (cancel) signal.removeEventListener("abort", cancel);
    if (--task.users === 0) {
      if (pending.get(key) === task) pending.delete(key);
      task.controller.abort();
    }
  }
}
