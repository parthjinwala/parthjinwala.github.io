(function () {
  "use strict";

  var prefersReducedMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ------------------------------------------------------------------------
     1. Sticky Header Surface Separation & Subtle Hero Plate Scroll Motion
     ------------------------------------------------------------------------ */
  var header = document.getElementById("site-header");
  var heroPlateImg = document.getElementById("hero-plate-img");
  var ticking = false;

  function updateOnScroll() {
    var y = window.scrollY || 0;

    if (header) {
      if (y > 12) {
        header.classList.add("is-scrolled");
      } else {
        header.classList.remove("is-scrolled");
        document
          .querySelectorAll('.nav-links a[aria-current="true"]')
          .forEach(function (link) {
            link.setAttribute("aria-current", "false");
          });
      }
    }

    if (heroPlateImg && !prefersReducedMotion && y < 1000) {
      var shift = Math.min(y * 0.03, 24);
      var scale = 1.015 + Math.min(y * 0.00004, 0.025);
      heroPlateImg.style.transform =
        "translate3d(0, " + shift.toFixed(1) + "px, 0) scale(" + scale.toFixed(4) + ")";
    }

    ticking = false;
  }

  updateOnScroll();
  window.addEventListener(
    "scroll",
    function () {
      if (!ticking) {
        window.requestAnimationFrame(updateOnScroll);
        ticking = true;
      }
    },
    { passive: true }
  );

  /* ------------------------------------------------------------------------
     2. Accessible Theme Toggle (Light / Dark)
     ------------------------------------------------------------------------ */
  var themeButtons = document.querySelectorAll("[data-theme-option]");
  function applyTheme(theme) {
    if (theme === "dark") {
      document.documentElement.setAttribute("data-theme", "dark");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
    themeButtons.forEach(function (btn) {
      btn.setAttribute(
        "aria-pressed",
        btn.getAttribute("data-theme-option") === theme ? "true" : "false"
      );
    });
  }

  var initialTheme =
    document.documentElement.getAttribute("data-theme") === "dark"
      ? "dark"
      : "light";
  applyTheme(initialTheme);

  themeButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var next = btn.getAttribute("data-theme-option");
      localStorage.setItem("pj-theme", next);
      applyTheme(next);
    });
  });

  /* ------------------------------------------------------------------------
     3. Mobile Navigation Drawer
     ------------------------------------------------------------------------ */
  var menuToggle = document.getElementById("mobile-menu-toggle");
  var mobileDrawer = document.getElementById("mobile-drawer");

  if (menuToggle && mobileDrawer) {
    menuToggle.addEventListener("click", function () {
      var isOpen = mobileDrawer.classList.toggle("is-open");
      menuToggle.setAttribute("aria-expanded", String(isOpen));
      menuToggle.setAttribute(
        "aria-label",
        isOpen ? "Close navigation menu" : "Open navigation menu"
      );
    });

    mobileDrawer.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        mobileDrawer.classList.remove("is-open");
        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.setAttribute("aria-label", "Open navigation menu");
      });
    });
  }

  /* ------------------------------------------------------------------------
     4. Active Nav Section Highlighting
     ------------------------------------------------------------------------ */
  var navLinks = document.querySelectorAll('.nav-links a[href^="#"]');
  var trackedSections = Array.prototype.slice
    .call(navLinks)
    .map(function (link) {
      return document.querySelector(link.getAttribute("href"));
    })
    .filter(Boolean);

  if ("IntersectionObserver" in window && trackedSections.length) {
    var observer = new IntersectionObserver(
      function (entries) {
        if ((window.scrollY || 0) <= 12) return;
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            var id = "#" + entry.target.id;
            navLinks.forEach(function (link) {
              link.setAttribute(
                "aria-current",
                link.getAttribute("href") === id ? "true" : "false"
              );
            });
          }
        });
      },
      { rootMargin: "-30% 0px -55% 0px", threshold: 0 }
    );
    trackedSections.forEach(function (sec) {
      observer.observe(sec);
    });
  }

  /* ------------------------------------------------------------------------
     5. Experience Ledger Filter (Connected Segmented Control)
     ------------------------------------------------------------------------ */
  var filterButtons = document.querySelectorAll("[data-filter]");
  var ledgerEntries = document.querySelectorAll(
    "#experience-ledger .ledger-entry"
  );

  filterButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var filter = btn.getAttribute("data-filter");
      filterButtons.forEach(function (b) {
        b.setAttribute("aria-pressed", String(b === btn));
      });
      ledgerEntries.forEach(function (entry) {
        var group = entry.getAttribute("data-group");
        var visible = filter === "all" || group === filter;
        entry.hidden = !visible;
      });
    });
  });
})();
