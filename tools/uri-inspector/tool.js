(function () {
  "use strict";

  var input = document.getElementById("i-input");
  var out = document.getElementById("i-result");

  function esc(s) {
    return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
  }

  function row(label, value, cls) {
    return '<div class="detail-label">' + esc(label) + '</div><div class="detail-value ' + (cls||"") + '">' + value + '</div>';
  }

  function inspectBtcAddress(addr) {
    var a = addr.trim();
    var info = { type: "Unknown Bitcoin address format", notes: [], ok: false };

    if (/^bc1[ac-hj-np-z02-9]{11,71}$/i.test(a)) {
      var lower = a.toLowerCase();
      if (a !== lower && a !== a.toUpperCase()) {
        info.notes.push("Mixed case bech32 address (unusual) — bech32 addresses are usually all-lowercase.");
      }
      if (lower.startsWith("bc1p")) { info.type = "Bitcoin P2TR (Taproot, bech32m)"; info.ok = true; }
      else if (lower.startsWith("bc1q")) { info.type = "Bitcoin P2WPKH/P2WSH (native SegWit, bech32)"; info.ok = true; }
      else { info.type = "Bitcoin bech32/bech32m address"; info.ok = true; }
      if (a.length < 42 || a.length > 90) info.notes.push("Length looks unusual for a bech32 address.");
    } else if (/^[13][a-km-zA-HJ-NP-Z1-9]{25,34}$/.test(a)) {
      info.type = a[0] === "1" ? "Bitcoin P2PKH (legacy, base58)" : "Bitcoin P2SH (base58)";
      info.ok = true;
    } else if (/^bc1/i.test(a)) {
      info.type = "Looks like bech32, but format is off";
      info.notes.push("Starts with bc1 but contains invalid characters or length.");
    } else if (/^[13]/.test(a)) {
      info.type = "Looks like legacy base58, but format is off";
      info.notes.push("Base58 addresses use chars 1-9 A-HJ-NP-Za-km-z (no 0, O, I, l).");
    } else {
      info.notes.push("Doesn't match common Bitcoin mainnet address patterns.");
    }
    return info;
  }

  function inspectXmrAddress(addr) {
    var a = addr.trim();
    var info = { type: "Unknown Monero address format", notes: [], ok: false };
    if (/^[48][0-9AB][1-9A-HJ-NP-Za-km-z]{93}$/.test(a)) {
      info.type = a[0] === "4" ? "Monero standard address (mainnet)" : "Monero subaddress (mainnet)";
      info.ok = true;
    } else if (/^[48][0-9AB][1-9A-HJ-NP-Za-km-z]{105}$/.test(a)) {
      info.type = "Monero integrated address (mainnet)";
      info.ok = true;
    } else if (/^[48]/.test(a)) {
      info.type = "Looks like Monero, but length/format is off";
      info.notes.push("Standard/subaddress is 95 chars; integrated is 106 chars.");
    }
    return info;
  }

  function parseBip21(uri) {
    var out = { scheme: "", address: "", params: {}, ok: false, error: null };
    var m = uri.match(/^bitcoin:([^?]*)(\?(.*))?$/i);
    if (!m) { out.error = "Not a bitcoin: URI."; return out; }
    out.scheme = "bitcoin";
    out.address = decodeURIComponent(m[1] || "");
    out.ok = true;
    var qs = m[3] || "";
    if (qs) {
      qs.split("&").forEach(function (part) {
        if (!part) return;
        var idx = part.indexOf("=");
        var k = idx >= 0 ? part.slice(0, idx) : part;
        var v = idx >= 0 ? part.slice(idx + 1) : "";
        try { out.params[decodeURIComponent(k)] = decodeURIComponent(v.replace(/\+/g, " ")); }
        catch (e) { out.params[k] = v; }
      });
    }
    return out;
  }

  function render() {
    var raw = (input.value || "").trim();
    if (!raw) {
      out.innerHTML = '<p class="muted small" style="margin:0;">Paste an address or URI to inspect it.</p>';
      return;
    }

    var html = '<div class="detail-grid">';

    if (/^bitcoin:/i.test(raw)) {
      var uri = parseBip21(raw);
      if (!uri.ok) {
        html += row("Type", "bitcoin: URI (could not parse)", "bad");
      } else {
        html += row("Type", "BIP21 Bitcoin URI", "good");
        html += row("Address", esc(uri.address), "");
        var addrInfo = inspectBtcAddress(uri.address);
        html += row("Address format", esc(addrInfo.type), addrInfo.ok ? "good" : "warn");
        if (uri.params.amount != null) html += row("Amount", esc(uri.params.amount) + " BTC", "");
        if (uri.params.label != null) html += row("Label", esc(uri.params.label), "");
        if (uri.params.message != null) html += row("Message", esc(uri.params.message), "");
        Object.keys(uri.params).forEach(function (k) {
          if (["amount","label","message"].indexOf(k) === -1) {
            html += row("Param: " + k, esc(uri.params[k]), "");
          }
        });
        if (addrInfo.notes.length) html += row("Notes", esc(addrInfo.notes.join(" ")), "warn");
      }
    } else if (/^[48][0-9AB]/.test(raw) && raw.length >= 90) {
      var x = inspectXmrAddress(raw);
      html += row("Type", esc(x.type), x.ok ? "good" : "warn");
      html += row("Length", esc(String(raw.length)) + " characters", "");
      if (x.notes.length) html += row("Notes", esc(x.notes.join(" ")), "warn");
    } else {
      var b = inspectBtcAddress(raw);
      html += row("Type", esc(b.type), b.ok ? "good" : "warn");
      html += row("Length", esc(String(raw.length)) + " characters", "");
      if (raw !== raw.trim()) html += row("Whitespace", "Input has leading/trailing whitespace.", "warn");
      if (b.notes.length) html += row("Notes", esc(b.notes.join(" ")), "warn");
      // also mention if it could be XMR-like
      if (!b.ok && /^[48]/.test(raw)) {
        var x2 = inspectXmrAddress(raw);
        if (x2.notes.length || x2.ok) html += row("Monero check", esc(x2.type + (x2.notes.length ? " — " + x2.notes.join(" ") : "")), x2.ok ? "good" : "warn");
      }
    }

    html += '</div>';
    out.innerHTML = html;
  }

  input.addEventListener("input", render);
  render();
})();
