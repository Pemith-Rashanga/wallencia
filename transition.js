// Wallencia page loader + smooth page-to-page transitions
(() => {
  const loader = document.getElementById("page-loader");
  if (!loader) return;
  const firstVisit = !sessionStorage.getItem("w_seen");
  const minTime = firstVisit ? 1100 : 250; // full brand splash on first load, quick fade after that
  const start = performance.now();
  let done = false;
  const hide = () => {
    if (done) return; done = true;
    setTimeout(() => {
      loader.classList.add("hide");
      try { sessionStorage.setItem("w_seen", "1"); } catch (e) {}
    }, Math.max(0, minTime - (performance.now() - start)));
  };
  if (document.readyState === "complete") hide();
  else { window.addEventListener("load", hide); setTimeout(hide, 3000); }

  // Back/forward cache: make sure the overlay is gone when returning to a page
  window.addEventListener("pageshow", e => { if (e.persisted) { done = false; loader.classList.add("leaving"); loader.classList.add("hide"); } });

  // Fade out before navigating to another page of the site
  document.addEventListener("click", e => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest("a[href]");
    if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
    const url = new URL(a.href, location.href);
    if (!/^(https?|file):$/.test(url.protocol) || url.origin !== location.origin) return;
    if (url.pathname === location.pathname && url.search === location.search) return;
    e.preventDefault();
    loader.classList.add("leaving", "plain");
    loader.classList.remove("hide");
    setTimeout(() => { location.href = url.href; }, 380);
  });
})();
