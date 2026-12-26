// ============================================================
// Logic Panel Admin — Desa Panancangan (Sinkronisasi Google Sheets)
// ============================================================

(function () {
  const loginSection = document.getElementById("loginSection");
  const dashboardSection = document.getElementById("dashboardSection");
  const loginForm = document.getElementById("loginForm");
  const logoutBtn = document.getElementById("logoutBtn");
  const toastEl = document.getElementById("toast");

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => toastEl.classList.remove("show"), 2800);
  }

  function getAuthPassword() {
    return sessionStorage.getItem(STORAGE_KEYS.AUTH) || "";
  }

  function isLoggedIn() {
    return Boolean(getAuthPassword());
  }

  function readFileAsBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  async function uploadPhotoIfFile(fileInput, fallbackUrl) {
    const file = fileInput?.files?.[0];
    if (!file) return fallbackUrl || "";
    const dataUrl = await readFileAsBase64(file);
    try {
      const res = await postToAppsScript({
        action: "uploadPhoto",
        password: getAuthPassword(),
        fileName: file.name,
        mimeType: file.type || "image/jpeg",
        base64: dataUrl.split(",")[1] || "",
      });
      if (res && res.ok && res.url) {
        return res.url;
      }
    } catch (err) {
      console.warn("Upload Drive fallback ke lokal:", err);
    }
    return dataUrl;
  }

  function bindFilePreview(inputId, previewId) {
    const input = document.getElementById(inputId);
    const img = document.getElementById(previewId);
    if (!input || !img) return;
    input.addEventListener("change", async () => {
      const f = input.files?.[0];
      if (!f) {
        img.style.display = "none";
        return;
      }
      img.src = await readFileAsBase64(f);
      img.style.display = "block";
    });
  }

  bindFilePreview("newsImageFile", "newsImgPreview");
  bindFilePreview("umkmImageFile", "umkmImgPreview");
  bindFilePreview("stPhotoFile", "stImgPreview");
  bindFilePreview("infoHeroFile", "infoHeroPreview");

  async function refreshFromCloud() {
    try {
      const all = await fetchRemoteAllFromScript();
      if (all) {
        if (Array.isArray(all.news)) saveNewsList(all.news);
        if (Array.isArray(all.umkm) && all.umkm.length) saveUmkmList(all.umkm);
        if (Array.isArray(all.struktur) && all.struktur.length) saveStrukturList(all.struktur);
        if (all.info && Object.keys(all.info).length) saveInfoMap(all.info);
      }
    } catch (err) {
      console.info("Memakai data lokal:", err.message);
    }
    renderAdminNews();
    renderAdminUmkm();
    renderAdminStruktur();
    fillInfoForm();
  }

  function syncAuthUI() {
    if (isLoggedIn()) {
      loginSection.style.display = "none";
      dashboardSection.style.display = "flex";
      logoutBtn.style.display = "inline-flex";
      refreshFromCloud();
    } else {
      loginSection.style.display = "flex";
      dashboardSection.style.display = "none";
      logoutBtn.style.display = "none";
    }
  }

  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const pw = document.getElementById("adminPassword").value.trim();
    const btn = document.getElementById("loginSubmitBtn");
    btn.disabled = true;
    btn.textContent = "Memeriksa...";

    let verified = false;
    try {
      const res = await postToAppsScript({ action: "login", password: pw });
      if (res && res.ok === true) {
        verified = true;
      } else if (res && res.ok === false && res.error === "Kata sandi salah.") {
        verified = false;
      } else {
        // Fallback jika Apps Script belum diperbarui ke versi doPost
        verified = pw === DEFAULT_CONFIG.adminDemoPassword;
      }
    } catch {
      verified = pw === DEFAULT_CONFIG.adminDemoPassword;
    }

    btn.disabled = false;
    btn.textContent = "Masuk";

    if (verified) {
      sessionStorage.setItem(STORAGE_KEYS.AUTH, pw);
      syncAuthUI();
      showToast("Berhasil masuk ke Panel Admin.");
    } else {
      showToast("Kata sandi salah. Silakan coba lagi.");
    }
  });

  logoutBtn.addEventListener("click", () => {
    sessionStorage.removeItem(STORAGE_KEYS.AUTH);
    syncAuthUI();
    showToast("Berhasil keluar.");
  });

  // Tabs
  const tabBtns = document.querySelectorAll("[data-tab]");
  const tabPanels = document.querySelectorAll(".tab-panel");
  function activateTab(tabId) {
    tabBtns.forEach((b) => b.classList.toggle("active", b.dataset.tab === tabId));
    tabPanels.forEach((p) => (p.style.display = p.id === tabId ? "block" : "none"));
  }
  tabBtns.forEach((btn) => btn.addEventListener("click", () => activateTab(btn.dataset.tab)));
  if (location.hash === "#umkm") activateTab("tabUmkm");
  if (location.hash === "#struktur") activateTab("tabStruktur");

  // Default date today
  const newsDate = document.getElementById("newsDate");
  if (newsDate) newsDate.value = new Date().toISOString().slice(0, 10);

  // ---------- 1. BERITA ----------
  const newsForm = document.getElementById("newsForm");
  const adminNewsList = document.getElementById("adminNewsList");

  function renderAdminNews() {
    const list = getNewsList().sort((a, b) => String(b.date).localeCompare(String(a.date)));
    if (!list.length) {
      adminNewsList.innerHTML = `<p class="section-sub">Belum ada berita terbit.</p>`;
      return;
    }
    adminNewsList.innerHTML = list
      .map(
        (n) => `
      <div class="admin-row">
        <div class="admin-row-info">
          <strong>${escapeHTML(n.title)}</strong>
          <span>${escapeHTML(n.category)} • ${formatDateID(n.date)}</span>
        </div>
        <div class="admin-row-actions">
          <button type="button" class="btn btn-danger btn-sm" data-del-news="${escapeHTML(n.title)}">Hapus</button>
        </div>
      </div>`
      )
      .join("");

    adminNewsList.querySelectorAll("[data-del-news]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const title = btn.dataset.delNews;
        const next = getNewsList().filter((item) => item.title !== title);
        saveNewsList(next);
        renderAdminNews();
        try {
          await postToAppsScript({ action: "deleteNews", password: getAuthPassword(), title });
        } catch {}
        showToast("Berita dihapus.");
      });
    });
  }

  newsForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("newsSubmitBtn");
    btn.disabled = true;
    btn.textContent = "Menyimpan...";

    const title = document.getElementById("newsTitle").value.trim();
    const category = document.getElementById("newsCategory").value;
    const date = document.getElementById("newsDate").value;
    const excerpt = document.getElementById("newsExcerpt").value.trim();
    const content = document.getElementById("newsContent").value.trim() || excerpt;
    const imageUrl = await uploadPhotoIfFile(
      document.getElementById("newsImageFile"),
      document.getElementById("newsImageUrl").value.trim()
    );

    const item = { id: "news-" + Date.now(), title, category, date, excerpt, content, imageUrl };
    const list = getNewsList();
    list.unshift(item);
    saveNewsList(list);

    let synced = false;
    try {
      const res = await postToAppsScript({ action: "addNews", password: getAuthPassword(), item });
      synced = Boolean(res && res.ok);
    } catch {}

    newsForm.reset();
    newsDate.value = new Date().toISOString().slice(0, 10);
    document.getElementById("newsImgPreview").style.display = "none";
    btn.disabled = false;
    btn.textContent = "Terbitkan Berita";
    renderAdminNews();
    showToast(synced ? "Berita diterbitkan & tersinkron ke Google Sheets!" : "Berita diterbitkan.");
  });

  // ---------- 2. UMKM ----------
  const umkmForm = document.getElementById("umkmForm");
  const adminUmkmList = document.getElementById("adminUmkmList");

  function renderAdminUmkm() {
    const list = getUmkmList();
    if (!list.length) {
      adminUmkmList.innerHTML = `<p class="section-sub">Belum ada produk UMKM.</p>`;
      return;
    }
    adminUmkmList.innerHTML = list
      .map(
        (u) => `
      <div class="admin-row">
        <div class="admin-row-info">
          <strong>${escapeHTML(u.name)} — ${formatRupiah(u.price)} ${escapeHTML(u.unit || "")}</strong>
          <span>${escapeHTML(u.category)} • WA: ${escapeHTML(u.whatsapp)}</span>
        </div>
        <div class="admin-row-actions">
          <button type="button" class="btn btn-danger btn-sm" data-del-umkm="${escapeHTML(u.name)}">Hapus</button>
        </div>
      </div>`
      )
      .join("");

    adminUmkmList.querySelectorAll("[data-del-umkm]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const name = btn.dataset.delUmkm;
        const next = getUmkmList().filter((item) => item.name !== name);
        saveUmkmList(next);
        renderAdminUmkm();
        try {
          await postToAppsScript({ action: "deleteUmkm", password: getAuthPassword(), name });
        } catch {}
        showToast("Produk UMKM dihapus.");
      });
    });
  }

  umkmForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("umkmSubmitBtn");
    btn.disabled = true;
    btn.textContent = "Menyimpan...";

    const imageUrl = await uploadPhotoIfFile(document.getElementById("umkmImageFile"), "");
    const item = {
      id: "umkm-" + Date.now(),
      name: document.getElementById("umkmName").value.trim(),
      category: document.getElementById("umkmCategory").value,
      price: Number(document.getElementById("umkmPrice").value || 0),
      unit: document.getElementById("umkmUnit").value.trim(),
      whatsapp: document.getElementById("umkmWa").value.trim(),
      desc: document.getElementById("umkmDesc").value.trim(),
      imageUrl,
    };

    const list = getUmkmList();
    list.push(item);
    saveUmkmList(list);

    let synced = false;
    try {
      const res = await postToAppsScript({ action: "addUmkm", password: getAuthPassword(), item });
      synced = Boolean(res && res.ok);
    } catch {}

    umkmForm.reset();
    document.getElementById("umkmImgPreview").style.display = "none";
    btn.disabled = false;
    btn.textContent = "Simpan Produk UMKM";
    renderAdminUmkm();
    showToast(synced ? "Produk UMKM disimpan ke Google Sheets!" : "Produk UMKM disimpan.");
  });

  // ---------- 3. STRUKTUR BAGAN & PROFIL DESA ----------
  const strukturForm = document.getElementById("strukturForm");
  const adminStrukturList = document.getElementById("adminStrukturList");
  const stCancelBtn = document.getElementById("stCancelBtn");

  function resetStrukturForm() {
    strukturForm.reset();
    document.getElementById("stEditId").value = "";
    document.getElementById("stSubmitBtn").textContent = "Simpan ke Bagan Struktur";
    document.getElementById("stImgPreview").style.display = "none";
    stCancelBtn.style.display = "none";
  }

  stCancelBtn.addEventListener("click", resetStrukturForm);

  async function syncStrukturToCloud(list) {
    try {
      const res = await postToAppsScript({
        action: "saveStruktur",
        password: getAuthPassword(),
        list,
      });
      return Boolean(res && res.ok);
    } catch {
      return false;
    }
  }

  function renderAdminStruktur() {
    const list = getStrukturList().sort((a, b) => Number(a.level) - Number(b.level));
    if (!list.length) {
      adminStrukturList.innerHTML = `<p class="section-sub">Belum ada data struktur pemerintahan.</p>`;
      return;
    }
    adminStrukturList.innerHTML = list
      .map(
        (s) => `
      <div class="admin-row">
        <div class="admin-row-info">
          <strong>[Tingkat ${escapeHTML(s.level)}] ${escapeHTML(s.role)} — ${escapeHTML(s.name)}</strong>
          <span>${escapeHTML(s.sub || "Tanpa keterangan")}${s.photo ? " • Ada foto" : ""}</span>
        </div>
        <div class="admin-row-actions">
          <button type="button" class="btn btn-soft btn-sm" data-edit-st="${escapeHTML(s.id)}">Edit</button>
          <button type="button" class="btn btn-danger btn-sm" data-del-st="${escapeHTML(s.id)}">Hapus</button>
        </div>
      </div>`
      )
      .join("");

    adminStrukturList.querySelectorAll("[data-edit-st]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = getStrukturList().find((x) => x.id === btn.dataset.editSt);
        if (!item) return;
        document.getElementById("stEditId").value = item.id;
        document.getElementById("stLevel").value = String(item.level || 1);
        document.getElementById("stRole").value = item.role || "";
        document.getElementById("stName").value = item.name || "";
        document.getElementById("stSub").value = item.sub || "";
        document.getElementById("stPhotoUrl").value = item.photo || "";
        document.getElementById("stSubmitBtn").textContent = "Simpan Perubahan Jabatan";
        stCancelBtn.style.display = "inline-flex";
        strukturForm.scrollIntoView({ behavior: "smooth" });
      });
    });

    adminStrukturList.querySelectorAll("[data-del-st]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const next = getStrukturList().filter((x) => x.id !== btn.dataset.delSt);
        saveStrukturList(next);
        renderAdminStruktur();
        const synced = await syncStrukturToCloud(next);
        showToast(synced ? "Jabatan dihapus & tersinkron ke Sheets." : "Jabatan dihapus.");
      });
    });
  }

  strukturForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("stSubmitBtn");
    btn.disabled = true;
    btn.textContent = "Menyimpan...";

    const editId = document.getElementById("stEditId").value;
    const level = Number(document.getElementById("stLevel").value || 1);
    const role = document.getElementById("stRole").value.trim();
    const name = document.getElementById("stName").value.trim();
    const sub = document.getElementById("stSub").value.trim();
    const photo = await uploadPhotoIfFile(
      document.getElementById("stPhotoFile"),
      document.getElementById("stPhotoUrl").value.trim()
    );

    const list = getStrukturList();
    if (editId) {
      const idx = list.findIndex((x) => x.id === editId);
      if (idx >= 0) {
        list[idx] = { ...list[idx], level, role, name, sub, photo, showPhoto: Boolean(photo) || level <= 2 };
      }
    } else {
      list.push({
        id: "st-" + Date.now(),
        level,
        role,
        name,
        sub,
        photo,
        showPhoto: Boolean(photo) || level <= 2,
      });
    }

    saveStrukturList(list);
    const synced = await syncStrukturToCloud(list);
    resetStrukturForm();
    btn.disabled = false;
    renderAdminStruktur();
    showToast(synced ? "Bagan struktur tersimpan ke Google Sheets!" : "Bagan struktur disimpan.");
  });

  // ---------- 4. PROFIL & KONTAK (InfoDesa) ----------
  const infoForm = document.getElementById("infoForm");

  function fillInfoForm() {
    const map = getInfoMap();
    document.getElementById("infoPendudukTotal").value = map.penduduk_total || "±3.838 jiwa";
    document.getElementById("infoPendudukLaki").value = map.penduduk_laki || "2.069 jiwa";
    document.getElementById("infoPendudukPerempuan").value = map.penduduk_perempuan || "1.769 jiwa";
    document.getElementById("infoWa").value = map.whatsapp_admin || "0812-0000-0000";
    document.getElementById("infoEmail").value = map.email_admin || "panancanganofficial@gmail.com";
    document.getElementById("infoJam").value = map.jam_layanan || "Senin–Jumat, 08.00–15.00 WIB";
    document.getElementById("infoAlamat").value = map.alamat_kantor || "Desa Panancangan, Kec. Cibadak, Kab. Lebak, Banten";
    document.getElementById("infoKampung").value =
      map.daftar_kampung || "Kp. Panancangan, Kp. Talun, Kp. Galih Nangtung, Kp. Ciparay";
    document.getElementById("infoMaps").value = map.koordinat_maps || "-6.3142,106.2461";
    document.getElementById("infoDeskripsiProfil").value =
      map.deskripsi_profil ||
      "Desa Panancangan merupakan salah satu desa di Kecamatan Cibadak, Kabupaten Lebak, Provinsi Banten yang memiliki kehidupan sosial guyub, fasilitas publik memadai, serta potensi ekonomi masyarakat yang terus berkembang.";
    document.getElementById("infoVisi").value =
      map.visi_desa ||
      "Mewujudkan Desa Panancangan yang mandiri, transparan dalam informasi, ramah dalam pelayanan warga, serta berdaya saing melalui potensi ekonomi lokal.";
    document.getElementById("infoMisi").value =
      map.misi_desa ||
      "Meningkatkan kualitas pelayanan administrasi desa, mendorong digitalisasi promosi UMKM warga, dan memperkuat gotong royong lintas kampung.";
    document.getElementById("infoHeroUrl").value = map.foto_utama || "";
  }

  infoForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("infoSubmitBtn");
    btn.disabled = true;
    btn.textContent = "Menyimpan...";

    const heroFoto = await uploadPhotoIfFile(
      document.getElementById("infoHeroFile"),
      document.getElementById("infoHeroUrl").value.trim()
    );

    const updated = {
      ...getInfoMap(),
      penduduk_total: document.getElementById("infoPendudukTotal").value.trim(),
      penduduk_laki: document.getElementById("infoPendudukLaki").value.trim(),
      penduduk_perempuan: document.getElementById("infoPendudukPerempuan").value.trim(),
      whatsapp_admin: document.getElementById("infoWa").value.trim(),
      email_admin: document.getElementById("infoEmail").value.trim(),
      jam_layanan: document.getElementById("infoJam").value.trim(),
      alamat_kantor: document.getElementById("infoAlamat").value.trim(),
      daftar_kampung: document.getElementById("infoKampung").value.trim(),
      koordinat_maps: document.getElementById("infoMaps").value.trim(),
      deskripsi_profil: document.getElementById("infoDeskripsiProfil").value.trim(),
      visi_desa: document.getElementById("infoVisi").value.trim(),
      misi_desa: document.getElementById("infoMisi").value.trim(),
      foto_utama: heroFoto,
    };

    saveInfoMap(updated);

    let synced = false;
    try {
      const res = await postToAppsScript({
        action: "saveInfo",
        password: getAuthPassword(),
        info: updated,
      });
      synced = Boolean(res && res.ok);
    } catch {}

    btn.disabled = false;
    btn.textContent = "Simpan Perubahan Profil Desa";
    showToast(synced ? "Profil desa tersimpan ke Google Sheets!" : "Profil desa disimpan.");
  });

  syncAuthUI();
})();
