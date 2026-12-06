(function () {
  "use strict";

  var input = document.getElementById("w-search");
  var out = document.getElementById("w-result");

  function esc(s) {
    return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
  }

  function render() {
    var q = (input.value || "").trim().toLowerCase();
    if (!q) {
      out.innerHTML = '<p class="muted small" style="margin:0;">Type to search. Example: <span class="mono">aban</span> or <span class="mono">#1</span>.</p>';
      return;
    }

    // number lookup
    var numMatch = q.match(/^#?(\d{1,4})$/);
    if (numMatch) {
      var n = parseInt(numMatch[1], 10);
      if (n >= 1 && n <= 2048) {
        var word = BIP39_WORDS[n - 1];
        out.innerHTML =
          '<div style="font-size:14px; line-height:1.8;">' +
          '<div><strong>#' + n + '</strong> = <span class="mono" style="font-size:16px;">' + esc(word) + '</span></div>' +
          '<div class="muted small">binary index: ' + (n - 1) + ' (' + (n - 1).toString(2).padStart(11, "0") + ')</div>' +
          '</div>';
        return;
      } else {
        out.innerHTML = '<p class="muted small" style="margin:0;">Number out of range. BIP39 words are 1–2048.</p>';
        return;
      }
    }

    // word search
    var matches = [];
    for (var i = 0; i < BIP39_WORDS.length; i++) {
      var w = BIP39_WORDS[i];
      if (w.indexOf(q) === 0) matches.push({ word: w, index: i, rank: 0 });
      else if (w.indexOf(q) > 0) matches.push({ word: w, index: i, rank: 1 });
    }
    matches.sort(function (a, b) { return a.rank - b.rank || a.index - b.index; });

    if (matches.length === 0) {
      out.innerHTML = '<p class="muted small" style="margin:0;">No matches.</p>';
      return;
    }

    var shown = matches.slice(0, 60);
    var html = '<div class="muted small" style="margin-bottom:8px;">' + matches.length + ' match' + (matches.length === 1 ? '' : 'es') + (matches.length > shown.length ? ' (showing first ' + shown.length + ')' : '') + '</div>';
    html += '<div style="display:flex; flex-wrap:wrap; gap:8px;">';
    shown.forEach(function (m) {
      html += '<span class="chip chip-ok"><span class="chip-num">#' + (m.index + 1) + '</span><span class="chip-word">' + esc(m.word) + '</span></span>';
    });
    html += '</div>';
    out.innerHTML = html;
  }

  input.addEventListener("input", render);
  render();
})();
