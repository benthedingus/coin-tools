(function () {
  "use strict";

  var inCount = document.getElementById("in-count");
  var inType = document.getElementById("in-type");
  var outCount = document.getElementById("out-count");
  var outType = document.getElementById("out-type");
  var feeRate = document.getElementById("fee-rate");
  var result = document.getElementById("fee-result");

  // Approximate vbytes (common estimates)
  var inputVb = {
    "p2pkh": 148,
    "p2sh-p2wpkh": 91,
    "p2wpkh": 68,
    "p2tr": 57.5
  };
  var outputVb = {
    "p2pkh": 34,
    "p2sh": 32,
    "p2wpkh": 31,
    "p2tr": 43
  };

  function calc() {
    var ins = Math.max(1, parseInt(inCount.value, 10) || 1);
    var outs = Math.max(1, parseInt(outCount.value, 10) || 1);
    var rate = parseFloat(feeRate.value);
    if (!isFinite(rate) || rate < 0) rate = 0;

    var inV = inputVb[inType.value] || 68;
    var outV = outputVb[outType.value] || 31;

    // overhead: ~10.5 vB for segwit txs, ~10 for legacy. use 10.5 as common default, 10 for all-legacy.
    var allLegacy = inType.value === "p2pkh" && outType.value === "p2pkh";
    var overhead = allLegacy ? 10 : 10.5;

    var vbytes = overhead + (ins * inV) + (outs * outV);
    var feeSats = Math.ceil(vbytes * rate);
    var feeBtc = feeSats / 100000000;

    var rates = [1, 2, 5, 10, 20, 50, 100];
    if (rates.indexOf(Math.round(rate)) === -1 && rate > 0) rates.push(rate);
    rates = rates.sort(function (a,b){ return a-b; }).filter(function (r, i, arr) { return i === 0 || r !== arr[i-1]; });

    var html = '<div style="font-size:14px; line-height:1.8;">';
    html += '<div><strong>Estimated size:</strong> <span class="mono">' + vbytes.toFixed(1).replace(/\.0$/, "") + ' vB</span></div>';
    html += '<div><strong>Fee at ' + esc(String(rate)) + ' sat/vB:</strong> <span class="mono">' + feeSats.toLocaleString("en-US") + ' sats</span> <span class="muted">(' + feeBtc.toFixed(8) + ' BTC)</span></div>';
    html += '</div>';

    html += '<div style="margin-top:14px;"><div class="muted small" style="margin-bottom:6px;">quick comparison</div>';
    html += '<div style="font-family:var(--mono); font-size:13px; line-height:1.8;">';
    rates.forEach(function (r) {
      var f = Math.ceil(vbytes * r);
      var marker = (r === rate) ? ' <span class="muted">&larr;</span>' : '';
      html += '<div>' + r + ' sat/vB = ' + f.toLocaleString("en-US") + ' sats' + marker + '</div>';
    });
    html += '</div></div>';

    html += '<div class="muted small" style="margin-top:14px;">Inputs: ' + ins + ' × ' + inType.options[inType.selectedIndex].text +
      '<br>Outputs: ' + outs + ' × ' + outType.options[outType.selectedIndex].text + '</div>';

    result.innerHTML = html;
  }

  function esc(s) {
    return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
  }

  [inCount, inType, outCount, outType, feeRate].forEach(function (el) {
    el.addEventListener("input", calc);
    el.addEventListener("change", calc);
  });

  calc();
})();
