(function () {
  "use strict";

  var textEl = document.getElementById("qr-text");
  var labelEl = document.getElementById("qr-label");
  var sizeEl = document.getElementById("qr-size");
  var marginEl = document.getElementById("qr-margin");
  var darkEl = document.getElementById("qr-dark");
  var lightEl = document.getElementById("qr-light");
  var eccEl = document.getElementById("qr-ecc");
  var btnMake = document.getElementById("btn-make");
  var btnDownload = document.getElementById("btn-download-qr");
  var output = document.getElementById("qr-output");
  var labelOut = document.getElementById("qr-label-out");
  var statusEl = document.getElementById("qr-status");

  var lastCanvas = null;

  function getOpts() {
    return {
      scale: clamp(parseInt(sizeEl.value, 10) || 6, 2, 40),
      margin: clamp(parseInt(marginEl.value, 10) || 4, 0, 40),
      dark: sanitizeColor(darkEl.value, "#1f1f1f"),
      light: sanitizeColor(lightEl.value, "#ffffff"),
      ecc: eccEl.value || "M"
    };
  }

  function clamp(n, min, max) { return Math.max(min, Math.min(max, n)); }

  function sanitizeColor(v, fallback) {
    v = (v || "").trim();
    if (/^#[0-9a-fA-F]{3,8}$/.test(v)) return v;
    if (/^[a-zA-Z]{2,20}$/.test(v)) return v; // named colors
    return fallback;
  }

  function make() {
    var text = textEl.value.trim();
    statusEl.textContent = "";
    labelOut.textContent = "";
    if (!text) {
      output.innerHTML = '<div class="muted small" style="padding:30px 20px;">type something first</div>';
      lastCanvas = null;
      return;
    }
    try {
      var opts = getOpts();
      var matrix = QR.encode(text, { ecc: opts.ecc });
      var canvas = QR.toCanvas(matrix, opts);
      output.innerHTML = "";
      output.appendChild(canvas);
      lastCanvas = canvas;

      var label = labelEl.value.trim();
      if (label) {
        labelOut.textContent = label;
      }
      statusEl.textContent = "QR made (version " + matrix.version + ", " + matrix.size + "x" + matrix.size + ", ECC " + matrix.level + ").";
    } catch (err) {
      output.innerHTML = '<div class="muted small" style="padding:30px 20px;">could not make QR</div>';
      statusEl.textContent = "Error: " + (err && err.message ? err.message : String(err));
      lastCanvas = null;
    }
  }

  function download() {
    if (!lastCanvas) {
      make();
      if (!lastCanvas) return;
    }
    var label = labelEl.value.trim();
    var canvasToSave = lastCanvas;

    // If there's a label, compose a new canvas with the label underneath.
    if (label) {
      canvasToSave = document.createElement("canvas");
      var pad = 16;
      var fontSize = 14;
      var ctx = canvasToSave.getContext("2d");
      ctx.font = fontSize + "px Arial, Helvetica, sans-serif";
      var textWidth = ctx.measureText(label).width;
      var w = Math.max(lastCanvas.width, Math.ceil(textWidth) + pad * 2);
      var h = lastCanvas.height + pad + fontSize + pad;
      canvasToSave.width = w;
      canvasToSave.height = h;
      // background
      ctx.fillStyle = getOpts().light;
      ctx.fillRect(0, 0, w, h);
      // qr
      var qrX = Math.floor((w - lastCanvas.width) / 2);
      ctx.drawImage(lastCanvas, qrX, 0);
      // label
      ctx.fillStyle = "#333333";
      ctx.font = fontSize + "px Arial, Helvetica, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText(label, Math.floor(w / 2), lastCanvas.height + 6);
    }

    var a = document.createElement("a");
    a.href = canvasToSave.toDataURL("image/png");
    a.download = "qr-code.png";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  btnMake.addEventListener("click", make);
  btnDownload.addEventListener("click", download);

  // live update
  var t = null;
  function schedule() { clearTimeout(t); t = setTimeout(make, 200); }
  [textEl, labelEl, sizeEl, marginEl, darkEl, lightEl, eccEl].forEach(function (el) {
    el.addEventListener("input", schedule);
    el.addEventListener("change", schedule);
  });
})();
