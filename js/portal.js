/**
 * Portal UI: login gate + module hub.
 */
(function () {
  const $ = (sel) => document.querySelector(sel);

  const screens = {
    boot: $("#screen-boot"),
    hub: $("#screen-hub")
  };

  // Friendly labels for the "resume last module" banner — keep in sync with
  // the data-module paths on the module cards below.
  const MODULE_LABELS = {
    "./apps/spt/index.html": "Simulator SPT Pajak",
    "./apps/accounting/index.html": "Simulator Akuntansi",
    "./apps/excel/index.html": "Excel Formula Practice Generator",
    "./apps/sql-pq/index.html": "SQL & Power Query Simulator"
  };

  function showScreen(name) {
    Object.keys(screens).forEach((k) => {
      screens[k].classList.toggle("active", k === name);
    });
  }

  function setFeedback(el, type, message) {
    if (!el) return;
    el.className = "feedback show " + type;
    el.textContent = message;
  }

  function clearFeedback(el) {
    if (!el) return;
    el.className = "feedback";
    el.textContent = "";
  }

  function renderUser(user) {
    const nameEl = $("#hub-user-name");
    const emailEl = $("#hub-user-email");
    const avatarEl = $("#hub-user-avatar");
    const btnLogin = $("#btn-login");
    const btnLogout = $("#btn-logout");
    if (!user) return;
    const label = user.displayName || user.email || "Pengguna";
    nameEl.textContent = label + (user.isGuest ? " (Tamu)" : "");
    emailEl.textContent = user.isGuest ? "Mode tanpa akun — data hanya di perangkat ini" : (user.email || "");
    avatarEl.textContent = PortalAuth.initials(label);

    // Toggle Masuk / Keluar buttons based on guest state
    if (btnLogin) btnLogin.style.display = user.isGuest ? "inline-flex" : "none";
    if (btnLogout) btnLogout.style.display = user.isGuest ? "none" : "inline-flex";
  }

  let isOpeningModule = false;

  function openModule(path, selectedCard) {
    if (!path || isOpeningModule) return;
    isOpeningModule = true;

    // Remember which module was opened (optional analytics / resume)
    try {
      sessionStorage.setItem("unified_last_module", path);
      // Let the child app greet the user by name without needing its own
      // login — same-origin sessionStorage survives this in-tab navigation.
      const label = (PortalAuth.user && (PortalAuth.user.displayName || PortalAuth.user.email)) || "";
      if (label) sessionStorage.setItem("portal_user_name", label);
    } catch (_) { /* ignore */ }

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (selectedCard) {
      const cards = document.querySelectorAll("[data-module]");
      cards.forEach((card) => {
        card.disabled = true;
        card.setAttribute("aria-disabled", "true");
        card.classList.toggle("is-selected", card === selectedCard);
        card.classList.toggle("is-not-selected", card !== selectedCard);
      });
    }

    // Give a selected card a short, deliberate visual confirmation before navigation.
    window.setTimeout(() => {
      window.location.href = path;
    }, selectedCard && !reduceMotion ? 520 : 0);
  }

  // Modul dengan aktivitas terbaru dari data progres (read-only); null bila tidak ada / penyimpanan tak tersedia.
  function mostRecentModuleHref() {
    try {
      const PP = window.PortalProgress;
      const sum = PP && PP.summarize(window.localStorage);
      if (!sum || !Array.isArray(sum.modules)) return null;
      let best = null;
      sum.modules.forEach((m) => {
        if (m && MODULE_LABELS[m.href] && typeof m.lastActive === "number" && (!best || m.lastActive > best.lastActive)) best = m;
      });
      return best ? best.href : null;
    } catch (_) { return null; }
  }

  function renderResumeBanner() {
    const banner = $("#resumeBanner");
    if (!banner) return;
    let lastPath = null;
    try { lastPath = sessionStorage.getItem("unified_last_module"); } catch (_) { /* ignore */ }
    // Tanpa sesi aktif (tab baru): pakai modul yang terakhir dipelajari menurut progres tersimpan di perangkat.
    if (!lastPath || !MODULE_LABELS[lastPath]) lastPath = mostRecentModuleHref();
    if (!lastPath || !MODULE_LABELS[lastPath]) { banner.classList.remove("show"); return; }
    $("#resumeBannerLabel").textContent = MODULE_LABELS[lastPath];
    $("#resumeBannerBtn").onclick = () => openModule(lastPath);
    banner.classList.add("show");
  }

  // Tema portal (terang/gelap). Saat ditekan, pilihan juga diteruskan ke kunci tema modul (lihat di bawah).
  function bindTheme() {
    const btn = $("#btn-theme");
    const icon = $("#btn-theme-icon");
    if (!btn) return;
    const isDark = () => document.documentElement.getAttribute("data-theme") === "dark";
    const sync = () => {
      btn.setAttribute("aria-pressed", String(isDark()));
      if (icon) icon.textContent = isDark() ? "☀️" : "🌙";
    };
    btn.addEventListener("click", () => {
      if (isDark()) document.documentElement.removeAttribute("data-theme");
      else document.documentElement.setAttribute("data-theme", "dark");
      try {
        const v = isDark() ? "dark" : "light";
        // portal_theme = kunci portal; "theme" dipakai bersama SPT & Accounting; "sqlpq_theme" milik SQL & Power Query.
        // Excel belum punya tema gelap. Hanya ditulis saat pengguna menekan tombol ini.
        ["portal_theme", "theme", "sqlpq_theme"].forEach((k) => localStorage.setItem(k, v));
      } catch (_) { /* abaikan */ }
      sync();
    });
    sync();
  }

  function bindHub() {
    bindTheme();
    document.querySelectorAll("[data-module]").forEach((card) => {
      card.addEventListener("click", () => openModule(card.getAttribute("data-module"), card));
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openModule(card.getAttribute("data-module"), card);
        }
      });
    });

    const loginModal = $("#loginModal");
    const loginEmail = $("#login-email");
    const loginName = $("#login-name");
    const loginFeedback = $("#login-feedback");
    const sendLinkButton = $("#btn-send-link");

    function closeLoginModal() {
      if (!loginModal) return;
      loginModal.classList.remove("show");
      clearFeedback(loginFeedback);
    }

    $("#btn-login").addEventListener("click", () => {
      if (!loginModal) return;
      loginModal.classList.add("show");
      clearFeedback(loginFeedback);
      window.setTimeout(() => loginEmail && loginEmail.focus(), 0);
    });

    $("#btn-cancel-login").addEventListener("click", closeLoginModal);
    $("#loginBackdrop").addEventListener("click", closeLoginModal);

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeLoginModal();
    });

    sendLinkButton.addEventListener("click", async () => {
      const email = loginEmail.value.trim();
      const name = loginName.value.trim();
      clearFeedback(loginFeedback);
      sendLinkButton.disabled = true;
      sendLinkButton.textContent = "Mengirim…";
      try {
        await PortalAuth.sendLoginLink(email, name);
        setFeedback(loginFeedback, "ok", "Link login sudah dikirim. Periksa inbox email Anda.");
      } catch (error) {
        setFeedback(loginFeedback, "err", error.message || "Gagal mengirim link login. Coba lagi.");
      } finally {
        sendLinkButton.disabled = false;
        sendLinkButton.textContent = "Kirim Link Login";
      }
    });

    $("#btn-logout").addEventListener("click", async () => {
      await PortalAuth.logout();
      PortalAuth.continueAsGuest();
    });

    const deleteDataButton = $("#btn-delete-data");
    const deleteDataFeedback = $("#delete-data-feedback");
    deleteDataButton.addEventListener("click", async () => {
      const signedIn = PortalAuth.user && !PortalAuth.user.isGuest;
      const message = signedIn
        ? "Hapus progres dan data latihan dari browser ini serta data cloud di users/{uid} dan portalSync/{uid}? Tindakan ini tidak dapat dibatalkan. Tutup tab modul lain agar data yang masih terbuka tidak tersimpan ulang. Akun login, file ekspor, data perangkat lain, dan ruang Kuis Langsung tidak ikut dihapus. Hapus ruang Kuis Langsung aktif lebih dulu jika diperlukan."
        : "Hapus progres dan data latihan dari browser ini? Tutup tab modul lain agar data yang masih terbuka tidak tersimpan ulang. Data cloud, file ekspor, data perangkat lain, dan ruang Kuis Langsung tidak ikut dihapus.";
      const confirmed = await BLSDialog.confirm(message, { danger: true, okText: "Hapus data" });
      if (!confirmed) return;

      clearFeedback(deleteDataFeedback);
      deleteDataButton.disabled = true;
      try {
        await PortalAuth.deleteMyData();
        setFeedback(
          deleteDataFeedback,
          "ok",
          signedIn
            ? "Data lokal dan data progres cloud berhasil dihapus. Akun login dan ruang Kuis Langsung tidak berubah."
            : "Data lokal berhasil dihapus. Data cloud dan ruang Kuis Langsung tidak berubah."
        );
      } catch (error) {
        setFeedback(deleteDataFeedback, "err", error.message || "Data belum berhasil dihapus. Coba lagi.");
      } finally {
        deleteDataButton.disabled = false;
      }
    });
  }

  function onAuthChange(user) {
    const activeUser = user || {
      uid: "guest",
      email: "",
      displayName: "Tamu",
      isGuest: true
    };
    renderUser(activeUser);
    renderResumeBanner();
    showScreen("hub");
    if (window.CloudSync) window.CloudSync.refreshSession(); // login/logout → mulai/hentikan sinkron cloud
    window.dispatchEvent(new Event("portal-auth-change")); // panel lain (mis. Analitik belajar) menyesuaikan nama/email
  }

  function boot() {
    // The hub is always accessible; authentication is no longer a gate.
    bindHub();
    PortalAuth.onChange = onAuthChange;
    PortalAuth.continueAsGuest();
    PortalAuth.init();
    onAuthChange(PortalAuth.user);
  }

  function setupPortalBackgroundVideo() {
    const video = document.getElementById("portalBgVideo");
    const toggle = document.getElementById("portalBgAudioToggle");
    if (!video || !toggle || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const showToggle = () => { toggle.hidden = false; };
    video.play().catch(() => {});
    document.addEventListener("pointerdown", showToggle, { once: true, passive: true });
    document.addEventListener("keydown", showToggle, { once: true });
    toggle.addEventListener("click", () => {
      video.muted = !video.muted;
      const audible = !video.muted;
      toggle.setAttribute("aria-pressed", String(audible));
      toggle.setAttribute("aria-label", audible ? "Matikan suara latar" : "Aktifkan suara latar");
      toggle.textContent = audible ? "🔊" : "🔇";
      if (audible) video.play().catch(() => {
        video.muted = true;
        toggle.setAttribute("aria-pressed", "false");
        toggle.setAttribute("aria-label", "Aktifkan suara latar");
        toggle.textContent = "🔇";
      });
    });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) video.pause();
      else video.play().catch(() => {});
    });
  }

  // progress-aggregator.js dimuat setelah portal.js → coba lagi setelah semua skrip siap (fallback "Lanjutkan").
  window.addEventListener("load", renderResumeBanner);
  window.addEventListener("load", setupPortalBackgroundVideo, { once: true });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
