(() => {
  const root = document.documentElement;
  const body = document.body;
  const header = document.querySelector("[data-header]");
  const progress = document.querySelector("[data-scroll-progress]");
  const themeToggle = document.querySelector("[data-theme-toggle]");
  const themeLabel = document.querySelector("[data-theme-label]");
  const themeMeta = document.querySelector("[data-theme-color]");
  const menuToggle = document.querySelector("[data-menu-toggle]");
  const mobileMenu = document.querySelector("[data-mobile-menu]");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const themeColors = { light: "#f1eadf", dark: "#111817" };

  function syncTheme(theme) {
    root.dataset.theme = theme;
    if (themeLabel) themeLabel.textContent = theme === "dark" ? "白天" : "夜间";
    if (themeMeta) themeMeta.setAttribute("content", themeColors[theme]);
  }

  syncTheme(root.dataset.theme || "light");
  themeToggle?.addEventListener("click", () => {
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    localStorage.setItem("guatou-alive-theme", next);
    syncTheme(next);
  });

  function setMenu(open) {
    menuToggle?.setAttribute("aria-expanded", String(open));
    mobileMenu?.setAttribute("aria-hidden", String(!open));
    mobileMenu?.classList.toggle("open", open);
    body.classList.toggle("menu-open", open);
  }

  menuToggle?.addEventListener("click", () => setMenu(!mobileMenu.classList.contains("open")));
  mobileMenu?.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => setMenu(false)));

  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("revealed");
      revealObserver.unobserve(entry.target);
    });
  }, { rootMargin: "0px 0px -9%", threshold: .06 });

  document.querySelectorAll("[data-reveal]").forEach((element, index) => {
    element.style.transitionDelay = `${Math.min(index % 3, 2) * 70}ms`;
    revealObserver.observe(element);
  });

  const sections = [...document.querySelectorAll("[data-section]")];
  const navLinks = [...document.querySelectorAll(".desktop-nav a")];
  const navObserver = new IntersectionObserver((entries) => {
    const visible = entries
      .filter((entry) => entry.isIntersecting)
      .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
    if (!visible) return;
    navLinks.forEach((link) => link.classList.toggle("active", link.hash === `#${visible.target.id}`));
  }, { rootMargin: "-30% 0px -55%", threshold: [0, .1, .25, .5] });
  sections.forEach((section) => navObserver.observe(section));

  let lastScrollY = window.scrollY;
  let ticking = false;

  function updateScrollEffects() {
    const current = window.scrollY;
    const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    progress.style.width = `${Math.min(100, current / max * 100)}%`;
    header?.classList.toggle("scrolled", current > 24);
    header?.classList.toggle("header-hidden", current > lastScrollY && current > 280 && !body.classList.contains("menu-open"));

    if (!reduceMotion) {
      document.querySelectorAll("[data-parallax]").forEach((node) => {
        const rect = node.getBoundingClientRect();
        if (rect.bottom < -100 || rect.top > innerHeight + 100) return;
        const speed = Number(node.dataset.parallax || 0);
        const offset = (rect.top + rect.height / 2 - innerHeight / 2) * speed;
        node.style.setProperty("--parallax-y", `${offset}px`);
      });
    }

    lastScrollY = Math.max(0, current);
    ticking = false;
  }

  addEventListener("scroll", () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(updateScrollEffects);
  }, { passive: true });
  updateScrollEffects();

  const orbit = document.querySelector("[data-orbit]");
  if (orbit && !reduceMotion) {
    orbit.addEventListener("pointermove", (event) => {
      const rect = orbit.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - .5;
      const y = (event.clientY - rect.top) / rect.height - .5;
      orbit.style.transform = `perspective(900px) rotateX(${-y * 7}deg) rotateY(${x * 7}deg)`;
    });
    orbit.addEventListener("pointerleave", () => { orbit.style.transform = ""; });
  }

  document.querySelectorAll("[data-project]").forEach((card) => {
    if (reduceMotion) return;
    card.addEventListener("pointermove", (event) => {
      const rect = card.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - .5;
      const y = (event.clientY - rect.top) / rect.height - .5;
      card.style.transform = `perspective(1200px) rotateX(${-y * 1.6}deg) rotateY(${x * 1.6}deg) translateY(-5px)`;
    });
    card.addEventListener("pointerleave", () => { card.style.transform = ""; });
  });

  const filmstrip = document.querySelector("[data-filmstrip]");
  let dragging = false;
  let dragStart = 0;
  let scrollStart = 0;
  let moved = false;

  filmstrip?.querySelectorAll("img").forEach((image) => { image.loading = "lazy"; image.decoding = "async"; });

  filmstrip?.addEventListener("pointerdown", (event) => {
    dragging = true;
    moved = false;
    dragStart = event.clientX;
    scrollStart = filmstrip.scrollLeft;
    filmstrip.classList.add("dragging");
    filmstrip.setPointerCapture(event.pointerId);
  });

  filmstrip?.addEventListener("pointermove", (event) => {
    if (!dragging) return;
    const distance = event.clientX - dragStart;
    if (Math.abs(distance) > 5) moved = true;
    filmstrip.scrollLeft = scrollStart - distance * 1.12;
  });

  function stopDragging() {
    dragging = false;
    filmstrip?.classList.remove("dragging");
  }
  filmstrip?.addEventListener("pointerup", stopDragging);
  filmstrip?.addEventListener("pointercancel", stopDragging);

  const photos = [...document.querySelectorAll("[data-photo]")];
  const lightbox = document.querySelector("[data-lightbox]");
  const lightboxImage = document.querySelector("[data-lightbox-image]");
  const lightboxCaption = document.querySelector("[data-lightbox-caption]");
  let currentPhoto = 0;

  function showPhoto(index) {
    currentPhoto = (index + photos.length) % photos.length;
    const source = photos[currentPhoto];
    const image = source.querySelector("img");
    lightboxImage.src = image.src;
    lightboxImage.alt = image.alt;
    lightboxCaption.textContent = source.querySelector("figcaption").textContent;
  }

  function openLightbox(index) {
    showPhoto(index);
    lightbox.showModal();
    body.classList.add("lightbox-open");
  }

  function closeLightbox() {
    lightbox.close();
    body.classList.remove("lightbox-open");
  }

  photos.forEach((photo, index) => {
    photo.addEventListener("click", () => { if (!moved) openLightbox(index); });
  });
  document.querySelector("[data-lightbox-close]")?.addEventListener("click", closeLightbox);
  document.querySelector("[data-lightbox-prev]")?.addEventListener("click", () => showPhoto(currentPhoto - 1));
  document.querySelector("[data-lightbox-next]")?.addEventListener("click", () => showPhoto(currentPhoto + 1));
  lightbox?.addEventListener("click", (event) => { if (event.target === lightbox) closeLightbox(); });
  lightbox?.addEventListener("close", () => body.classList.remove("lightbox-open"));

  addEventListener("keydown", (event) => {
    if (event.key === "Escape" && mobileMenu?.classList.contains("open")) setMenu(false);
    if (!lightbox?.open) return;
    if (event.key === "ArrowLeft") showPhoto(currentPhoto - 1);
    if (event.key === "ArrowRight") showPhoto(currentPhoto + 1);
  });

  const cursor = document.querySelector("[data-cursor]");
  if (cursor && matchMedia("(hover:hover) and (pointer:fine)").matches) {
    addEventListener("pointermove", (event) => {
      cursor.style.setProperty("--cursor-x", `${event.clientX - 35}px`);
      cursor.style.setProperty("--cursor-y", `${event.clientY - 35}px`);
    });
    photos.forEach((photo) => {
      photo.addEventListener("pointerenter", () => cursor.classList.add("visible", "active"));
      photo.addEventListener("pointerleave", () => cursor.classList.remove("visible", "active"));
    });
  }

  document.querySelector("[data-year]").textContent = new Date().getFullYear();
})();
