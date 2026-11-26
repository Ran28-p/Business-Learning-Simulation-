/**
 * Shared Firebase email-link auth for the Unified Learning Portal.
 * Reuses the same Firebase project as Simulator SPT so accounts remain compatible.
 */
(function () {
  const firebaseConfig = window.PORTAL_FIREBASE_CONFIG;

  const SESSION_KEY = "unified_portal_session";
  const EMAIL_KEY = "emailForSignIn";
  const LOCAL_DATA_KEYS = [
    "cloudsync_v1", "cloudsync_device_v1", "emailForSignIn", "portal_display_name",
    "spt_pending_email", "spt_pending_name", "excel_question_history", "progress",
    "gamehub_state_v1", "livequiz_host_v1", "livequiz_name_v1",
    "bls.excel.vba.v1", "bls.excel.vba.packs.v1"
  ];
  const SESSION_DATA_KEYS = ["portal_user_name", "unified_last_module", "livequiz_local_uid"];

  function localDataKeys() {
    const modules = window.PortalProgress && window.PortalProgress.MODULES;
    if (!Array.isArray(modules)) {
      throw new Error("Daftar data lokal belum siap. Muat ulang halaman, lalu coba lagi.");
    }
    const keys = new Set(["unified_portal_session"].concat(LOCAL_DATA_KEYS));
    modules.forEach((module) => {
      if (!module || !Array.isArray(module.keys)) {
        throw new Error("Daftar data modul tidak valid. Data belum dihapus.");
      }
      module.keys.forEach((key) => keys.add(key));
    });
    return [...keys];
  }

  function clearLocalData(keys) {
    try {
      keys.forEach((key) => window.localStorage.removeItem(key));
      SESSION_DATA_KEYS.forEach((key) => window.sessionStorage.removeItem(key));
    } catch (error) {
      throw new Error("Sebagian data mungkin masih tersimpan di browser: " + String(error && error.message || error));
    }
  }

  window.PortalAuth = {
    ready: false,
    auth: null,
    user: null,
    isGuest: false,
    onChange: null,

    init() {
      try {
        if (!window.firebase) {
          console.warn("Firebase SDK tidak tersedia. Mode lokal saja.");
          this.ready = false;
          this._restoreLocal();
          this._emit();
          return;
        }
        if (!firebase.apps.length) {
          firebase.initializeApp(firebaseConfig);
        }
        this.auth = firebase.auth();
        this.ready = true;

        // Complete magic-link sign-in if this page was opened from email
        this._completeEmailLinkIfPresent().then(() => {
          this._emit();
        });

        this.auth.onAuthStateChanged((user) => {
          if (user) {
            this.user = {
              uid: user.uid,
              email: user.email || "",
              displayName: user.displayName || localStorage.getItem("portal_display_name") || (user.email || "").split("@")[0],
              isGuest: false
            };
            this.isGuest = false;
            this._persistLocal(this.user);
          } else if (!this.isGuest) {
            this.user = null;
            localStorage.removeItem(SESSION_KEY);
          }
          this._emit();
        });
      } catch (e) {
        console.warn("Auth init gagal:", e);
        this.ready = false;
        this._restoreLocal();
        this._emit();
      }
    },

    _emit() {
      if (typeof this.onChange === "function") {
        this.onChange(this.user);
      }
    },

    _persistLocal(user) {
      try {
        localStorage.setItem(SESSION_KEY, JSON.stringify({
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
          isGuest: !!user.isGuest,
          savedAt: Date.now()
        }));
        if (user.displayName) {
          localStorage.setItem("portal_display_name", user.displayName);
        }
      } catch (_) { /* ignore */ }
    },

    _restoreLocal() {
      try {
        const raw = localStorage.getItem(SESSION_KEY);
        if (!raw) return;
        const data = JSON.parse(raw);
        if (data && (data.email || data.isGuest)) {
          this.user = data;
          this.isGuest = !!data.isGuest;
        }
      } catch (_) { /* ignore */ }
    },

    async sendLoginLink(email, displayName) {
      if (!this.ready || !this.auth) {
        throw new Error("Layanan login belum siap. Periksa koneksi internet Anda.");
      }
      const cleanEmail = (email || "").trim().toLowerCase();
      if (!cleanEmail || !cleanEmail.includes("@")) {
        throw new Error("Alamat email tidak valid.");
      }
      if (displayName) {
        localStorage.setItem("portal_display_name", displayName.trim());
      }
      const actionCodeSettings = {
        url: window.location.origin + window.location.pathname,
        handleCodeInApp: true
      };
      await this.auth.sendSignInLinkToEmail(cleanEmail, actionCodeSettings);
      window.localStorage.setItem(EMAIL_KEY, cleanEmail);
      return cleanEmail;
    },

    async _completeEmailLinkIfPresent() {
      if (!this.auth) return;
      try {
        if (!this.auth.isSignInWithEmailLink(window.location.href)) return;
        let email = window.localStorage.getItem(EMAIL_KEY);
        if (!email) {
          email = window.prompt("Masukkan email yang Anda pakai untuk meminta link login:");
        }
        if (!email) return;
        const result = await this.auth.signInWithEmailLink(email, window.location.href);
        window.localStorage.removeItem(EMAIL_KEY);
        // Clean the URL (remove oobCode etc.)
        if (window.history && window.history.replaceState) {
          window.history.replaceState({}, document.title, window.location.pathname);
        }
        if (result && result.user) {
          const name = localStorage.getItem("portal_display_name");
          if (name) {
            try {
              // Update di Firebase
              await result.user.updateProfile({ displayName: name });
              // Update state lokal segera agar UI langsung berubah
              if (this.user) {
                this.user.displayName = name;
                this._persistLocal(this.user);
                this._emit();
              }
            } catch (err) {
              console.warn("Gagal update profile:", err);
            }
          }
        }
      } catch (e) {
        console.error("Gagal menyelesaikan login link:", e);
        BLSDialog.alert("Link login tidak valid atau sudah kedaluwarsa. Silakan minta link baru.");
      }
    },

    continueAsGuest() {
      this.isGuest = true;
      this.user = {
        uid: "guest",
        email: "",
        displayName: "Tamu",
        isGuest: true
      };
      this._persistLocal(this.user);
      this._emit();
    },

    async deleteMyData() {
      const keys = localDataKeys();
      const account = this.user && !this.user.isGuest;
      if (account) {
        if (!this.auth || !this.auth.currentUser || this.auth.currentUser.uid !== this.user.uid) {
          throw new Error("Sesi akun belum siap atau sudah berubah. Muat ulang halaman sebelum menghapus data.");
        }
        if (!window.CloudSync || typeof window.CloudSync.deleteAccountData !== "function") {
          throw new Error("Layanan hapus data cloud belum siap. Muat ulang halaman, lalu coba lagi.");
        }
        await window.CloudSync.deleteAccountData(this.user.uid);
      }

      let localError = null;
      try {
        clearLocalData(keys);
      } catch (error) {
        localError = error;
      }

      if (account) {
        try {
          await this.auth.signOut();
        } catch (error) {
          this.user = null;
          this.isGuest = true;
          this._emit();
          throw new Error(
            (localError ? localError.message + " " : "") +
            "Data cloud sudah dihapus, tetapi sesi Firebase belum tertutup: " +
            String(error && error.message || error)
          );
        }
      }

      this.user = null;
      this.isGuest = true;
      this._emit();
      if (localError) {
        throw new Error(account
          ? "Data cloud berhasil dihapus, tetapi " + localError.message
          : localError.message);
      }
    },

    async logout() {
      this.isGuest = false;
      this.user = null;
      localStorage.removeItem(SESSION_KEY);
      try {
        if (this.auth) await this.auth.signOut();
      } catch (_) { /* ignore */ }
      this._emit();
    },

    initials(nameOrEmail) {
      const s = (nameOrEmail || "?").trim();
      if (!s) return "?";
      const parts = s.replace(/@.*/, "").split(/[\s._-]+/).filter(Boolean);
      if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
      return s.slice(0, 2).toUpperCase();
    }
  };
})();
