// ============================================================
// Logic Panel Admin — Desa Panancangan (Sinkronisasi Google Sheets)
// ============================================================

(function () {
  const loginSection = document.getElementById("loginSection");
  const dashboardSection = document.getElementById("dashboardSection");
  const loginForm = document.getElementById("loginForm");
  const logoutBtn = document.getElementById("logoutBtn");
  const notifBellWrap = document.getElementById("notifBellWrap");
  const notifBellBtn = document.getElementById("notifBellBtn");
  const notifBellCount = document.getElementById("notifBellCount");
  const notifDropdown = document.getElementById("notifDropdown");
  const notifDropdownList = document.getElementById("notifDropdownList");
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
        if (Array.isArray(all.umkm)) saveUmkmList(all.umkm);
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
    loadNotifications();
  }

  // ---------- 0. KOTAK NOTIFIKASI (Lonceng Dropdown + Tab Bilik Pengaduan) ----------
  const notifPendingNewsList = document.getElementById("notifPendingNewsList");
  const notifAspirasiList = document.getElementById("notifAspirasiList");
  const adminSuratList = document.getElementById("adminSuratList");
  const refreshNotifBtn = document.getElementById("refreshNotifBtn");

  if (notifBellBtn && notifDropdown) {
    notifBellBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      notifDropdown.classList.toggle("open");
    });
    document.addEventListener("click", (e) => {
      if (notifBellWrap && !notifBellWrap.contains(e.target)) {
        notifDropdown.classList.remove("open");
      }
    });
  }

  function updateNotifBadge(count) {
    if (!notifBellCount) return;
    if (count > 0) {
      notifBellCount.textContent = String(count);
      notifBellCount.style.display = "inline-flex";
    } else {
      notifBellCount.style.display = "none";
    }
  }

  function renderNotifDropdown(pendingNews, aspirasi, suratList) {
    if (!notifDropdownList) return;
    const entries = [];
    pendingNews.forEach((n) => {
      entries.push({
        unread: true,
        targetTab: "tabNotif",
        title: `📰 Berita Baru: ${n.title}`,
        sub: `${n.category} • Menunggu persetujuan`,
      });
    });
    (suratList || []).slice(0, 6).forEach((s) => {
      const isNew = String(s.status || "Menunggu").toLowerCase() === "menunggu";
      entries.push({
        unread: isNew,
        targetTab: "tabSurat",
        title: `📄 Surat ${s.id || ""}: ${s.type || "Surat"} (${s.name || "Warga"})`,
        sub: `${s.address || "-"} • ${s.status || "Menunggu"}`,
      });
    });
    aspirasi.slice(0, 6).forEach((a) => {
      const isBaru = String(a.status || "Baru").toLowerCase() === "baru";
      entries.push({
        unread: isBaru,
        targetTab: "tabNotif",
        title: `💬 ${a.topic || "Aspirasi"}: ${a.name || "Warga"}`,
        sub: `${String(a.body || "").slice(0, 68)}${String(a.body || "").length > 68 ? "…" : ""} • ${a.status || "Baru"}`,
      });
    });

    if (!entries.length) {
      notifDropdownList.innerHTML = `<div class="notif-dd-empty">Belum ada notifikasi masuk.</div>`;
      return;
    }

    notifDropdownList.innerHTML = entries
      .map(
        (it) => `
      <button type="button" class="notif-dd-item${it.unread ? " unread" : ""}" data-go-tab="${it.targetTab}">
        <strong>${escapeHTML(it.title)}</strong>
        <span>${escapeHTML(it.sub)}</span>
      </button>`
      )
      .join("");

    notifDropdownList.querySelectorAll(".notif-dd-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (notifDropdown) notifDropdown.classList.remove("open");
        activateTab(btn.dataset.goTab || "tabNotif");
      });
    });
  }

  let currentSuratMode = localStorage.getItem("panancangan_surat_mode") || "manual";
  let cachedSuratList = [];
  let activePreviewSurat = null;

  const modeManualBtn = document.getElementById("modeManualBtn");
  const modeAutoBtn = document.getElementById("modeAutoBtn");
  const suratPreviewModal = document.getElementById("suratPreviewModal");
  const suratPreviewClose = document.getElementById("suratPreviewClose");
  const suratPaperContent = document.getElementById("suratPaperContent");
  const suratDriveLink = document.getElementById("suratDriveLink");
  const suratPrintBtn = document.getElementById("suratPrintBtn");
  const suratApproveSendBtn = document.getElementById("suratApproveSendBtn");

  function syncSuratModeUI() {
    if (modeManualBtn) modeManualBtn.classList.toggle("active", currentSuratMode === "manual");
    if (modeAutoBtn) modeAutoBtn.classList.toggle("active", currentSuratMode === "auto");
  }

  [modeManualBtn, modeAutoBtn].forEach((b) => {
    if (!b) return;
    b.addEventListener("click", () => {
      currentSuratMode = b.dataset.suratMode || "manual";
      localStorage.setItem("panancangan_surat_mode", currentSuratMode);
      syncSuratModeUI();
      renderAdminSurat(cachedSuratList);
      showToast(
        currentSuratMode === "auto"
          ? "Mode Otomatis aktif: klik Setujui langsung buat PDF & buka WA."
          : "Mode Manual aktif: tinjau isi surat dulu sebelum kirim WA."
      );
    });
  });
  syncSuratModeUI();

  function buildNomorSuratLocal(id) {
    const num = String(id || "001").replace(/[^\d]/g, "") || "001";
    const now = new Date();
    const romawi = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
    return `470/${num.padStart(3, "0")}/DS-PNC/${romawi[now.getMonth()] || "XII"}/${now.getFullYear()}`;
  }

  function buildOfficialSuratHtml(s, nomorSurat) {
    const info = typeof getInfoMap === "function" ? getInfoMap() : {};
    const kades = info.kepala_desa || "Kepala Desa Panancangan";
    const tglCetak = new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
    return `
      <div class="kop">
        <div class="kop-sub">PEMERINTAH KABUPATEN LEBAK<br/>KECAMATAN CIBADAK</div>
        <div class="kop-main">DESA PANANCANGAN</div>
        <div class="kop-addr">Alamat: Kantor Desa Panancangan, Kec. Cibadak, Kab. Lebak, Provinsi Banten 42357</div>
      </div>
      <div class="judul">
        <h4>${escapeHTML(s.type)}</h4>
        <div>Nomor: ${escapeHTML(nomorSurat || buildNomorSuratLocal(s.id))}</div>
      </div>
      <p>Yang bertanda tangan di bawah ini Kepala Desa Panancangan, Kecamatan Cibadak, Kabupaten Lebak, Provinsi Banten, dengan ini menerangkan bahwa:</p>
      <table class="bio">
        <tr><td class="lbl">Nama Lengkap</td><td>: <strong>${escapeHTML(s.name)}</strong></td></tr>
        <tr><td class="lbl">NIK</td><td>: ${escapeHTML(s.nik || "-")}</td></tr>
        <tr><td class="lbl">Alamat / Domisili</td><td>: ${escapeHTML(s.address || "-")}, Desa Panancangan, Kec. Cibadak, Kab. Lebak</td></tr>
        <tr><td class="lbl">Jenis Permohonan</td><td>: ${escapeHTML(s.type)}</td></tr>
        <tr><td class="lbl">Keperluan</td><td>: ${escapeHTML(s.purpose || "-")}</td></tr>
      </table>
      <p>Orang tersebut di atas benar merupakan warga Desa Panancangan, Kecamatan Cibadak, Kabupaten Lebak. Surat keterangan ini dibuat atas permohonan yang bersangkutan untuk dipergunakan sebagaimana mestinya.</p>
      <p>Demikian surat ini dibuat dengan sebenarnya agar dapat digunakan sesuai keperluan.</p>
      <div class="ttd">
        <div>Panancangan, ${escapeHTML(tglCetak)}</div>
        <div><strong>Kepala Desa Panancangan</strong></div>
        <div class="sp"></div>
        <div><strong><u>${escapeHTML(kades)}</u></strong></div>
      </div>`;
  }

  function buildSuratWaMessage(s, nomorSurat, pdfUrl) {
    const lines = [
      `Assalamu'alaikum / Halo Bapak/Ibu *${s.name}*,`,
      ``,
      `Pengajuan *${s.type}* Anda di Kantor Desa Panancangan telah *DISETUJUI* oleh Admin Desa.`,
      ``,
      `• Kode Pengajuan: *${s.id}*`,
      `• Nomor Surat: *${nomorSurat || buildNomorSuratLocal(s.id)}*`,
      `• Keperluan: ${s.purpose || "-"}`,
    ];
    if (pdfUrl) {
      lines.push(``, `Berikut adalah tautan surat resmi (PDF) yang Anda ajukan:`, pdfUrl);
    }
    lines.push(
      ``,
      `Silakan unduh surat di atas atau datang ke Kantor Desa Panancangan pada jam pelayanan untuk pengambilan/legalisasi basah.`,
      `Terima kasih — *Pemerintah Desa Panancangan, Kec. Cibadak, Kab. Lebak*.`
    );
    return lines.join("\n");
  }

  function closeSuratPreview() {
    if (suratPreviewModal) suratPreviewModal.classList.remove("open");
    activePreviewSurat = null;
  }
  if (suratPreviewClose) suratPreviewClose.addEventListener("click", closeSuratPreview);
  if (suratPreviewModal) {
    suratPreviewModal.addEventListener("click", (e) => {
      if (e.target === suratPreviewModal) closeSuratPreview();
    });
  }

  if (suratPrintBtn) {
    suratPrintBtn.addEventListener("click", () => {
      if (!suratPaperContent) return;
      const w = window.open("", "_blank", "width=820,height=920");
      if (!w) return;
      w.document.write(`<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"/><title>Cetak Surat Desa Panancangan</title><style>body{font-family:"Times New Roman",Times,serif;color:#111;margin:36px 48px;font-size:12pt;line-height:1.6}.kop{text-align:center;border-bottom:3px double #111;padding-bottom:10px;margin-bottom:18px}.kop-sub{font-size:13pt;font-weight:700}.kop-main{font-size:16pt;font-weight:700;letter-spacing:1px}.kop-addr{font-size:10pt;font-style:italic}.judul{text-align:center;margin:16px 0 18px}.judul h4{margin:0;font-size:13pt;text-decoration:underline;text-transform:uppercase}table.bio{width:100%;border-collapse:collapse;margin:12px 0 16px 14px}table.bio td{padding:4px 6px;vertical-align:top}table.bio td.lbl{width:165px}.ttd{width:240px;margin-left:auto;margin-top:34px;text-align:center}.ttd .sp{height:68px}</style></head><body>${suratPaperContent.innerHTML}</body></html>`);
      w.document.close();
      w.focus();
      w.print();
    });
  }

  if (suratApproveSendBtn) {
    suratApproveSendBtn.addEventListener("click", async () => {
      if (!activePreviewSurat) return;
      const s = activePreviewSurat;
      suratApproveSendBtn.disabled = true;
      suratApproveSendBtn.textContent = "Menyetujui & Menyiapkan WA...";
      let pdfUrl = s.pdfUrl || "";
      let nomorSurat = buildNomorSuratLocal(s.id);
      try {
        const res = await postToAppsScript({
          action: "approveAndGenerateSurat",
          password: getAuthPassword(),
          id: s.id,
        });
        if (res && res.ok) {
          if (res.pdfUrl) pdfUrl = res.pdfUrl;
          if (res.nomorSurat) nomorSurat = res.nomorSurat;
        }
      } catch {}

      const note = `Surat disetujui (${nomorSurat}). Silakan cek WhatsApp Anda atau ambil di Kantor Desa.`;
      const local = getSuratList().map((x) =>
        x.id === s.id ? { ...x, status: "Siap Diambil", note, pdfUrl } : x
      );
      saveSuratList(local);

      const waUrl = buildWaLink(s.contact || "", buildSuratWaMessage(s, nomorSurat, pdfUrl));
      window.open(waUrl, "_blank", "noopener,noreferrer");

      suratApproveSendBtn.disabled = false;
      suratApproveSendBtn.textContent = "✅ Setujui & Kirim ke WA Pemohon";
      closeSuratPreview();
      showToast(
        pdfUrl
          ? "Surat PDF siap & link auto-download sudah masuk ke WA!"
          : "WA dibuka! (Update & deploy ulang Apps Script agar link PDF otomatis masuk ke WA)"
      );
      loadNotifications();
    });
  }

  function renderAdminSurat(suratList) {
    cachedSuratList = Array.isArray(suratList) ? suratList : [];
    if (!adminSuratList) return;
    if (!cachedSuratList.length) {
      adminSuratList.innerHTML = `<p class="section-sub">Belum ada pengajuan surat masuk.</p>`;
      return;
    }
    adminSuratList.innerHTML = cachedSuratList
      .map((s) => {
        const isWait = String(s.status || "Menunggu").toLowerCase() === "menunggu";
        const primaryBtn =
          currentSuratMode === "auto"
            ? `<button type="button" class="btn btn-wa btn-sm surat-auto-btn">⚡ Setujui &amp; Kirim WA Otomatis</button>`
            : `<button type="button" class="btn btn-primary btn-sm surat-preview-btn">👁️ Buat &amp; Tinjau Surat</button>`;
        return `
        <div class="notif-card${isWait ? " is-new" : ""}" data-surat-id="${escapeHTML(s.id)}">
          <div class="aspirasi-head">
            <span class="badge">${escapeHTML(s.id)} • ${escapeHTML(s.type)}</span>
            <span class="status-pill ${
              String(s.status).toLowerCase().includes("siap")
                ? "status-selesai"
                : String(s.status).toLowerCase().includes("proses")
                ? "status-proses"
                : "status-baru"
            }">${escapeHTML(s.status || "Menunggu")}</span>
          </div>
          <strong style="font-size:15.5px;">${escapeHTML(s.name)}</strong>
          <span style="font-size:12.5px; color:var(--text-muted);">
            NIK: <strong>${escapeHTML(s.nik || "-")}</strong> • WA: <strong>${escapeHTML(s.contact || "-")}</strong> • ${formatDateID(s.date)}
          </span>
          <span style="font-size:12.5px; color:var(--text-muted);">Alamat: ${escapeHTML(s.address || "-")}</span>
          <p class="aspirasi-body">Keperluan: ${escapeHTML(s.purpose || "-")}</p>
          ${
            s.pdfUrl
              ? `<a href="${escapeHTML(s.pdfUrl)}" target="_blank" rel="noopener noreferrer" style="font-size:13px; color:var(--pink-deep); font-weight:700;">📄 Buka File Surat PDF di Google Drive →</a>`
              : ""
          }
          <div class="form-grid" style="margin-top:6px;">
            <div class="form-group">
              <label>Status Pengajuan</label>
              <select class="form-control surat-status-select">
                <option value="Menunggu"${s.status === "Menunggu" ? " selected" : ""}>Menunggu</option>
                <option value="Diproses"${s.status === "Diproses" ? " selected" : ""}>Diproses</option>
                <option value="Siap Diambil"${s.status === "Siap Diambil" ? " selected" : ""}>Siap Diambil</option>
                <option value="Ditolak"${s.status === "Ditolak" ? " selected" : ""}>Ditolak</option>
              </select>
            </div>
            <div class="form-group">
              <label>Catatan untuk Pemohon (Tampil di Web)</label>
              <input type="text" class="form-control surat-note-input" value="${escapeHTML(s.note || "")}" placeholder="Contoh: Surat siap diambil, bawa KK asli..." />
            </div>
          </div>
          <div class="notif-actions">
            ${primaryBtn}
            <button type="button" class="btn btn-outline btn-sm surat-save-btn">Simpan Status</button>
            <button type="button" class="btn btn-danger btn-sm surat-del-btn">Hapus</button>
          </div>
        </div>`;
      })
      .join("");

    adminSuratList.querySelectorAll(".notif-card").forEach((card) => {
      const id = card.dataset.suratId;
      const suratObj = cachedSuratList.find((x) => x.id === id);

      // MODE MANUAL: Buat & Tinjau Surat dulu
      const prevBtn = card.querySelector(".surat-preview-btn");
      if (prevBtn && suratObj) {
        prevBtn.addEventListener("click", async () => {
          prevBtn.disabled = true;
          prevBtn.textContent = "Membuat Draft Surat...";
          let pdfUrl = suratObj.pdfUrl || "";
          let nomorSurat = buildNomorSuratLocal(suratObj.id);
          try {
            const res = await postToAppsScript({
              action: "generateSurat",
              password: getAuthPassword(),
              id,
            });
            if (res && res.ok) {
              if (res.pdfUrl) pdfUrl = res.pdfUrl;
              if (res.nomorSurat) nomorSurat = res.nomorSurat;
            }
          } catch {}
          prevBtn.disabled = false;
          prevBtn.textContent = "👁️ Buat & Tinjau Surat";

          activePreviewSurat = { ...suratObj, pdfUrl };
          if (suratPaperContent) suratPaperContent.innerHTML = buildOfficialSuratHtml(activePreviewSurat, nomorSurat);
          if (suratDriveLink) {
            if (pdfUrl) {
              suratDriveLink.href = pdfUrl;
              suratDriveLink.style.display = "inline-flex";
            } else {
              suratDriveLink.style.display = "none";
            }
          }
          if (suratPreviewModal) suratPreviewModal.classList.add("open");
        });
      }

      // MODE OTOMATIS: 1 Klik langsung buat PDF, setujui & buka WA pemohon
      const autoBtn = card.querySelector(".surat-auto-btn");
      if (autoBtn && suratObj) {
        autoBtn.addEventListener("click", async () => {
          autoBtn.disabled = true;
          autoBtn.textContent = "Membuat PDF & Menyiapkan WA...";
          let pdfUrl = suratObj.pdfUrl || "";
          let nomorSurat = buildNomorSuratLocal(suratObj.id);
          try {
            const res = await postToAppsScript({
              action: "approveAndGenerateSurat",
              password: getAuthPassword(),
              id,
            });
            if (res && res.ok) {
              if (res.pdfUrl) pdfUrl = res.pdfUrl;
              if (res.nomorSurat) nomorSurat = res.nomorSurat;
            }
          } catch {}

          const note = `Surat disetujui (${nomorSurat}). Silakan cek WhatsApp Anda atau ambil di Kantor Desa.`;
          const local = getSuratList().map((x) =>
            x.id === id ? { ...x, status: "Siap Diambil", note, pdfUrl } : x
          );
          saveSuratList(local);

          const waUrl = buildWaLink(suratObj.contact || "", buildSuratWaMessage(suratObj, nomorSurat, pdfUrl));
          window.open(waUrl, "_blank", "noopener,noreferrer");
          showToast(
            pdfUrl
              ? "Surat PDF dibuat & link auto-download sudah masuk ke WA!"
              : "WA dibuka! (Update & deploy ulang Apps Script agar link PDF otomatis masuk ke WA)"
          );
          loadNotifications();
        });
      }

      card.querySelector(".surat-save-btn").addEventListener("click", async (e) => {
        const btn = e.currentTarget;
        const status = card.querySelector(".surat-status-select").value;
        const note = card.querySelector(".surat-note-input").value.trim();
        btn.disabled = true;
        btn.textContent = "Menyimpan...";
        try {
          await postToAppsScript({
            action: "updateSurat",
            password: getAuthPassword(),
            id,
            status,
            note,
          });
        } catch {}
        const local = getSuratList().map((x) => (x.id === id ? { ...x, status, note } : x));
        saveSuratList(local);
        showToast("Status surat disimpan!");
        loadNotifications();
      });

      card.querySelector(".surat-del-btn").addEventListener("click", async () => {
        try {
          await postToAppsScript({
            action: "deleteSurat",
            password: getAuthPassword(),
            id,
          });
        } catch {}
        saveSuratList(getSuratList().filter((x) => x.id !== id));
        showToast("Data pengajuan surat dihapus.");
        loadNotifications();
      });
    });
  }

  async function loadNotifications() {
    if (!notifPendingNewsList || !notifAspirasiList) return;
    let pendingNews = [];
    let aspirasi = typeof getAspirasiList === "function" ? getAspirasiList() : [];
    let suratList = typeof getSuratList === "function" ? getSuratList() : [];

    try {
      const res = await postToAppsScript({
        action: "getNotifications",
        password: getAuthPassword(),
      });
      if (res && res.ok) {
        pendingNews = Array.isArray(res.pendingNews) ? res.pendingNews : [];
        if (Array.isArray(res.aspirasi)) {
          aspirasi = res.aspirasi;
          saveAspirasiList(aspirasi);
        }
        if (Array.isArray(res.surat)) {
          suratList = res.surat;
          saveSuratList(suratList);
        }
      }
    } catch (err) {
      console.warn("Gagal memuat notifikasi:", err);
    }

    const newAspCount = aspirasi.filter((a) => String(a.status || "Baru").toLowerCase() === "baru").length;
    const newSuratCount = suratList.filter((s) => String(s.status || "Menunggu").toLowerCase() === "menunggu").length;
    updateNotifBadge(pendingNews.length + newAspCount + newSuratCount);
    renderNotifDropdown(pendingNews, aspirasi, suratList);
    renderAdminSurat(suratList);

    // Render Berita Pending
    if (!pendingNews.length) {
      notifPendingNewsList.innerHTML = `<p class="section-sub">Tidak ada berita baru yang menunggu persetujuan.</p>`;
    } else {
      notifPendingNewsList.innerHTML = pendingNews
        .map(
          (n) => `
        <div class="notif-card is-new">
          <div class="aspirasi-head">
            <span class="badge">${escapeHTML(n.category)}</span>
            <span class="status-pill status-baru">Menunggu Tinjauan</span>
          </div>
          <strong style="font-size:16px;">${escapeHTML(n.title)}</strong>
          <span style="font-size:12.5px; color:var(--text-muted);">${formatDateID(n.date)}</span>
          <p class="aspirasi-body">${escapeHTML(n.content || n.excerpt || "-")}</p>
          ${
            n.imageUrl
              ? `<a href="${escapeHTML(n.imageUrl)}" target="_blank" rel="noopener noreferrer" style="font-size:13px; color:var(--pink-deep); font-weight:700;">Lihat Foto Lampiran →</a>`
              : ""
          }
          <div class="notif-actions">
            <button type="button" class="btn btn-wa btn-sm" data-approve-row="${n.row}">✅ Setujui &amp; Terbitkan</button>
            <button type="button" class="btn btn-danger btn-sm" data-reject-row="${n.row}">❌ Tolak</button>
          </div>
        </div>`
        )
        .join("");

      notifPendingNewsList.querySelectorAll("[data-approve-row]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          btn.disabled = true;
          await postToAppsScript({
            action: "setNewsStatus",
            password: getAuthPassword(),
            row: Number(btn.dataset.approveRow),
            status: "Terbit",
          });
          showToast("Berita disetujui & diterbitkan!");
          loadNotifications();
          refreshFromCloud();
        });
      });

      notifPendingNewsList.querySelectorAll("[data-reject-row]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          btn.disabled = true;
          await postToAppsScript({
            action: "setNewsStatus",
            password: getAuthPassword(),
            row: Number(btn.dataset.rejectRow),
            status: "Tolak",
          });
          showToast("Berita ditolak.");
          loadNotifications();
        });
      });
    }

    // Render Aspirasi & Pengaduan Warga
    if (!aspirasi.length) {
      notifAspirasiList.innerHTML = `<p class="section-sub">Belum ada pengaduan atau aspirasi warga.</p>`;
    } else {
      notifAspirasiList.innerHTML = aspirasi
        .map((a) => {
          const st = String(a.status || "Baru");
          const isNew = st.toLowerCase() === "baru";
          const stClass = st.toLowerCase().includes("selesai")
            ? "status-selesai"
            : st.toLowerCase().includes("tinjau")
              ? "status-ditinjau"
              : "status-baru";
          return `
        <div class="notif-card${isNew ? " is-new" : ""}">
          <div class="aspirasi-head">
            <span class="badge">${escapeHTML(a.topic || "Saran / Aspirasi")}</span>
            <span class="status-pill ${stClass}">${escapeHTML(st)}</span>
          </div>
          <p class="aspirasi-body">${escapeHTML(a.body)}</p>
          <span style="font-size:12.5px; color:var(--text-muted);">
            <strong>${escapeHTML(a.name || "Warga")}</strong> • Kontak: ${escapeHTML(a.contact || "(Privat)")} • ${formatDateID(a.date)}
          </span>
          <div class="form-grid" style="margin-top:4px;">
            <div class="form-group">
              <label>Status</label>
              <select class="form-control" data-asp-status="${escapeHTML(a.id)}">
                <option value="Baru"${st === "Baru" ? " selected" : ""}>Baru</option>
                <option value="Ditinjau"${st === "Ditinjau" ? " selected" : ""}>Ditinjau</option>
                <option value="Selesai"${st === "Selesai" ? " selected" : ""}>Selesai</option>
              </select>
            </div>
            <div class="form-group">
              <label>Tanggapan Admin (Tampil Publik)</label>
              <input type="text" class="form-control" data-asp-reply="${escapeHTML(a.id)}" value="${escapeHTML(a.reply || "")}" placeholder="Tulis tanggapan resmi..." />
            </div>
          </div>
          <div class="notif-actions">
            <button type="button" class="btn btn-primary btn-sm" data-save-asp="${escapeHTML(a.id)}">Simpan Tanggapan</button>
            <button type="button" class="btn btn-danger btn-sm" data-del-asp="${escapeHTML(a.id)}">Hapus</button>
          </div>
        </div>`;
        })
        .join("");

      notifAspirasiList.querySelectorAll("[data-save-asp]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const id = btn.dataset.saveAsp;
          const status = notifAspirasiList.querySelector(`[data-asp-status="${CSS.escape(id)}"]`).value;
          const reply = notifAspirasiList.querySelector(`[data-asp-reply="${CSS.escape(id)}"]`).value.trim();
          btn.disabled = true;
          await postToAppsScript({
            action: "updateAspirasi",
            password: getAuthPassword(),
            id,
            status,
            reply,
          });
          showToast("Tanggapan & status aspirasi disimpan!");
          loadNotifications();
        });
      });

      notifAspirasiList.querySelectorAll("[data-del-asp]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const id = btn.dataset.delAsp;
          btn.disabled = true;
          await postToAppsScript({
            action: "deleteAspirasi",
            password: getAuthPassword(),
            id,
          });
          showToast("Aspirasi dihapus.");
          loadNotifications();
        });
      });
    }
  }

  if (refreshNotifBtn) {
    refreshNotifBtn.addEventListener("click", () => {
      loadNotifications();
      showToast("Notifikasi diperbarui.");
    });
  }

  function syncAuthUI() {
    if (isLoggedIn()) {
      loginSection.style.display = "none";
      dashboardSection.style.display = "flex";
      logoutBtn.style.display = "inline-flex";
      if (notifBellWrap) notifBellWrap.style.display = "inline-flex";
      refreshFromCloud();
    } else {
      loginSection.style.display = "flex";
      dashboardSection.style.display = "none";
      logoutBtn.style.display = "none";
      if (notifBellWrap) notifBellWrap.style.display = "none";
      if (notifDropdown) notifDropdown.classList.remove("open");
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
  if (location.hash === "#surat") activateTab("tabSurat");
  if (location.hash === "#notif") activateTab("tabNotif");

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
