// tiny shared stuff for the hub pages
(function () {
  document.addEventListener("click", async function (e) {
    var btn = e.target.closest("[data-copy]");
    if (!btn) return;
    var id = btn.getAttribute("data-copy");
    var el = document.getElementById(id);
    if (!el) return;
    var text = (el.value != null && (el.tagName === "TEXTAREA" || el.tagName === "INPUT")) ? el.value : el.textContent;
    text = String(text).trim();
    var original = btn.textContent;
    try {
      await navigator.clipboard.writeText(text);
      btn.textContent = "copied";
    } catch (err) {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); btn.textContent = "copied"; }
      catch (e2) { btn.textContent = "nope"; }
      document.body.removeChild(ta);
    }
    setTimeout(function () { btn.textContent = original; }, 1200);
  });
})();
