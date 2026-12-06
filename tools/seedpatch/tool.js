/* SeedPatch - BIP39 seed phrase checker & last-word finder
 *
 * Runs entirely in your browser. No network calls.
 * The wordlist lives in wordlist.js (BIP39 English).
 *
 * What this does:
 *   - validates each word against the BIP39 English list
 *   - verifies the checksum on a complete phrase
 *   - if the last word is missing, finds every valid last word
 *
 * What this does NOT do:
 *   - generate seeds
 *   - derive keys/addresses
 *   - send anything anywhere
 */

(function () {
  "use strict";

  // ---------- DOM ----------
  const mnemonicEl = document.getElementById("mnemonic");
  const wordCountEl = document.getElementById("word-count");
  const btnCheck = document.getElementById("btn-check");
  const btnClear = document.getElementById("btn-clear");
  const btnDownload = document.getElementById("btn-download");
  const downloadNote = document.getElementById("download-note");
  const showWordsEl = document.getElementById("show-words");
  const statusEl = document.getElementById("status");
  const statusTextEl = document.getElementById("status-text");
  const wordChipsEl = document.getElementById("word-chips");
  const detailsEl = document.getElementById("details");
  const wordSummaryEl = document.getElementById("word-summary");
  const lastwordPanel = document.getElementById("lastword-panel");
  const lastwordListEl = document.getElementById("lastword-list");
  const lastwordNoteEl = document.getElementById("lastword-note");
  const lastwordExplainEl = document.getElementById("lastword-explain");
  const lastwordFootnoteEl = document.getElementById("lastword-footnote");

  // ---------- Utilities ----------
  function normalizeInput(raw) {
    // Split on whitespace, trim, lowercase. Ignore empty tokens.
    return raw
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter(function (w) { return w.length > 0; });
  }

  function setStatus(kind, message) {
    statusEl.className = "status status-" + kind;
    statusTextEl.textContent = message;
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function plural(n, word) {
    return n + " " + word + (n === 1 ? "" : "s");
  }

  // ---------- SHA-256 (pure JS, small, no dependencies) ----------
  // Operates on a Uint8Array and returns a Uint8Array(32).
  function sha256(bytes) {
    var K = new Uint32Array([
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    ]);

    function rotr(n, x) { return (x >>> n) | (x << (32 - n)); }

    // Pre-processing: padding
    var bitLen = bytes.length * 8;
    // message + 1 bit + padding + 64-bit length, padded to 512-bit block
    var paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
    var buf = new Uint8Array(paddedLen);
    buf.set(bytes);
    buf[bytes.length] = 0x80;
    // Length in bits as 64-bit big-endian (we only need the lower 32 bits for our sizes)
    var view = new DataView(buf.buffer);
    view.setUint32(paddedLen - 4, bitLen, false); // big-endian lower 32 bits
    // (upper 32 bits stay 0; our inputs are tiny)

    // Initial hash values
    var h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
    var h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;

    var w = new Uint32Array(64);

    for (var offset = 0; offset < paddedLen; offset += 64) {
      for (var i = 0; i < 16; i++) {
        w[i] = view.getUint32(offset + i * 4, false);
      }
      for (var i = 16; i < 64; i++) {
        var s0 = rotr(7, w[i - 15]) ^ rotr(18, w[i - 15]) ^ (w[i - 15] >>> 3);
        var s1 = rotr(17, w[i - 2]) ^ rotr(19, w[i - 2]) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }

      var a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
      for (var i = 0; i < 64; i++) {
        var S1 = rotr(6, e) ^ rotr(11, e) ^ rotr(25, e);
        var ch = (e & f) ^ (~e & g);
        var temp1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
        var S0 = rotr(2, a) ^ rotr(13, a) ^ rotr(22, a);
        var maj = (a & b) ^ (a & c) ^ (b & c);
        var temp2 = (S0 + maj) >>> 0;

        h = g;
        g = f;
        f = e;
        e = (d + temp1) >>> 0;
        d = c;
        c = b;
        b = a;
        a = (temp1 + temp2) >>> 0;
      }

      h0 = (h0 + a) >>> 0;
      h1 = (h1 + b) >>> 0;
      h2 = (h2 + c) >>> 0;
      h3 = (h3 + d) >>> 0;
      h4 = (h4 + e) >>> 0;
      h5 = (h5 + f) >>> 0;
      h6 = (h6 + g) >>> 0;
      h7 = (h7 + h) >>> 0;
    }

    var out = new Uint8Array(32);
    var outView = new DataView(out.buffer);
    outView.setUint32(0, h0, false);
    outView.setUint32(4, h1, false);
    outView.setUint32(8, h2, false);
    outView.setUint32(12, h3, false);
    outView.setUint32(16, h4, false);
    outView.setUint32(20, h5, false);
    outView.setUint32(24, h6, false);
    outView.setUint32(28, h7, false);
    return out;
  }

  // ---------- Bit helpers ----------
  function bytesToBits(bytes) {
    var bits = [];
    for (var i = 0; i < bytes.length; i++) {
      for (var j = 7; j >= 0; j--) {
        bits.push((bytes[i] >> j) & 1);
      }
    }
    return bits;
  }

  function bitsToBytes(bits) {
    var byteLen = Math.ceil(bits.length / 8);
    var out = new Uint8Array(byteLen);
    for (var i = 0; i < bits.length; i++) {
      if (bits[i]) {
        out[i >> 3] |= 1 << (7 - (i % 8));
      }
    }
    return out;
  }

  function bitsToHex(bits) {
    var bytes = bitsToBytes(bits);
    var hex = "";
    for (var i = 0; i < bytes.length; i++) {
      var h = bytes[i].toString(16);
      if (h.length < 2) h = "0" + h;
      hex += h;
    }
    return hex;
  }

  function indicesToBits(indices) {
    var bits = [];
    for (var i = 0; i < indices.length; i++) {
      var val = indices[i];
      for (var b = 10; b >= 0; b--) {
        bits.push((val >> b) & 1);
      }
    }
    return bits;
  }

  function bitsToIndices(bits) {
    var indices = [];
    for (var i = 0; i + 11 <= bits.length; i += 11) {
      var val = 0;
      for (var j = 0; j < 11; j++) {
        val = (val << 1) | bits[i + j];
      }
      indices.push(val);
    }
    return indices;
  }

  function sliceBits(bits, start, end) {
    return bits.slice(start, end);
  }

  function concatBits(a, b) {
    return a.concat(b);
  }

  function intToBits(value, length) {
    var bits = [];
    for (var i = length - 1; i >= 0; i--) {
      bits.push((value >> i) & 1);
    }
    return bits;
  }

  // ---------- BIP39 logic ----------
  var VALID_WORD_COUNTS = [12, 15, 18, 21, 24];

  function getEntCs(totalWords) {
    // ENT = totalWords * 32 / 3; CS = ENT / 32 = totalWords / 3
    var ent = (totalWords * 32) / 3;
    var cs = totalWords / 3;
    return { ent: ent, cs: cs, totalBits: ent + cs };
  }

  function computeChecksumBits(entropyBytes, csLen) {
    var hash = sha256(entropyBytes);
    var hashBits = bytesToBits(hash);
    return hashBits.slice(0, csLen);
  }

  function bitsEqual(a, b) {
    if (a.length !== b.length) return false;
    for (var i = 0; i < a.length; i++) {
      if (a[i] !== b[i]) return false;
    }
    return true;
  }

  function validateMnemonic(words) {
    // words: array of lowercase strings
    var indices = [];
    var unknown = [];
    for (var i = 0; i < words.length; i++) {
      var w = words[i];
      if (Object.prototype.hasOwnProperty.call(BIP39_INDEX, w)) {
        indices.push(BIP39_INDEX[w]);
      } else {
        indices.push(-1);
        unknown.push({ position: i + 1, word: w, suggestions: suggestWords(w) });
      }
    }

    var totalWords = words.length;
    var validCount = VALID_WORD_COUNTS.indexOf(totalWords) !== -1;

    var result = {
      words: words,
      indices: indices,
      unknown: unknown,
      totalWords: totalWords,
      validCount: validCount,
      checksumOk: false,
      ent: 0,
      cs: 0
    };

    if (!validCount || unknown.length > 0) {
      return result;
    }

    var meta = getEntCs(totalWords);
    result.ent = meta.ent;
    result.cs = meta.cs;

    var bits = indicesToBits(indices);
    var entropyBits = sliceBits(bits, 0, meta.ent);
    var checksumBits = sliceBits(bits, meta.ent, meta.ent + meta.cs);
    var entropyBytes = bitsToBytes(entropyBits);
    var expectedChecksum = computeChecksumBits(entropyBytes, meta.cs);

    result.entropyBits = entropyBits;
    result.checksumBits = checksumBits;
    result.expectedChecksum = expectedChecksum;
    result.entropyHex = bitsToHex(entropyBits);
    result.checksumOk = bitsEqual(checksumBits, expectedChecksum);

    return result;
  }

  function findLastWords(prefixWords, totalWords) {
    // prefixWords: array of (totalWords-1) known valid words
    // returns array of { index, word } that make a valid checksum
    var meta = getEntCs(totalWords);
    var prefixIndices = [];
    for (var i = 0; i < prefixWords.length; i++) {
      var idx = BIP39_INDEX[prefixWords[i]];
      if (idx === undefined) return { error: "Unknown word in prefix.", matches: [] };
      prefixIndices.push(idx);
    }

    var prefixBits = indicesToBits(prefixIndices); // (totalWords-1)*11 bits
    // prefixBits covers the first (N-1)*11 bits of the mnemonic.
    // The full mnemonic is ENT entropy bits + CS checksum bits.
    // So the last word contributes (ENT - prefixBits.length) entropy bits + CS checksum bits.
    var unknownEntropyBits = meta.ent - prefixBits.length;
    if (unknownEntropyBits < 0 || unknownEntropyBits > 11) {
      return { error: "Unexpected bit layout.", matches: [] };
    }

    var matches = [];
    var totalCandidates = 1 << unknownEntropyBits; // 2^unknownEntropyBits
    for (var x = 0; x < totalCandidates; x++) {
      var tailEntropyBits = intToBits(x, unknownEntropyBits);
      // Full entropy = known prefix bits + the unknown tail entropy bits
      var entropyBits = concatBits(prefixBits, tailEntropyBits); // length = ENT
      var entropyBytes = bitsToBytes(entropyBits);
      var checksum = computeChecksumBits(entropyBytes, meta.cs); // CS bits
      // Last word = remaining entropy bits + checksum bits
      var lastWordBits = concatBits(tailEntropyBits, checksum);
      var lastIndex = bitsToIndices(lastWordBits)[0];
      matches.push({ index: lastIndex, word: BIP39_WORDS[lastIndex] });
    }

    // Sort by index for a stable, scannable list
    matches.sort(function (a, b) { return a.index - b.index; });

    return {
      matches: matches,
      ent: meta.ent,
      cs: meta.cs,
      unknownEntropyBits: unknownEntropyBits,
      totalCandidates: totalCandidates
    };
  }

  function suggestWords(input) {
    if (!input || input.length < 2) return [];
    var out = [];
    // prefix matches first
    for (var i = 0; i < BIP39_WORDS.length; i++) {
      if (BIP39_WORDS[i].indexOf(input) === 0) {
        out.push(BIP39_WORDS[i]);
        if (out.length >= 5) return out;
      }
    }
    // if few prefix matches, also try contains
    if (out.length < 3) {
      for (var i = 0; i < BIP39_WORDS.length; i++) {
        if (BIP39_WORDS[i].indexOf(input) > 0 && out.indexOf(BIP39_WORDS[i]) === -1) {
          out.push(BIP39_WORDS[i]);
          if (out.length >= 5) return out;
        }
      }
    }
    return out;
  }

  // ---------- Rendering ----------
  function renderWordChips(words, unknownPositions, missingCount, expectedTotal) {
    // unknownPositions: Set of 1-based positions that are invalid
    var html = "";
    for (var i = 0; i < words.length; i++) {
      var pos = i + 1;
      var w = words[i];
      var isBad = unknownPositions.has(pos);
      var cls = isBad ? "chip chip-bad" : "chip chip-ok";
      var label = escapeHtml(w);
      if (showWordsEl.checked) {
        label = "&#8226;&#8226;&#8226;&#8226;&#8226;";
      }
      html += '<span class="' + cls + '">' +
        '<span class="chip-num">' + pos + '</span>' +
        '<span class="chip-word">' + label + '</span>' +
        '</span>';
    }
    // show missing slots
    for (var m = 0; m < missingCount; m++) {
      var pos = words.length + m + 1;
      html += '<span class="chip chip-missing">' +
        '<span class="chip-num">' + pos + '</span>' +
        '<span class="chip-word">(missing)</span>' +
        '</span>';
    }
    wordChipsEl.innerHTML = html;
  }

  function renderDetails(result) {
    if (!result) {
      detailsEl.innerHTML = '<p class="muted">Nothing to show yet. Enter a seed phrase above.</p>';
      return;
    }

    var rows = [];
    rows.push({ label: "Words entered", value: String(result.totalWords), cls: "" });

    if (result.ent > 0) {
      rows.push({ label: "Expected format", value: result.totalWords + " words (" + result.ent + "-bit entropy + " + result.cs + "-bit checksum)", cls: "" });
    }

    if (result.unknown.length > 0) {
      var badList = result.unknown.map(function (u) {
        var s = "word #" + u.position + " \"" + escapeHtml(u.word) + "\"";
        if (u.suggestions.length > 0) {
          s += " (maybe: " + u.suggestions.map(escapeHtml).join(", ") + "?)";
        }
        return s;
      }).join("<br>");
      rows.push({ label: "Not in wordlist", value: badList, cls: "bad", raw: true });
    }

    if (result.checksumBits && result.expectedChecksum) {
      rows.push({ label: "Checksum (from phrase)", value: result.checksumBits.join(""), cls: "" });
      rows.push({ label: "Checksum (expected)", value: result.expectedChecksum.join(""), cls: "" });
      rows.push({
        label: "Checksum match",
        value: result.checksumOk ? "Yes. This is a valid BIP39 phrase." : "No. The checksum does not match.",
        cls: result.checksumOk ? "good" : "bad"
      });
      if (result.entropyHex) {
        rows.push({ label: "Entropy (hex)", value: result.entropyHex, cls: "" });
      }
    }

    var html = '<div class="detail-grid">';
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      html += '<div class="detail-label">' + escapeHtml(r.label) + '</div>';
      var valCls = "detail-value" + (r.cls ? " " + r.cls : "");
      if (r.raw) {
        html += '<div class="' + valCls + '">' + r.value + '</div>';
      } else {
        html += '<div class="' + valCls + '">' + escapeHtml(r.value) + '</div>';
      }
    }
    html += '</div>';

    if (result.checksumOk) {
      html += '<p class="muted small" style="margin-top:12px;">Note: "valid BIP39 phrase" means the words and checksum are well-formed. It does not mean this phrase controls any funds, and it does not check a passphrase ("25th word").</p>';
    }

    detailsEl.innerHTML = html;
  }

  function clearLastWordPanel() {
    lastwordPanel.style.display = "none";
    lastwordListEl.innerHTML = "";
    lastwordNoteEl.textContent = "";
    lastwordExplainEl.textContent = "";
    lastwordFootnoteEl.textContent = "";
  }

  function renderLastWords(prefixWords, totalWords) {
    var info = findLastWords(prefixWords, totalWords);
    if (info.error) {
      lastwordPanel.style.display = "block";
      lastwordNoteEl.textContent = "";
      lastwordExplainEl.textContent = info.error;
      lastwordListEl.innerHTML = "";
      lastwordFootnoteEl.textContent = "";
      return;
    }

    lastwordPanel.style.display = "block";
    lastwordNoteEl.textContent = plural(info.matches.length, "valid word");

    var missingCount = totalWords - prefixWords.length;
    lastwordExplainEl.textContent =
      "You entered " + prefixWords.length + " of " + totalWords + " words. " +
      "For a " + totalWords + "-word phrase (" + info.ent + "-bit entropy + " + info.cs + "-bit checksum), " +
      "the last word carries " + info.unknownEntropyBits + " bit(s) of entropy and " + info.cs + " bit(s) of checksum. " +
      "That leaves " + info.matches.length + " valid possibilities out of 2048. " +
      "Click one to fill it in.";

    // Filter input (useful when 128 options)
    var filterId = "lastword-filter";
    var html = '<div class="lastword-filter-row">' +
      '<label class="inline-label" for="' + filterId + '">filter:</label>' +
      '<input id="' + filterId + '" class="filter-input" type="text" placeholder="type to narrow..." autocomplete="off" spellcheck="false">' +
      '<span class="muted small" id="lastword-count"></span>' +
      '</div>' +
      '<div id="lastword-items" class="lastword-list"></div>';

    lastwordListEl.innerHTML = html;

    var itemsEl = document.getElementById("lastword-items");
    var filterEl = document.getElementById(filterId);
    var countEl = document.getElementById("lastword-count");

    function drawList(filter) {
      var f = (filter || "").toLowerCase().trim();
      var shown = 0;
      var out = "";
      for (var i = 0; i < info.matches.length; i++) {
        var m = info.matches[i];
        if (f && m.word.indexOf(f) === -1 && String(m.index).indexOf(f) === -1) continue;
        shown++;
        var displayWord = showWordsEl.checked ? "&#8226;&#8226;&#8226;&#8226;&#8226;" : escapeHtml(m.word);
        var title = showWordsEl.checked ? "Use this word as the last word" : 'Use "' + escapeHtml(m.word) + '" as the last word';
        out += '<button type="button" class="lastword-item" data-word="' + escapeHtml(m.word) + '" title="' + title + '">' +
          '<span class="lastword-idx">#' + m.index + '</span>' +
          '<span class="lastword-word">' + displayWord + '</span>' +
          '</button>';
      }
      itemsEl.innerHTML = out || '<p class="muted">No matches for that filter.</p>';
      countEl.textContent = shown === info.matches.length ? "" : ("showing " + shown + " of " + info.matches.length);
    }

    drawList("");

    filterEl.addEventListener("input", function () {
      drawList(filterEl.value);
    });

    itemsEl.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-word]");
      if (!btn) return;
      var word = btn.getAttribute("data-word");
      applyLastWord(word);
    });

    lastwordFootnoteEl.textContent =
      "These are the only words that produce a valid checksum for your " + prefixWords.length + " words. " +
      "If your real last word isn't here, one of the earlier words may be wrong or in the wrong order.";
  }

  function applyLastWord(word) {
    var words = normalizeInput(mnemonicEl.value);
    // If we are in "missing last word" mode, append; if the phrase is already full, replace last.
    var target = getTargetCount(words);
    if (words.length === target - 1) {
      words.push(word);
    } else if (words.length === target) {
      words[words.length - 1] = word;
    } else {
      words.push(word);
    }
    mnemonicEl.value = words.join(" ");
    runCheck();
    // scroll status into view gently
    statusEl.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  function getTargetCount(words) {
    var sel = wordCountEl.value;
    if (sel !== "auto") {
      return parseInt(sel, 10);
    }
    // auto-detect: if count is one less than a valid count, assume that valid count
    var n = words.length;
    for (var i = 0; i < VALID_WORD_COUNTS.length; i++) {
      if (n === VALID_WORD_COUNTS[i] || n === VALID_WORD_COUNTS[i] - 1) {
        return VALID_WORD_COUNTS[i];
      }
    }
    // if it's already a valid count, use it
    if (VALID_WORD_COUNTS.indexOf(n) !== -1) return n;
    // default: round up to nearest valid count
    for (var i = 0; i < VALID_WORD_COUNTS.length; i++) {
      if (n < VALID_WORD_COUNTS[i]) return VALID_WORD_COUNTS[i];
    }
    return 24;
  }

  // ---------- Main check ----------
  function runCheck() {
    var raw = mnemonicEl.value;
    var words = normalizeInput(raw);

    clearLastWordPanel();

    if (words.length === 0) {
      wordChipsEl.innerHTML = "";
      wordSummaryEl.textContent = "";
      renderDetails(null);
      setStatus("idle", "Waiting for a seed phrase.");
      return;
    }

    var target = getTargetCount(words);
    wordSummaryEl.textContent = words.length + " / " + target + " words";

    // Check each word
    var unknownPositions = new Set();
    var unknownList = [];
    for (var i = 0; i < words.length; i++) {
      if (!Object.prototype.hasOwnProperty.call(BIP39_INDEX, words[i])) {
        unknownPositions.add(i + 1);
        unknownList.push({ position: i + 1, word: words[i], suggestions: suggestWords(words[i]) });
      }
    }

    // Determine mode
    var isComplete = words.length === target;
    var isMissingOne = words.length === target - 1;
    var isMissingSome = words.length < target - 1;

    // Render chips (include missing slots when close)
    var missingSlots = 0;
    if (isMissingOne) missingSlots = 1;
    else if (isMissingSome && target - words.length <= 3) missingSlots = target - words.length;
    renderWordChips(words, unknownPositions, missingSlots, target);

    // If there are unknown words, report them first
    if (unknownList.length > 0) {
      var result = {
        words: words,
        totalWords: words.length,
        unknown: unknownList,
        ent: 0,
        cs: 0
      };
      // still show ent/cs if target is known
      if (VALID_WORD_COUNTS.indexOf(target) !== -1) {
        var meta = getEntCs(target);
        result.ent = meta.ent;
        result.cs = meta.cs;
      }
      renderDetails(result);
      setStatus("bad", "Found " + plural(unknownList.length, "word") + " not in the BIP39 English wordlist. Check the spelling.");
      // If exactly missing last word but earlier words have typos, don't compute last-word candidates
      return;
    }

    // All words are valid BIP39 words.
    if (isComplete) {
      var result = validateMnemonic(words);
      renderDetails(result);
      if (result.checksumOk) {
        setStatus("good", "Valid BIP39 phrase. The checksum matches.");
      } else {
        setStatus("bad", "Checksum mismatch. The words are all real BIP39 words, but this combination is not valid. A word may be wrong, out of order, or the last word is off.");
        // Helpful extra: if they have a full phrase with bad checksum, also offer last-word suggestions
        // by treating the first N-1 as prefix.
        var prefix = words.slice(0, words.length - 1);
        renderLastWords(prefix, target);
        // tweak the note
        lastwordExplainEl.textContent =
          "Your " + target + " words don't pass the checksum. If the first " + (target - 1) + " words are correct and only the last one is wrong, " +
          "pick one of these valid last words instead. (If an earlier word is wrong, this won't help.)";
      }
      return;
    }

    if (isMissingOne) {
      // Show partial details
      var meta = getEntCs(target);
      var partialResult = {
        words: words,
        totalWords: words.length,
        unknown: [],
        ent: meta.ent,
        cs: meta.cs
      };
      renderDetails(partialResult);
      setStatus("warn", "Missing the last word. Here are the valid options based on your first " + words.length + " words.");
      renderLastWords(words, target);
      return;
    }

    if (isMissingSome) {
      var meta2 = VALID_WORD_COUNTS.indexOf(target) !== -1 ? getEntCs(target) : null;
      var partialResult2 = {
        words: words,
        totalWords: words.length,
        unknown: [],
        ent: meta2 ? meta2.ent : 0,
        cs: meta2 ? meta2.cs : 0
      };
      renderDetails(partialResult2);
      var diff = target - words.length;
      setStatus("warn", "You have " + words.length + " words so far. " + plural(diff, "more word") + " needed for a " + target + "-word phrase. (This tool can only auto-solve the last word.)");
      return;
    }

    // More words than target or weird count
    if (words.length > target) {
      // Maybe they picked a smaller target; handle gracefully
      var valid = VALID_WORD_COUNTS.indexOf(words.length) !== -1;
      if (valid) {
        // treat as complete with auto-detected count
        var result2 = validateMnemonic(words);
        renderWordChips(words, unknownPositions, 0, words.length);
        wordSummaryEl.textContent = words.length + " / " + words.length + " words";
        renderDetails(result2);
        if (result2.checksumOk) {
          setStatus("good", "Valid BIP39 phrase. The checksum matches.");
        } else {
          setStatus("bad", "Checksum mismatch. The words are real BIP39 words, but the combination is not valid.");
          var prefix2 = words.slice(0, words.length - 1);
          renderLastWords(prefix2, words.length);
          lastwordExplainEl.textContent =
            "Your " + words.length + " words don't pass the checksum. If the first " + (words.length - 1) + " are correct, here are valid last words.";
        }
        return;
      }
      var partialResult3 = {
        words: words,
        totalWords: words.length,
        unknown: [],
        ent: 0,
        cs: 0
      };
      renderDetails(partialResult3);
      setStatus("warn", "You entered " + words.length + " words. BIP39 phrases are 12, 15, 18, 21, or 24 words long.");
      return;
    }
  }

  // ---------- Hide/show words ----------
  function applyWordVisibility() {
    // For the textarea: use -webkit-text-security when hiding.
    // Also add a class for a fallback visual mask.
    if (showWordsEl.checked) {
      mnemonicEl.style.webkitTextSecurity = "disc";
      mnemonicEl.style.textSecurity = "disc"; // non-standard fallback
      mnemonicEl.classList.add("masked");
    } else {
      mnemonicEl.style.webkitTextSecurity = "";
      mnemonicEl.style.textSecurity = "";
      mnemonicEl.classList.remove("masked");
    }
    // re-render chips/lastword list if they exist so they respect the toggle
    if (normalizeInput(mnemonicEl.value).length > 0) {
      // re-run check to refresh masked display in chips/list
      // but avoid stealing focus in annoying ways
      runCheck();
    }
  }

  // ---------- Download (bundle into a single offline HTML) ----------
  async function downloadOffline() {
    downloadNote.textContent = "preparing...";
    try {
      // Inline the CSS and JS into a single self-contained HTML file.
      var cssText = await fetchText("../../style.css");
      var wordlistText = await fetchText("wordlist.js");
      var appText = await fetchText("tool.js");

      var standalone = "<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n" +
        '  <meta charset="UTF-8">\n' +
        '  <meta name="viewport" content="width=device-width, initial-scale=1.0">\n' +
        "  <title>SeedPatch - BIP39 seed phrase checker &amp; last-word finder</title>\n" +
        '  <meta name="description" content="A small offline tool to check a BIP39 Bitcoin seed phrase and find valid last words. Runs entirely in your browser.">\n' +
        "  <style>\n" + cssText + "\n  </style>\n" +
        "</head>\n<body>\n";

      // Grab the body content from the live DOM but strip the external script tags.
      var bodyContent = document.body.innerHTML;
      bodyContent = bodyContent.replace(/<script\s+src="wordlist\.js"><\/script>/i, "");
      bodyContent = bodyContent.replace(/<script\s+src="tool\.js"><\/script>/i, "");

      standalone += bodyContent + "\n";
      standalone += "  <script>\n" + wordlistText + "\n  </script>\n";
      standalone += "  <script>\n" + appText + "\n  </script>\n";
      standalone += "</body>\n</html>";

      triggerDownload(standalone, "seedpatch-offline.html");
      downloadNote.textContent = "downloaded. open that file on an offline computer for real use.";
    } catch (err) {
      // Fallback: if we're already running as a standalone/inlined file, save the page as-is.
      try {
        var page = "<!DOCTYPE html>\n" + document.documentElement.outerHTML;
        if (!/src="(wordlist\.js|tool\.js|app\.js)"/i.test(page)) {
          triggerDownload(page, "seedpatch-offline.html");
          downloadNote.textContent = "downloaded this page as a single file.";
          return;
        }
      } catch (e2) {
        // ignore
      }
      downloadNote.textContent = "couldn't bundle automatically. copy the whole coin-tools folder to your offline machine.";
      console.error(err);
    }
  }

  function triggerDownload(content, filename) {
    var blob = new Blob([content], { type: "text/html;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  async function fetchText(path) {
    var res = await fetch(path, { cache: "no-store" });
    if (!res.ok) throw new Error("Failed to fetch " + path);
    return await res.text();
  }

  // ---------- Copy buttons ----------
  function setupCopyButtons() {
    document.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-copy]");
      if (!btn) return;
      var id = btn.getAttribute("data-copy");
      var el = document.getElementById(id);
      if (!el) return;
      var text = el.textContent.trim();
      copyText(text, btn);
    });
  }

  async function copyText(text, btn) {
    var original = btn.textContent;
    try {
      await navigator.clipboard.writeText(text);
      btn.textContent = "copied";
    } catch (e) {
      // fallback
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        btn.textContent = "copied";
      } catch (e2) {
        btn.textContent = "oops";
      }
      document.body.removeChild(ta);
    }
    setTimeout(function () { btn.textContent = original; }, 1200);
  }

  // ---------- Wire up ----------
  btnCheck.addEventListener("click", runCheck);
  btnClear.addEventListener("click", function () {
    mnemonicEl.value = "";
    clearLastWordPanel();
    wordChipsEl.innerHTML = "";
    wordSummaryEl.textContent = "";
    renderDetails(null);
    setStatus("idle", "Waiting for a seed phrase.");
    mnemonicEl.focus();
  });

  btnDownload.addEventListener("click", function () {
    downloadOffline();
  });

  showWordsEl.addEventListener("change", applyWordVisibility);

  // Live check on input (debounced a bit)
  var inputTimer = null;
  mnemonicEl.addEventListener("input", function () {
    clearTimeout(inputTimer);
    inputTimer = setTimeout(runCheck, 250);
  });

  wordCountEl.addEventListener("change", function () {
    if (normalizeInput(mnemonicEl.value).length > 0) runCheck();
  });

  // Allow Ctrl+Enter to check
  mnemonicEl.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      runCheck();
    }
  });

  setupCopyButtons();

  // Initial state
  clearLastWordPanel();
  wordChipsEl.innerHTML = "";
  wordSummaryEl.textContent = "";
  renderDetails(null);
  setStatus("idle", "Waiting for a seed phrase.");

})();
