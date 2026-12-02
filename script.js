(function () {
  "use strict";

  /* ------------------------------------------------------------------------
     1. Sticky Header Surface Separation on Scroll
     ------------------------------------------------------------------------ */
  var header = document.getElementById("site-header");
  function updateHeaderState() {
    if (!header) return;
    if (window.scrollY > 12) {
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
  updateHeaderState();
  window.addEventListener("scroll", updateHeaderState, { passive: true });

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
     5. Interactive Telemetry Normalization Workbench
     ------------------------------------------------------------------------ */
  var TELEMETRY_SAMPLES = {
    firewall: {
      note: "Example: Syslog perimeter firewall event parsed into unified network telemetry.",
      segments: [
        { text: "<134>1 " },
        { text: "2026-03-14T08:42:19Z", field: "timestamp" },
        { text: " edge-gw-blr02 TRAFFIC " },
        { text: "src=10.42.18.91", field: "principal" },
        { text: " spt=51482 " },
        { text: "dst=198.51.100.24", field: "target" },
        { text: " dpt=443 proto=TCP " },
        { text: "act=DENY", field: "action" },
        { text: " rule=" },
        { text: "egress-c2-blocklist", field: "rule" },
      ],
      fields: [
        {
          id: "timestamp",
          key: "metadata.event_timestamp",
          val: "2026-03-14T08:42:19Z",
        },
        {
          id: "principal",
          key: "principal.ip",
          val: "10.42.18.91",
        },
        {
          id: "target",
          key: "target.ip",
          val: "198.51.100.24:443",
        },
        {
          id: "action",
          key: "security_result.action",
          val: "BLOCK",
        },
        {
          id: "rule",
          key: "security_result.rule_name",
          val: "egress-c2-blocklist",
        },
      ],
    },
    iam: {
      note: "Example: Unstructured cloud audit payload normalized into identity and resource fields.",
      segments: [
        { text: "ts=" },
        { text: "2026-03-14T09:15:04Z", field: "timestamp" },
        { text: " svc=iam-admin actor=" },
        { text: "svc-parser-bot@secops.internal", field: "principal" },
        { text: " op=" },
        { text: "SetIamPolicy", field: "action" },
        { text: " res=" },
        { text: "projects/prod-telemetry/roles/viewer", field: "target" },
        { text: " status=" },
        { text: "PERMISSION_DENIED", field: "rule" },
      ],
      fields: [
        {
          id: "timestamp",
          key: "metadata.event_timestamp",
          val: "2026-03-14T09:15:04Z",
        },
        {
          id: "principal",
          key: "principal.user.email_addresses",
          val: "svc-parser-bot@secops.internal",
        },
        {
          id: "action",
          key: "metadata.product_event_type",
          val: "SetIamPolicy",
        },
        {
          id: "target",
          key: "target.resource.name",
          val: "projects/prod-telemetry/roles/viewer",
        },
        {
          id: "rule",
          key: "security_result.action_details",
          val: "PERMISSION_DENIED",
        },
      ],
    },
    endpoint: {
      note: "Example: Host process execution string mapped into structured process telemetry.",
      segments: [
        { text: "[" },
        { text: "2026-03-14 10:03:51 UTC", field: "timestamp" },
        { text: "] host=" },
        { text: "wkstn-eng-441", field: "principal" },
        { text: " evt=PROC_START cmd=" },
        { text: "curl -fsSL https://cdn.example/agent.sh", field: "target" },
        { text: " parent=" },
        { text: "/bin/zsh", field: "action" },
        { text: " verdict=" },
        { text: "QUARANTINED", field: "rule" },
      ],
      fields: [
        {
          id: "timestamp",
          key: "metadata.event_timestamp",
          val: "2026-03-14T10:03:51Z",
        },
        {
          id: "principal",
          key: "principal.hostname",
          val: "wkstn-eng-441",
        },
        {
          id: "action",
          key: "principal.process.file.full_path",
          val: "/bin/zsh",
        },
        {
          id: "target",
          key: "target.process.command_line",
          val: "curl -fsSL https://cdn.example/agent.sh",
        },
        {
          id: "rule",
          key: "security_result.action",
          val: "QUARANTINE",
        },
      ],
    },
  };

  var stageEl = document.getElementById("telemetry-stage");
  var rawOutput = document.getElementById("raw-log-output");
  var schemaOutput = document.getElementById("schema-output");
  var sourceNote = document.getElementById("stage-source-note");
  var sampleTabs = document.querySelectorAll("[data-sample]");

  function setHighlightedField(fieldId) {
    if (!stageEl) return;
    stageEl.querySelectorAll("[data-field-id]").forEach(function (el) {
      var match = fieldId && el.getAttribute("data-field-id") === fieldId;
      el.classList.toggle("is-active", Boolean(match));
    });
  }

  function renderSample(sampleKey) {
    var sample = TELEMETRY_SAMPLES[sampleKey];
    if (!sample || !rawOutput || !schemaOutput) return;

    if (stageEl) {
      stageEl.classList.add("is-switching");
      window.setTimeout(function () {
        stageEl.classList.remove("is-switching");
      }, 190);
    }

    rawOutput.textContent = "";
    sample.segments.forEach(function (seg) {
      if (seg.field) {
        var span = document.createElement("span");
        span.className = "raw-token";
        span.textContent = seg.text;
        span.setAttribute("data-field-id", seg.field);
        span.setAttribute("tabindex", "0");
        span.addEventListener("mouseenter", function () {
          setHighlightedField(seg.field);
        });
        span.addEventListener("mouseleave", function () {
          setHighlightedField(null);
        });
        span.addEventListener("focus", function () {
          setHighlightedField(seg.field);
        });
        span.addEventListener("blur", function () {
          setHighlightedField(null);
        });
        rawOutput.appendChild(span);
      } else {
        rawOutput.appendChild(document.createTextNode(seg.text));
      }
    });

    schemaOutput.textContent = "";
    sample.fields.forEach(function (item) {
      var li = document.createElement("li");
      li.className = "schema-row";
      li.setAttribute("data-field-id", item.id);
      li.setAttribute("tabindex", "0");

      var keySpan = document.createElement("span");
      keySpan.className = "schema-key";
      keySpan.textContent = item.key;

      var valSpan = document.createElement("span");
      valSpan.className = "schema-val";
      valSpan.textContent = item.val;

      li.appendChild(keySpan);
      li.appendChild(valSpan);

      li.addEventListener("mouseenter", function () {
        setHighlightedField(item.id);
      });
      li.addEventListener("mouseleave", function () {
        setHighlightedField(null);
      });
      li.addEventListener("focus", function () {
        setHighlightedField(item.id);
      });
      li.addEventListener("blur", function () {
        setHighlightedField(null);
      });

      schemaOutput.appendChild(li);
    });

    if (sourceNote) {
      sourceNote.textContent = sample.note;
    }

    sampleTabs.forEach(function (tab) {
      var isSelected = tab.getAttribute("data-sample") === sampleKey;
      tab.setAttribute("aria-selected", String(isSelected));
    });
  }

  sampleTabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      renderSample(tab.getAttribute("data-sample"));
    });
  });

  renderSample("firewall");

  /* ------------------------------------------------------------------------
     6. Experience Ledger Filter (Connected Segmented Control)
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
