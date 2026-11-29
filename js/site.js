(() => {
  document.documentElement.classList.add("js");
  requestAnimationFrame(() => {
    document.documentElement.classList.add("is-ready");
  });

  const nav = document.getElementById("nav");
  const drawer = document.getElementById("mobile-nav");
  const toggle = nav?.querySelector(".nav__toggle");
  const year = document.getElementById("year");

  if (year) year.textContent = String(new Date().getFullYear());

  const setOpen = (open) => {
    if (!nav || !drawer || !toggle) return;
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    if (open) {
      drawer.hidden = false;
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
      window.setTimeout(() => {
        if (!nav.classList.contains("is-open")) drawer.hidden = true;
      }, 320);
    }
  };

  toggle?.addEventListener("click", () => {
    setOpen(!nav.classList.contains("is-open"));
  });

  drawer?.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => setOpen(false));
  });

  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setOpen(false);
  });

  const onScroll = () => {
    if (!nav) return;
    nav.classList.toggle("is-scrolled", window.scrollY > 24);
  };

  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  const reveals = document.querySelectorAll(".reveal");
  const show = (el) => el.classList.add("is-visible");

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            show(entry.target);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
    );
    reveals.forEach((el) => observer.observe(el));
    window.setTimeout(() => reveals.forEach(show), 2500);
  } else {
    reveals.forEach(show);
  }
})();
