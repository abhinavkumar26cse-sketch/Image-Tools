const state = { tool: "compress", files: [] };
const $ = (id) => document.getElementById(id);
const MAX_FILE_SIZE = 20 * 1024 * 1024;
const supported = ["image/jpeg", "image/png", "image/webp"];

$("year").textContent = new Date().getFullYear();
$("quality").addEventListener("input", () => $("quality-value").textContent = $("quality").value);

const toolInfo = {
  compress: ["Compress your image", "Reduce file size with a quality setting you control.", "Compress images"],
  pdf: ["Convert images to PDF", "Combine one or more images into a PDF document.", "Create PDF"],
  resize: ["Resize your image", "Choose the pixel dimensions for your output image.", "Resize images"],
  convert: ["Convert image format", "Choose JPG, PNG or WebP as your output format.", "Convert images"]
};

function setTool(tool) {
  state.tool = tool;
  document.querySelectorAll(".tool-card").forEach(card => card.classList.toggle("selected", card.dataset.tool === tool));
  $("workspace-title").textContent = toolInfo[tool][0];
  $("workspace-subtitle").textContent = toolInfo[tool][1];
  $("process-button").innerHTML = `${toolInfo[tool][2]} <span aria-hidden="true">→</span>`;
  document.querySelectorAll(".option-block").forEach(block => block.classList.toggle("hidden", block.dataset.option !== tool));
  $("file-input").accept = supported.join(",");
  $("file-input").multiple = tool === "pdf";
  $("status-message").textContent = "";
  $("status-message").classList.remove("error");
  $("workspace").scrollIntoView({ behavior: "smooth", block: "start" });
  renderFiles();
}
document.querySelectorAll(".tool-card").forEach(card => card.addEventListener("click", () => setTool(card.dataset.tool)));

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
function showStatus(message, error = false) {
  $("status-message").textContent = message;
  $("status-message").classList.toggle("error", error);
}
function addFiles(fileList) {
  const incoming = Array.from(fileList);
  let rejected = [];
  for (const file of incoming) {
    if (!supported.includes(file.type)) { rejected.push(`${file.name}: unsupported format`); continue; }
    if (file.size > MAX_FILE_SIZE) { rejected.push(`${file.name}: larger than 20 MB`); continue; }
    if (state.tool !== "pdf" && state.files.length >= 1) state.files = [];
    if (!state.files.some(existing => existing.name === file.name && existing.size === file.size)) state.files.push(file);
  }
  renderFiles();
  $("process-button").disabled = state.files.length === 0;
  if (rejected.length) showStatus(rejected.join(" · "), true);
  else showStatus(state.files.length ? `${state.files.length} image${state.files.length === 1 ? "" : "s"} ready.` : "");
}
function renderFiles() {
  const list = $("file-list");
  list.innerHTML = "";
  if (!state.files.length) {
    list.innerHTML = '<div class="empty-state">Your selected images will appear here.</div>';
    $("process-button").disabled = true;
    return;
  }
  state.files.forEach((file, index) => {
    const row = document.createElement("div");
    row.className = "file-item";
    const image = document.createElement("img");
    image.className = "file-thumb";
    image.alt = "";
    const objectUrl = URL.createObjectURL(file);
    image.src = objectUrl;
    image.onload = () => URL.revokeObjectURL(objectUrl);
    const meta = document.createElement("div");
    meta.className = "file-meta";
    const name = document.createElement("b");
    name.textContent = file.name;
    const size = document.createElement("small");
    size.textContent = formatBytes(file.size);
    meta.append(name, size);
    const remove = document.createElement("button");
    remove.className = "remove-file";
    remove.type = "button";
    remove.textContent = "×";
    remove.setAttribute("aria-label", `Remove ${file.name}`);
    remove.addEventListener("click", () => {
      state.files.splice(index, 1);
      renderFiles();
    });
    row.append(image, meta, remove);
    list.append(row);
  });
  $("process-button").disabled = false;
}
$("drop-zone").addEventListener("click", () => $("file-input").click());
$("drop-zone").addEventListener("keydown", event => {
  if (event.key === "Enter" || event.key === " ") { event.preventDefault(); $("file-input").click(); }
});
$("file-input").addEventListener("change", event => { addFiles(event.target.files); event.target.value = ""; });
["dragenter", "dragover"].forEach(type => $("drop-zone").addEventListener(type, event => {
  event.preventDefault(); $("drop-zone").classList.add("dragover");
}));
["dragleave", "drop"].forEach(type => $("drop-zone").addEventListener(type, event => {
  event.preventDefault(); $("drop-zone").classList.remove("dragover");
}));
$("drop-zone").addEventListener("drop", event => addFiles(event.dataTransfer.files));
$("clear-button").addEventListener("click", () => {
  state.files = []; renderFiles(); showStatus("");
});

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error(`Could not read ${file.name}`)); };
    img.src = url;
  });
}
function canvasBlob(canvas, type, quality) {
  return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("Image export failed. Try another format.")), type, quality));
}
function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url; link.download = filename;
  document.body.appendChild(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
function safeBaseName(filename) {
  return filename.replace(/\.[^.]+$/, "").replace(/[^\w-]+/g, "_") || "image";
}
async function processSingle(file, type, quality, width, height) {
  const img = await loadImage(file);
  const canvas = document.createElement("canvas");
  canvas.width = width || img.naturalWidth;
  canvas.height = height || img.naturalHeight;
  const ctx = canvas.getContext("2d");
  if (type === "image/jpeg") { ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, canvas.width, canvas.height); }
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return { blob: await canvasBlob(canvas, type, quality), width: canvas.width, height: canvas.height };
}
async function processImages() {
  if (!state.files.length) return;
  $("process-button").disabled = true;
  showStatus("Processing your image(s)…");
  try {
    if (state.tool === "pdf") await createPdf();
    else {
      const file = state.files[0];
      let type = "image/jpeg", quality = 0.75, width, height;
      if (state.tool === "compress") quality = Number($("quality").value) / 100;
      if (state.tool === "convert") type = $("output-format").value;
      if (state.tool === "resize") {
        const w = Number($("resize-width").value), h = Number($("resize-height").value);
        if (!w || !h || w < 1 || h < 1 || w > 10000 || h > 10000) throw new Error("Enter a width and height between 1 and 10,000 pixels.");
        width = w; height = h;
        if ($("keep-ratio").checked) {
          const img = await loadImage(file);
          const ratio = img.naturalWidth / img.naturalHeight;
          if (Math.abs((w / h) - ratio) > 0.01) {
            if (w / h > ratio) width = Math.round(h * ratio);
            else height = Math.round(w / ratio);
          }
        }
      }
      const result = await processSingle(file, type, quality, width, height);
      const ext = type === "image/jpeg" ? "jpg" : type === "image/png" ? "png" : "webp";
      downloadBlob(result.blob, `${safeBaseName(file.name)}-${state.tool}.${ext}`);
      showStatus(`Done! ${result.width} × ${result.height}px · Output: ${formatBytes(result.blob.size)}. Your download should begin automatically.`);
    }
  } catch (error) {
    showStatus(error.message || "Something went wrong. Please try again.", true);
  } finally {
    $("process-button").disabled = state.files.length === 0;
  }
}
async function createPdf() {
  if (!window.jspdf?.jsPDF) throw new Error("The PDF library did not load. Check your internet connection and refresh.");
  const { jsPDF } = window.jspdf;
  const format = $("page-size").value;
  let pdf = null;
  for (let i = 0; i < state.files.length; i++) {
    const file = state.files[i];
    const img = await loadImage(file);
    const orientation = img.naturalWidth > img.naturalHeight ? "landscape" : "portrait";
    if (format === "fit") {
      const w = img.naturalWidth * 0.264583, h = img.naturalHeight * 0.264583;
      if (!pdf) pdf = new jsPDF({ orientation, unit: "mm", format: [w, h] });
      else pdf.addPage([w, h], orientation);
      pdf.addImage(img, file.type === "image/png" ? "PNG" : "JPEG", 0, 0, w, h);
    } else {
      const pageFormat = format === "letter" ? "letter" : "a4";
      if (!pdf) pdf = new jsPDF({ orientation, unit: "mm", format: pageFormat });
      else pdf.addPage(pageFormat, orientation);
      const pageW = pdf.internal.pageSize.getWidth(), pageH = pdf.internal.pageSize.getHeight();
      const margin = 10, ratio = Math.min((pageW - margin * 2) / img.naturalWidth, (pageH - margin * 2) / img.naturalHeight);
      const w = img.naturalWidth * ratio, h = img.naturalHeight * ratio;
      pdf.addImage(img, file.type === "image/png" ? "PNG" : "JPEG", (pageW - w) / 2, (pageH - h) / 2, w, h);
    }
  }
  pdf.save("imagetools-images.pdf");
  showStatus(`PDF created with ${state.files.length} page${state.files.length === 1 ? "" : "s"}.`);
}
$("process-button").addEventListener("click", processImages);
