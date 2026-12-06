(function () {
  "use strict";

  var priceEl = document.getElementById("c-price");
  var currencyEl = document.getElementById("c-currency");
  var satsEl = document.getElementById("c-sats");
  var btcEl = document.getElementById("c-btc");
  var fiatEl = document.getElementById("c-fiat");
  var fiatLabel = document.getElementById("c-fiat-label");
  var noteEl = document.getElementById("c-note");
  var refEl = document.getElementById("ref-table");

  var syncing = false;

  function trim(s) { return (s || "").trim(); }

  function parseNum(s) {
    s = trim(s).replace(/,/g, "");
    if (!s || !/^-?\d+(\.\d+)?$/.test(s)) return null;
    var n = Number(s);
    return isFinite(n) ? n : null;
  }

  function satsToBtcString(sats) {
    var sign = sats < 0 ? "-" : "";
    var abs = Math.abs(sats);
    var whole = Math.floor(abs / 100000000);
    var frac = String(Math.round((abs % 100000000))).padStart(8, "0").replace(/0+$/, "");
    return sign + whole + (frac ? "." + frac : "");
  }

  function formatFiat(n) {
    if (!isFinite(n)) return "";
    var abs = Math.abs(n);
    if (abs === 0) return "0";
    if (abs >= 1) return n.toFixed(2).replace(/\.?0+$/, function (m) { return m.length > 3 ? m : m; });
    // small values: show enough precision
    if (abs >= 0.01) return n.toFixed(4).replace(/0+$/, "").replace(/\.$/, "");
    return n.toPrecision(4).replace(/\.?0+e/, "e");
  }

  function getPrice() {
    var p = parseNum(priceEl.value);
    return (p !== null && p > 0) ? p : null;
  }

  function getCurrency() {
    return trim(currencyEl.value) || "USD";
  }

  function updateLabel() {
    fiatLabel.textContent = "fiat (" + getCurrency() + ")";
  }

  function setFromSats(sats) {
    syncing = true;
    var btc = sats / 100000000;
    btcEl.value = satsToBtcString(sats);
    var price = getPrice();
    fiatEl.value = price ? formatFiat(btc * price) : "";
    syncing = false;
  }

  function setFromBtc(btc) {
    syncing = true;
    var sats = Math.round(btc * 100000000);
    satsEl.value = String(sats);
    var price = getPrice();
    fiatEl.value = price ? formatFiat(btc * price) : "";
    syncing = false;
  }

  function setFromFiat(fiat) {
    syncing = true;
    var price = getPrice();
    if (!price) {
      satsEl.value = "";
      btcEl.value = "";
      syncing = false;
      return;
    }
    var btc = fiat / price;
    var sats = Math.round(btc * 100000000);
    satsEl.value = String(sats);
    btcEl.value = satsToBtcString(sats);
    syncing = false;
  }

  function updateRef() {
    var price = getPrice();
    var cur = getCurrency();
    var rows = [
      { label: "1 sat", sats: 1 },
      { label: "100 sats", sats: 100 },
      { label: "1,000 sats", sats: 1000 },
      { label: "10,000 sats", sats: 10000 },
      { label: "100,000 sats", sats: 100000 },
      { label: "1,000,000 sats (0.01 BTC)", sats: 1000000 },
      { label: "1 BTC", sats: 100000000 }
    ];
    var html = "";
    rows.forEach(function (r) {
      var btc = r.sats / 100000000;
      var fiat = price ? (formatFiat(btc * price) + " " + cur) : "—";
      html += '<div>' + r.label + ' = ' + satsToBtcString(r.sats) + ' BTC = ' + fiat + '</div>';
    });
    refEl.innerHTML = html;
    noteEl.textContent = price ? ("Using 1 BTC = " + price + " " + cur + ".") : "Set a BTC price to see fiat values.";
  }

  satsEl.addEventListener("input", function () {
    if (syncing) return;
    var v = parseNum(satsEl.value);
    if (v === null) { if (!trim(satsEl.value)) { syncing=true; btcEl.value=""; fiatEl.value=""; syncing=false; } return; }
    setFromSats(v);
  });

  btcEl.addEventListener("input", function () {
    if (syncing) return;
    var v = parseNum(btcEl.value);
    if (v === null) { if (!trim(btcEl.value)) { syncing=true; satsEl.value=""; fiatEl.value=""; syncing=false; } return; }
    setFromBtc(v);
  });

  fiatEl.addEventListener("input", function () {
    if (syncing) return;
    var v = parseNum(fiatEl.value);
    if (v === null) { if (!trim(fiatEl.value)) { syncing=true; satsEl.value=""; btcEl.value=""; syncing=false; } return; }
    setFromFiat(v);
  });

  priceEl.addEventListener("input", function () {
    updateRef();
    // re-sync from sats if present
    var s = parseNum(satsEl.value);
    if (s !== null) setFromSats(s);
    else {
      var b = parseNum(btcEl.value);
      if (b !== null) setFromBtc(b);
    }
  });

  currencyEl.addEventListener("input", function () {
    updateLabel();
    updateRef();
    var s = parseNum(satsEl.value);
    if (s !== null) setFromSats(s);
  });

  document.getElementById("btn-clear").addEventListener("click", function () {
    syncing = true;
    satsEl.value = ""; btcEl.value = ""; fiatEl.value = "";
    syncing = false;
    satsEl.focus();
  });

  updateLabel();
  updateRef();
})();
