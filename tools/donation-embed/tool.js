(function () {
  "use strict";

  var els = {
    title: document.getElementById("w-title"),
    message: document.getElementById("w-message"),
    btc: document.getElementById("w-btc"),
    xmr: document.getElementById("w-xmr"),
    accent: document.getElementById("w-accent"),
    bg: document.getElementById("w-bg"),
    border: document.getElementById("w-border"),
    radius: document.getElementById("w-radius"),
    width: document.getElementById("w-width"),
    font: document.getElementById("w-font"),
    preview: document.getElementById("preview-area"),
    code: document.getElementById("embed-code"),
    status: document.getElementById("w-status"),
    refresh: document.getElementById("btn-refresh"),
    copy: document.getElementById("btn-copy-embed")
  };

  function esc(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function sanitizeColor(v, fallback) {
    v = (v || "").trim();
    if (/^#[0-9a-fA-F]{3,8}$/.test(v)) return v;
    if (/^[a-zA-Z]{2,20}$/.test(v)) return v;
    return fallback;
  }

  function fontStack(kind) {
    if (kind === "serif") return "Georgia, 'Times New Roman', serif";
    if (kind === "mono") return "'SFMono-Regular', Consolas, 'Liberation Mono', monospace";
    return "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";
  }

  function clamp(n, min, max) { return Math.max(min, Math.min(max, n)); }

  function buildSnippet() {
    var title = (els.title.value || "").trim() || "Support my work";
    var message = (els.message.value || "").trim();
    var btc = (els.btc.value || "").trim();
    var xmr = (els.xmr.value || "").trim();
    var accent = sanitizeColor(els.accent.value, "#3f6a4a");
    var bg = sanitizeColor(els.bg.value, "#fbf8f1");
    var border = sanitizeColor(els.border.value, "#d8d1c2");
    var radius = clamp(parseInt(els.radius.value, 10) || 0, 0, 40);
    var width = clamp(parseInt(els.width.value, 10) || 420, 200, 900);
    var font = fontStack(els.font.value);

    var hasBtc = !!btc;
    var hasXmr = !!xmr;
    if (!hasBtc && !hasXmr) {
      // show placeholders in preview only? no, just show note
    }

    var addrBlock = "";
    if (hasBtc) {
      addrBlock +=
        '    <div style="margin-top:10px;">\n' +
        '      <div style="font-size:12px;font-weight:700;color:#b06a2c;margin-bottom:4px;font-family:\'SFMono-Regular\',Consolas,monospace;">BTC</div>\n' +
        '      <div style="display:flex;gap:8px;align-items:flex-start;flex-wrap:wrap;">\n' +
        '        <code style="font-size:12px;line-height:1.5;word-break:break-all;background:#efe9dc;padding:6px 8px;border:1px solid #e0d8c8;flex:1 1 180px;color:#444;">' + esc(btc) + '</code>\n' +
        '        <button type="button" data-coin-copy style="padding:6px 10px;border:1px solid #ccc3b1;background:#f7f3ea;color:#555;font-size:12px;cursor:pointer;font-family:' + esc(font) + ';" data-copy-text="' + esc(btc) + '">copy</button>\n' +
        '      </div>\n' +
        '    </div>\n';
    }
    if (hasXmr) {
      addrBlock +=
        '    <div style="margin-top:10px;">\n' +
        '      <div style="font-size:12px;font-weight:700;color:#6f6a65;margin-bottom:4px;font-family:\'SFMono-Regular\',Consolas,monospace;">XMR</div>\n' +
        '      <div style="display:flex;gap:8px;align-items:flex-start;flex-wrap:wrap;">\n' +
        '        <code style="font-size:12px;line-height:1.5;word-break:break-all;background:#efe9dc;padding:6px 8px;border:1px solid #e0d8c8;flex:1 1 180px;color:#444;">' + esc(xmr) + '</code>\n' +
        '        <button type="button" data-coin-copy style="padding:6px 10px;border:1px solid #ccc3b1;background:#f7f3ea;color:#555;font-size:12px;cursor:pointer;font-family:' + esc(font) + ';" data-copy-text="' + esc(xmr) + '">copy</button>\n' +
        '      </div>\n' +
        '    </div>\n';
    }

    if (!hasBtc && !hasXmr) {
      addrBlock = '    <p style="margin:10px 0 0;font-size:13px;color:#777;">Add a BTC or XMR address to show it here.</p>\n';
    }

    var html =
      '<div style="max-width:' + width + 'px;padding:16px 18px;border:1px solid ' + esc(border) + ';background:' + esc(bg) + ';color:#2b2925;font-family:' + esc(font) + ';font-size:14px;line-height:1.5;border-radius:' + radius + 'px;">\n' +
      '  <div style="font-size:18px;font-weight:700;color:' + esc(accent) + ';margin:0 0 6px;font-family:Georgia,\'Times New Roman\',serif;">' + esc(title) + '</div>\n' +
      (message ? '  <p style="margin:0 0 4px;color:#5f5a52;font-size:14px;">' + esc(message) + '</p>\n' : '') +
      addrBlock +
      '</div>\n' +
      '<script>\n' +
      '(function(){\n' +
      '  document.addEventListener("click", function(e){\n' +
      '    var btn = e.target.closest("[data-coin-copy]");\n' +
      '    if(!btn) return;\n' +
      '    var text = btn.getAttribute("data-copy-text") || "";\n' +
      '    if(navigator.clipboard && navigator.clipboard.writeText){\n' +
      '      navigator.clipboard.writeText(text).then(function(){ btn.textContent="copied"; setTimeout(function(){ btn.textContent="copy"; },1200); });\n' +
      '    } else {\n' +
      '      var ta=document.createElement("textarea"); ta.value=text; ta.style.position="fixed"; ta.style.left="-9999px"; document.body.appendChild(ta); ta.select(); try{ document.execCommand("copy"); btn.textContent="copied"; }catch(err){ btn.textContent="nope"; } document.body.removeChild(ta); setTimeout(function(){ btn.textContent="copy"; },1200);\n' +
      '    }\n' +
      '  });\n' +
      '})();\n' +
      '<\/script>';

    return html;
  }

  function render() {
    var snippet = buildSnippet();
    els.preview.innerHTML = snippet;
    // Make the copy buttons work in preview (scripts inserted via innerHTML don't run).
    els.preview.querySelectorAll("[data-coin-copy]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var text = btn.getAttribute("data-copy-text") || "";
        copyText(text, btn);
      });
    });
    els.code.value = snippet;
    els.status.textContent = "preview updated.";
  }

  function copyText(text, btn) {
    var original = btn.textContent;
    function done(msg) { btn.textContent = msg; setTimeout(function(){ btn.textContent = original; }, 1200); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function(){ done("copied"); }).catch(function(){ fallback(); });
    } else {
      fallback();
    }
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text; ta.style.position = "fixed"; ta.style.left = "-9999px";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); done("copied"); } catch (e) { done("nope"); }
      document.body.removeChild(ta);
    }
  }

  function copyEmbed() {
    var text = els.code.value;
    if (!text) return;
    navigator.clipboard.writeText(text).then(function () {
      els.status.textContent = "embed code copied.";
    }).catch(function () {
      els.code.select();
      try { document.execCommand("copy"); els.status.textContent = "embed code copied."; }
      catch (e) { els.status.textContent = "couldn't copy automatically — select and copy it manually."; }
    });
  }

  els.refresh.addEventListener("click", render);
  els.copy.addEventListener("click", copyEmbed);

  var t = null;
  function schedule() { clearTimeout(t); t = setTimeout(render, 200); }
  ["title","message","btc","xmr","accent","bg","border","radius","width","font"].forEach(function (k) {
    els[k].addEventListener("input", schedule);
    els[k].addEventListener("change", schedule);
  });

  render();
})();
