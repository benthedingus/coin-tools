(function () {
  "use strict";

  var addressEl = document.getElementById("b-address");
  var amountEl = document.getElementById("b-amount");
  var satsEl = document.getElementById("b-sats");
  var labelEl = document.getElementById("b-label");
  var messageEl = document.getElementById("b-message");
  var uriEl = document.getElementById("b-uri");
  var statusEl = document.getElementById("b-status");
  var qrOutput = document.getElementById("qr-output");
  var openLink = document.getElementById("b-open");

  var lastCanvas = null;
  var syncing = false;

  function trim(s) { return (s || "").trim(); }

  function satsToBtcString(sats) {
    // sats is integer
    var sign = sats < 0 ? "-" : "";
    var abs = Math.abs(Math.round(sats));
    var whole = Math.floor(abs / 100000000);
    var frac = String(abs % 100000000).padStart(8, "0").replace(/0+$/, "");
    return sign + whole + (frac ? "." + frac : "");
  }

  function btcToSats(btcStr) {
    // parse decimal BTC string to integer sats
    var s = trim(btcStr);
    if (!s) return null;
    if (!/^-?\d+(\.\d+)?$/.test(s)) return null;
    var sign = s[0] === "-" ? -1 : 1;
    if (s[0] === "-" || s[0] === "+") s = s.slice(1);
    var parts = s.split(".");
    var whole = parts[0] || "0";
    var frac = (parts[1] || "").padEnd(8, "0").slice(0, 8);
    var extra = (parts[1] || "").slice(8);
    // if there are extra digits beyond 8, round roughly
    if (extra && /[5-9]/.test(extra[0])) {
      // round up
      var n = BigInt(whole) * 100000000n + BigInt(frac) + 1n;
      return sign * Number(n);
    }
    var n = BigInt(whole) * 100000000n + BigInt(frac);
    return sign * Number(n);
  }

  function isValidBtcAmount(s) {
    if (!s) return true; // empty is allowed
    if (!/^\d+(\.\d{1,8})?$/.test(s)) return false;
    var n = Number(s);
    return isFinite(n) && n >= 0 && n <= 21000000;
  }

  function build() {
    var address = trim(addressEl.value);
    var amount = trim(amountEl.value);
    var label = trim(labelEl.value);
    var message = trim(messageEl.value);

    if (!address) {
      uriEl.value = "";
      qrOutput.innerHTML = '<div class="muted small" style="padding:24px 16px;">enter an address first</div>';
      openLink.href = "#";
      statusEl.textContent = "";
      lastCanvas = null;
      return;
    }

    // basic address sanity check (not exhaustive)
    if (/\s/.test(address)) {
      statusEl.textContent = "That address has spaces in it. Probably a typo.";
    } else {
      statusEl.textContent = "";
    }

    if (amount && !isValidBtcAmount(amount)) {
      statusEl.textContent = "Amount doesn't look right. Use BTC like 0.001 (max 8 decimals).";
    }

    var params = [];
    if (amount && isValidBtcAmount(amount)) params.push("amount=" + encodeURIComponent(amount));
    if (label) params.push("label=" + encodeURIComponent(label));
    if (message) params.push("message=" + encodeURIComponent(message));

    var uri = "bitcoin:" + address;
    if (params.length > 0) uri += "?" + params.join("&");

    uriEl.value = uri;
    openLink.href = uri;

    // QR
    try {
      var matrix = QR.encode(uri, { ecc: "M" });
      var canvas = QR.toCanvas(matrix, { scale: 5, margin: 4, dark: "#1f1f1f", light: "#ffffff" });
      qrOutput.innerHTML = "";
      qrOutput.appendChild(canvas);
      lastCanvas = canvas;
      if (!statusEl.textContent) statusEl.textContent = "Link built.";
    } catch (e) {
      qrOutput.innerHTML = '<div class="muted small" style="padding:24px 16px;">could not make QR</div>';
      statusEl.textContent = "QR error: " + (e && e.message ? e.message : String(e));
      lastCanvas = null;
    }
  }

  function syncFromBtc() {
    if (syncing) return;
    syncing = true;
    var amount = trim(amountEl.value);
    if (!amount) {
      satsEl.value = "";
    } else {
      var sats = btcToSats(amount);
      if (sats !== null && isFinite(sats)) satsEl.value = String(Math.round(sats));
      else satsEl.value = "";
    }
    syncing = false;
  }

  function syncFromSats() {
    if (syncing) return;
    syncing = true;
    var s = trim(satsEl.value);
    if (!s) {
      amountEl.value = "";
    } else if (/^-?\d+$/.test(s)) {
      amountEl.value = satsToBtcString(parseInt(s, 10));
    } else {
      // leave btc as-is
    }
    syncing = false;
  }

  amountEl.addEventListener("input", function () { syncFromBtc(); build(); });
  satsEl.addEventListener("input", function () { syncFromSats(); build(); });
  [addressEl, labelEl, messageEl].forEach(function (el) {
    el.addEventListener("input", build);
  });

  document.getElementById("btn-build").addEventListener("click", build);
  document.getElementById("btn-clear").addEventListener("click", function () {
    addressEl.value = ""; amountEl.value = ""; satsEl.value = ""; labelEl.value = ""; messageEl.value = "";
    build();
    addressEl.focus();
  });

  document.getElementById("btn-copy-uri").addEventListener("click", async function () {
    var text = uriEl.value;
    if (!text) return;
    var btn = this;
    var original = btn.textContent;
    try { await navigator.clipboard.writeText(text); btn.textContent = "copied"; }
    catch (e) { uriEl.select(); document.execCommand("copy"); btn.textContent = "copied"; }
    setTimeout(function () { btn.textContent = original; }, 1200);
  });

  document.getElementById("btn-download-qr").addEventListener("click", function () {
    if (!lastCanvas) return;
    var a = document.createElement("a");
    a.href = lastCanvas.toDataURL("image/png");
    a.download = "bitcoin-payment-qr.png";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  });

  build();
})();
