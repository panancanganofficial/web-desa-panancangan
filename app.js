// ============================================================
// Interaktivitas Multi-Halaman — Desa Panancangan (Cibadak, Lebak)
// ============================================================

(function () {
  const toastEl = document.getElementById("toast");
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => toastEl.classList.remove("show"), 2600);
  }

  // Mobile nav toggle
  const menuToggle = document.getElementById("menuToggle");
  const mobileNav = document.getElementById("mobileNav");
  if (menuToggle && mobileNav) {
    menuToggle.addEventListener("click", () => {
      mobileNav.classList.toggle("open");
    });
    mobileNav.querySelectorAll("a").forEach((a) => {
      a.addEventListener("click", () => mobileNav.classList.remove("open"));
    });
  }

  // Contact WA button if present
  const contactWaBtn = document.getElementById("contactWaBtn");
  if (contactWaBtn) {
    contactWaBtn.href = buildWaLink(
      VILLAGE_INFO.whatsappAdmin,
      "Halo Admin Desa Panancangan (Kec. Cibadak, Kab. Lebak), saya ingin menanyakan informasi terkait desa / UMKM."
    );
  }

  // Dynamic stats (Beranda)
  const statUmkmCount = document.getElementById("statUmkmCount");
  const statNewsCount = document.getElementById("statNewsCount");
  if (statUmkmCount && typeof getUmkmList === "function") statUmkmCount.textContent = getUmkmList().length + "+";
  if (statNewsCount && typeof getNewsList === "function") statNewsCount.textContent = String(getNewsList().length);

  // Placeholder SVG
  const photoIconSVG = `
    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="4" stroke="#E879A0" stroke-width="1.8"/>
      <circle cx="8.5" cy="8.5" r="1.5" fill="#E879A0"/>
      <path d="M3 16l5-5 4 4 3-3 6 6" stroke="#C94B7C" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`;

  function renderFilterPills(container, categories, activeCat, onSelect) {
    if (!container) return;
    container.innerHTML = "";
    categories.forEach((cat) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "filter-pill" + (cat === activeCat ? " active" : "");
      btn.textContent = cat;
      btn.addEventListener("click", () => onSelect(cat));
      container.appendChild(btn);
    });
  }

  // ---------- UMKM Rendering ----------
  const umkmGrid = document.getElementById("umkmGrid");
  const umkmFilterBar = document.getElementById("umkmFilterBar");
  const umkmLimit = umkmGrid ? Number(umkmGrid.dataset.limit || 0) : 0;
  let activeUmkmCat = "Semua";

  function renderUmkm() {
    if (!umkmGrid) return;
    const list = getUmkmList();
    if (statUmkmCount) statUmkmCount.textContent = list.length + "+";

    const categories = ["Semua", ...new Set(list.map((x) => x.category).filter(Boolean))];
    if (!categories.includes(activeUmkmCat)) activeUmkmCat = "Semua";

    if (umkmFilterBar) {
      renderFilterPills(umkmFilterBar, categories, activeUmkmCat, (cat) => {
        activeUmkmCat = cat;
        renderUmkm();
      });
    }

    let filtered = activeUmkmCat === "Semua" ? list : list.filter((x) => x.category === activeUmkmCat);
    if (umkmLimit > 0) filtered = filtered.slice(0, umkmLimit);

    if (!filtered.length) {
      umkmGrid.innerHTML = `<p class="section-sub">Belum ada produk UMKM pada kategori ini.</p>`;
      return;
    }

    umkmGrid.innerHTML = filtered
      .map((item) => {
        const waUrl = buildWaLink(
          item.whatsapp || VILLAGE_INFO.whatsappAdmin,
          `Halo, saya tertarik memesan *${item.name}* (${formatRupiah(item.price)}${item.unit ? " " + item.unit : ""}) dari UMKM Desa Panancangan.`
        );
        const imgSrc = item.imageUrl ? convertDriveImageUrl(item.imageUrl) : "";
        const media = imgSrc
          ? `<img src="${escapeHTML(imgSrc)}" alt="${escapeHTML(item.name)}" loading="lazy" />`
          : `${photoIconSVG}<span>Foto: ${escapeHTML(item.category)}</span>`;
        return `
          <article class="product-card">
            <div class="card-photo">${media}</div>
            <div class="card-meta">
              <span class="badge">${escapeHTML(item.category)}</span>
              <span class="price">${formatRupiah(item.price)} ${escapeHTML(item.unit || "")}</span>
            </div>
            <h3>${escapeHTML(item.name)}</h3>
            <p>${escapeHTML(item.desc)}</p>
            <a href="${waUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-wa btn-sm btn-full">
              Pesan via WhatsApp
            </a>
          </article>`;
      })
      .join("");
  }

  // ---------- News Rendering ----------
  const newsGrid = document.getElementById("newsGrid");
  const newsFilterBar = document.getElementById("newsFilterBar");
  const newsSearchInput = document.getElementById("newsSearch");
  const newsLimit = newsGrid ? Number(newsGrid.dataset.limit || 0) : 0;
  let activeNewsCat = "Semua";
  let newsQuery = "";

  function renderNews() {
    if (!newsGrid) return;
    const list = getNewsList().sort((a, b) => String(b.date).localeCompare(String(a.date)));
    if (statNewsCount) statNewsCount.textContent = String(list.length);

    const categories = ["Semua", ...new Set(list.map((x) => x.category).filter(Boolean))];
    if (!categories.includes(activeNewsCat)) activeNewsCat = "Semua";

    if (newsFilterBar) {
      renderFilterPills(newsFilterBar, categories, activeNewsCat, (cat) => {
        activeNewsCat = cat;
        renderNews();
      });
    }

    let filtered = activeNewsCat === "Semua" ? list : list.filter((x) => x.category === activeNewsCat);
    if (newsQuery) {
      const q = newsQuery.toLowerCase();
      filtered = filtered.filter(
        (x) =>
          String(x.title).toLowerCase().includes(q) ||
          String(x.excerpt).toLowerCase().includes(q) ||
          String(x.category).toLowerCase().includes(q)
      );
    }
    if (newsLimit > 0) filtered = filtered.slice(0, newsLimit);

    if (!filtered.length) {
      newsGrid.innerHTML = `<p class="section-sub">Tidak ada berita yang cocok dengan filter atau pencarian ini.</p>`;
      return;
    }

    const fallbackNewsPhoto = "assets/hero-desa.jpg";

    newsGrid.innerHTML = filtered
      .map((item) => {
        const imgSrc = item.imageUrl ? convertDriveImageUrl(item.imageUrl) : fallbackNewsPhoto;
        const media = `<img src="${escapeHTML(imgSrc)}" alt="${escapeHTML(item.title)}" loading="lazy" />`;
        const detailHref = `berita-detail.html?id=${encodeURIComponent(item.id)}`;
        return `
          <article class="news-card">
            <a href="${detailHref}" class="card-photo">${media}</a>
            <div class="news-meta">
              <span class="badge badge-white">${escapeHTML(item.category)}</span>
              <span class="news-date">${formatDateID(item.date)}</span>
            </div>
            <h3><a href="${detailHref}">${escapeHTML(item.title)}</a></h3>
            <p>${escapeHTML(item.excerpt)}</p>
            <a href="${detailHref}" class="read-more">Baca selengkapnya →</a>
          </article>`;
      })
      .join("");
  }

  // ---------- Halaman Detail Berita (berita-detail.html) ----------
  const detailTitle = document.getElementById("detailTitle");
  const relatedNewsGrid = document.getElementById("relatedNewsGrid");

  function renderArticleDetail() {
    if (!detailTitle) return;
    const params = new URLSearchParams(window.location.search);
    const targetId = params.get("id") || "";
    const list = getNewsList().sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const item = list.find((n) => n.id === targetId) || list[0];

    const detailCategory = document.getElementById("detailCategory");
    const detailDate = document.getElementById("detailDate");
    const detailImage = document.getElementById("detailImage");
    const detailContent = document.getElementById("detailContent");
    const breadcrumbTitle = document.getElementById("breadcrumbTitle");
    const detailUmkmCta = document.getElementById("detailUmkmCta");
    const detailShareWa = document.getElementById("detailShareWa");

    if (!item) {
      detailCategory.textContent = "Informasi";
      detailTitle.textContent = "Berita tidak ditemukan";
      detailContent.innerHTML = "<p>Berita yang Anda cari belum tersedia atau telah dihapus.</p>";
      return;
    }

    document.title = `${item.title} — Desa Panancangan`;
    if (breadcrumbTitle) breadcrumbTitle.textContent = item.title;
    detailCategory.textContent = item.category;
    detailDate.textContent = formatDateID(item.date);
    detailTitle.textContent = item.title;

    const imgSrc = item.imageUrl ? convertDriveImageUrl(item.imageUrl) : "assets/hero-desa.jpg";
    detailImage.src = imgSrc;
    detailImage.alt = item.title;
    detailImage.style.display = "block";

    const fullText = String(item.content || item.excerpt || "").trim();
    const paragraphs = fullText.split(/\n+/).filter((p) => p.trim() !== "");
    detailContent.innerHTML = paragraphs.map((p) => `<p>${escapeHTML(p.trim())}</p>`).join("");

    if (detailUmkmCta) {
      const isUmkm = String(item.category || "").toLowerCase().includes("umkm");
      detailUmkmCta.style.display = isUmkm ? "inline-flex" : "none";
    }

    if (detailShareWa) {
      const shareText = `*${item.title}* (${item.category} • ${formatDateID(item.date)})\n\n${item.excerpt}\n\nBaca selengkapnya: ${window.location.href}`;
      detailShareWa.href = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
    }

    if (relatedNewsGrid) {
      const others = list.filter((n) => n.id !== item.id).slice(0, 3);
      relatedNewsGrid.innerHTML = others
        .map((n) => {
          const rImg = n.imageUrl ? convertDriveImageUrl(n.imageUrl) : "assets/hero-desa.jpg";
          const href = `berita-detail.html?id=${encodeURIComponent(n.id)}`;
          return `
            <article class="news-card">
              <a href="${href}" class="card-photo"><img src="${escapeHTML(rImg)}" alt="${escapeHTML(n.title)}" loading="lazy" /></a>
              <div class="news-meta">
                <span class="badge badge-white">${escapeHTML(n.category)}</span>
                <span class="news-date">${formatDateID(n.date)}</span>
              </div>
              <h3><a href="${href}">${escapeHTML(n.title)}</a></h3>
              <p>${escapeHTML(n.excerpt)}</p>
              <a href="${href}" class="read-more">Baca selengkapnya →</a>
            </article>`;
        })
        .join("");
    }
  }

  if (newsSearchInput) {
    newsSearchInput.addEventListener("input", (e) => {
      newsQuery = e.target.value.trim();
      renderNews();
    });
  }

  // ---------- Modal Baca Berita ----------
  const newsModal = document.getElementById("newsModal");
  const modalClose = document.getElementById("modalClose");
  const modalCategory = document.getElementById("modalCategory");
  const modalDate = document.getElementById("modalDate");
  const modalTitle = document.getElementById("modalTitle");
  const modalBody = document.getElementById("modalBody");
  const modalImageWrap = document.getElementById("modalImageWrap");
  const modalImage = document.getElementById("modalImage");
  const modalUmkmCta = document.getElementById("modalUmkmCta");

  function openNewsModal(id) {
    if (!newsModal) return;
    const item = getNewsList().find((n) => n.id === id);
    if (!item) return;
    modalCategory.textContent = item.category;
    modalDate.textContent = formatDateID(item.date);
    modalTitle.textContent = item.title;
    modalBody.textContent = item.content || item.excerpt;
    if (item.imageUrl) {
      modalImage.src = convertDriveImageUrl(item.imageUrl);
      modalImageWrap.style.display = "block";
    } else {
      modalImageWrap.style.display = "none";
    }
    if (modalUmkmCta) {
      const isUmkm = String(item.category || "").toLowerCase().includes("umkm");
      modalUmkmCta.style.display = isUmkm ? "block" : "none";
    }
    newsModal.classList.add("open");
    document.body.style.overflow = "hidden";
  }

  function closeNewsModal() {
    if (!newsModal) return;
    newsModal.classList.remove("open");
    document.body.style.overflow = "";
  }

  if (modalClose) modalClose.addEventListener("click", closeNewsModal);
  if (newsModal) {
    newsModal.addEventListener("click", (e) => {
      if (e.target === newsModal) closeNewsModal();
    });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && newsModal && newsModal.classList.contains("open")) {
      closeNewsModal();
    }
  });

  // ---------- Bilik Pengaduan & Aspirasi Publik (kontak.html) ----------
  const contactForm = document.getElementById("contactForm");
  const aspirasiGrid = document.getElementById("aspirasiGrid");
  const aspirasiFilterBar = document.getElementById("aspirasiFilterBar");
  const aspirasiLimit = aspirasiGrid ? Number(aspirasiGrid.dataset.limit || 0) : 0;
  let activeAspirasiStatus = "Semua";

  function statusClass(status) {
    const s = String(status || "Baru").toLowerCase();
    if (s.includes("selesai")) return "status-selesai";
    if (s.includes("tinjau") || s.includes("proses")) return "status-ditinjau";
    return "status-baru";
  }

  function renderAspirasiPublic() {
    if (!aspirasiGrid || typeof getAspirasiList !== "function") return;
    const list = getAspirasiList();
    const statuses = ["Semua", "Baru", "Ditinjau", "Selesai"];

    if (aspirasiFilterBar) {
      renderFilterPills(aspirasiFilterBar, statuses, activeAspirasiStatus, (st) => {
        activeAspirasiStatus = st;
        renderAspirasiPublic();
      });
    }

    let filtered =
      activeAspirasiStatus === "Semua"
        ? list
        : list.filter((a) => String(a.status || "Baru").toLowerCase() === activeAspirasiStatus.toLowerCase());
    if (aspirasiLimit > 0) filtered = filtered.slice(0, aspirasiLimit);

    if (!filtered.length) {
      aspirasiGrid.innerHTML = `<p class="section-sub" style="grid-column:1/-1; text-align:center;">Belum ada pengaduan atau aspirasi pada kategori ini.</p>`;
      return;
    }

    aspirasiGrid.innerHTML = filtered
      .map(
        (a) => `
      <article class="aspirasi-card">
        <div class="aspirasi-head">
          <span class="badge">${escapeHTML(a.topic || "Saran / Aspirasi")}</span>
          <span class="status-pill ${statusClass(a.status)}">${escapeHTML(a.status || "Baru")}</span>
        </div>
        <p class="aspirasi-body">${escapeHTML(a.body)}</p>
        <div class="aspirasi-meta">Oleh ${escapeHTML(a.name || "Warga")} • ${formatDateID(a.date)}</div>
        ${
          a.reply
            ? `<div class="aspirasi-reply"><strong>Tanggapan Pemerintah Desa:</strong>${escapeHTML(a.reply)}</div>`
            : ""
        }
      </article>`
      )
      .join("");
  }

  if (contactForm) {
    contactForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const submitBtn = document.getElementById("msgSubmitBtn");
      const name = document.getElementById("msgName").value.trim();
      const contact = document.getElementById("msgContact").value.trim();
      const topic = document.getElementById("msgTopic").value;
      const body = document.getElementById("msgBody").value.trim();

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Mengirim...";
      }

      const fallbackItem = {
        id: "asp-" + Date.now(),
        date: new Date().toISOString().slice(0, 10),
        name,
        topic,
        body,
        status: "Baru",
        reply: "",
      };

      let savedItem = fallbackItem;
      let synced = false;
      try {
        if (typeof postToAppsScript === "function") {
          const res = await postToAppsScript({
            action: "addAspirasi",
            item: { name, contact, topic, body },
          });
          if (res && res.ok) {
            synced = true;
            if (res.item) savedItem = res.item;
          }
        }
      } catch (err) {
        console.warn("Gagal kirim ke Apps Script:", err);
      }

      if (typeof getAspirasiList === "function") {
        const list = getAspirasiList();
        list.unshift(savedItem);
        saveAspirasiList(list);
        renderAspirasiPublic();
      }

      contactForm.reset();
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = "Kirim ke Bilik Pengaduan";
      }
      showToast(
        synced
          ? "Aspirasi terkirim ke desa & sudah tampil di daftar publik!"
          : "Aspirasi tersimpan sementara di browser."
      );
    });
  }

  // Terapkan data dinamis InfoDesa (Profil, Perangkat, Penduduk, Kontak, Foto)
  function applyInfoMap(map) {
    if (!map || typeof map !== "object") return;

    // 1. Update semua elemen teks bertanda data-info
    document.querySelectorAll("[data-info]").forEach((el) => {
      const key = el.dataset.info;
      if (map[key]) {
        el.textContent = map[key];
      }
    });

    // 2. Update foto bertanda data-info-img (otomatis convert link Google Drive)
    document.querySelectorAll("[data-info-img]").forEach((el) => {
      const key = el.dataset.infoImg;
      if (map[key]) {
        const imgUrl = convertDriveImageUrl(map[key]);
        if (el.tagName === "IMG") {
          el.src = imgUrl;
        } else {
          el.innerHTML = `<img src="${escapeHTML(imgUrl)}" alt="Foto" style="width:100%;height:100%;object-fit:cover;" />`;
        }
      }
    });

    // 3. Update daftar kampung (dipisah koma di InfoDesa)
    document.querySelectorAll("[data-info-chips]").forEach((el) => {
      const key = el.dataset.infoChips;
      if (map[key]) {
        const items = String(map[key])
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
        if (items.length) {
          el.innerHTML = items.map((name) => `<span class="chip">${escapeHTML(name)}</span>`).join("");
        }
      }
    });

    // 4. Update peta Google Maps iframe jika koordinat_maps diisi
    if (map.koordinat_maps) {
      const q = encodeURIComponent(map.koordinat_maps.trim());
      document.querySelectorAll("[data-info-map]").forEach((iframe) => {
        iframe.src = `https://www.google.com/maps?q=${q}&z=15&output=embed`;
      });
      document.querySelectorAll("[data-info-map-link]").forEach((a) => {
        a.href = `https://www.google.com/maps?q=${q}`;
      });
    }

    // 5. Update link WhatsApp Admin jika nomor WA berubah di InfoDesa
    if (contactWaBtn) {
      const waNum = map.whatsapp_admin || VILLAGE_INFO.whatsappAdmin;
      contactWaBtn.href = buildWaLink(
        waNum,
        "Halo Admin Desa Panancangan (Kec. Cibadak, Kab. Lebak), saya ingin menanyakan informasi terkait layanan desa."
      );
    }
  }

  // Render Bagan Struktur Pemerintahan Desa secara dinamis (profil.html)
  const orgChartContainer = document.getElementById("orgChartContainer");
  const defaultAvatarSvg = `
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="12" cy="8" r="4" fill="#C94B7C"/>
      <path d="M4 20c0-3.8 3.6-6.5 8-6.5s8 2.7 8 6.5" fill="#E879A0"/>
    </svg>`;

  function renderOrgChart() {
    if (!orgChartContainer) return;
    const list = getStrukturList();
    const infoMap = getInfoMap();

    // Sinkronkan nama & foto dari InfoDesa jika masih memakai item default
    const enriched = list.map((item) => {
      const copy = { ...item };
      if (copy.id === "st-1") {
        if (infoMap.kepala_desa && copy.name === "Kepala Desa Panancangan") copy.name = infoMap.kepala_desa;
        if (infoMap.foto_kepala_desa && !copy.photo) copy.photo = infoMap.foto_kepala_desa;
      } else if (copy.id === "st-2") {
        if (infoMap.sekretaris_desa && copy.name === "Sekretariat Desa") copy.name = infoMap.sekretaris_desa;
        if (infoMap.foto_sekretaris_desa && !copy.photo) copy.photo = infoMap.foto_sekretaris_desa;
      } else if (copy.id === "st-3") {
        if (infoMap.ketua_bpd && copy.name === "Ketua BPD") copy.name = infoMap.ketua_bpd;
        if (infoMap.foto_ketua_bpd && !copy.photo) copy.photo = infoMap.foto_ketua_bpd;
      }
      return copy;
    });

    const levels = [...new Set(enriched.map((x) => Number(x.level || 1)))].sort((a, b) => a - b);
    const levelLabels = {
      1: "",
      2: "",
      3: "Kepala Urusan (Kaur)",
      4: "Kepala Seksi (Kasi) & Kewilayahan",
    };

    orgChartContainer.innerHTML = levels
      .map((lvl, idx) => {
        const items = enriched.filter((x) => Number(x.level || 1) === lvl);
        const connector = idx > 0 ? `<div class="org-connector-v"></div>` : "";
        const label = levelLabels[lvl] ? `<div class="org-group-label">${escapeHTML(levelLabels[lvl])}</div>` : "";
        const branchWidth = items.length === 2 ? ' style="width:min(70%, 340px);"' : "";
        const branch = items.length > 1 ? `<div class="org-branch-bar"${branchWidth}></div>` : "";

        const cardsHtml = items
          .map((item) => {
            const isHead = lvl === 1;
            const photoUrl = item.photo ? convertDriveImageUrl(item.photo) : "";
            const hasAvatar = Boolean(photoUrl) || Boolean(item.showPhoto);
            const avatarHtml = hasAvatar
              ? `<div class="org-avatar" aria-hidden="true">${
                  photoUrl
                    ? `<img src="${escapeHTML(photoUrl)}" alt="${escapeHTML(item.name)}" style="width:100%;height:100%;object-fit:cover;" />`
                    : defaultAvatarSvg
                }</div>`
              : "";
            return `
              <div class="org-card${isHead ? " org-head" : ""}">
                ${avatarHtml}
                <span class="org-role">${escapeHTML(item.role)}</span>
                <div class="org-name">${escapeHTML(item.name)}</div>
                ${item.sub ? `<div class="org-sub">${escapeHTML(item.sub)}</div>` : ""}
              </div>`;
          })
          .join("");

        return `${connector}${label}${branch}<div class="org-level">${cardsHtml}</div>`;
      })
      .join("");
  }

  if (typeof getInfoMap === "function") applyInfoMap(getInfoMap());
  if (typeof getStrukturList === "function") renderOrgChart();
  if (typeof getUmkmList === "function") renderUmkm();
  if (typeof getNewsList === "function") {
    renderNews();
    renderArticleDetail();
  }
  if (typeof getAspirasiList === "function") renderAspirasiPublic();

  // ---------- Pengajuan Layanan Surat Online (kontak.html) ----------
  const suratForm = document.getElementById("suratForm");
  const suratPublicList = document.getElementById("suratPublicList");
  const suratContactInput = document.getElementById("suratContact");

  // Otomatis bersihkan angka 0 / 62 di awal saat warga mengetik nomor WA setelah prefix +62
  if (suratContactInput) {
    suratContactInput.addEventListener("input", () => {
      let digits = suratContactInput.value.replace(/[^\d]/g, "");
      if (digits.startsWith("620")) digits = digits.slice(3);
      else if (digits.startsWith("62")) digits = digits.slice(2);
      else if (digits.startsWith("0")) digits = digits.slice(1);
      suratContactInput.value = digits;
    });
  }

  function suratStatusClass(st) {
    const s = String(st || "Menunggu").toLowerCase();
    if (s.includes("siap") || s.includes("selesai")) return "status-selesai";
    if (s.includes("proses")) return "status-proses";
    if (s.includes("tolak")) return "status-baru";
    return "status-baru";
  }

  function renderSuratPublic() {
    if (!suratPublicList || typeof getSuratList !== "function") return;
    const list = getSuratList();
    if (!list.length) {
      suratPublicList.innerHTML = `<p class="section-sub">Belum ada pengajuan surat masuk. Silakan isi formulir di samping untuk mengajukan surat.</p>`;
      return;
    }
    suratPublicList.innerHTML = list
      .slice(0, 12)
      .map(
        (s) => `
      <article class="aspirasi-card" style="padding:16px 18px;">
        <div class="aspirasi-head">
          <span class="badge">${escapeHTML(s.id || "SRT")} • ${escapeHTML(s.type)}</span>
          <span class="status-pill ${suratStatusClass(s.status)}">${escapeHTML(s.status || "Menunggu")}</span>
        </div>
        <div style="font-size:15px; font-weight:800; color:var(--text-dark);">${escapeHTML(s.name)}</div>
        <div style="font-size:12.5px; color:var(--text-muted);">${escapeHTML(s.address || "-")} • ${formatDateID(s.date)}</div>
        ${s.purpose ? `<p class="aspirasi-body" style="font-size:13.5px; margin-top:2px;">Keperluan: ${escapeHTML(s.purpose)}</p>` : ""}
        ${
          s.note
            ? `<div class="aspirasi-reply"><strong>Catatan Petugas Desa:</strong>${escapeHTML(s.note)}</div>`
            : ""
        }
      </article>`
      )
      .join("");
  }

  if (suratForm) {
    suratForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const btn = document.getElementById("suratSubmitBtn");
      const name = document.getElementById("suratName").value.trim();
      const nik = document.getElementById("suratNik").value.trim();
      const rawContact = document.getElementById("suratContact").value.trim();
      const normalizedWa = typeof normalizeIndonesiaPhone === "function" ? normalizeIndonesiaPhone(rawContact) : rawContact;
      const contact = normalizedWa ? "+" + normalizedWa : rawContact;
      const address = document.getElementById("suratAddress").value.trim();
      const type = document.getElementById("suratType").value;
      const purpose = document.getElementById("suratPurpose").value.trim();

      if (!name || !nik || !contact) return;

      if (btn) {
        btn.disabled = true;
        btn.textContent = "Mengirim Pengajuan...";
      }

      const localItem = {
        id: "SRT-" + String((getSuratList().length || 0) + 1).padStart(3, "0"),
        date: new Date().toISOString().slice(0, 10),
        name,
        address,
        type,
        purpose,
        status: "Menunggu",
        note: "",
      };

      let savedItem = localItem;
      let synced = false;
      try {
        if (typeof postToAppsScript === "function") {
          const res = await postToAppsScript({
            action: "addSurat",
            item: { name, nik, contact, address, type, purpose },
          });
          if (res && res.ok && res.item) {
            savedItem = res.item;
            synced = true;
          }
        }
      } catch (err) {
        console.warn("Pengajuan surat fallback ke lokal:", err);
      }

      const list = getSuratList();
      list.unshift(savedItem);
      saveSuratList(list);
      renderSuratPublic();

      suratForm.reset();
      if (btn) {
        btn.disabled = false;
        btn.textContent = "Ajukan Surat Sekarang";
      }
      showToast(
        synced
          ? `Pengajuan ${savedItem.id} terkirim ke Kantor Desa & tampil di daftar antrean!`
          : `Pengajuan ${savedItem.id} berhasil dicatat!`
      );
    });
  }

  if (typeof getSuratList === "function") renderSuratPublic();

  // ---------- Lightbox Zoom & Geser Foto (Full-Screen) ----------
  (function initPhotoLightbox() {
    const style = document.createElement("style");
    style.textContent = `
      .hero-photo img, .article-hero-img, .org-avatar img, .card-photo img {
        cursor: zoom-in;
      }
      .lb-overlay {
        position: fixed; inset: 0; z-index: 9999;
        background: rgba(20, 10, 16, 0.94);
        backdrop-filter: blur(6px);
        display: none; flex-direction: column;
        user-select: none; -webkit-user-select: none;
      }
      .lb-overlay.open { display: flex; }
      .lb-bar {
        display: flex; align-items: center; justify-content: space-between; gap: 12px;
        padding: 14px 20px; background: rgba(0, 0, 0, 0.35); color: #fff;
        z-index: 2;
      }
      .lb-caption {
        font-size: 14px; font-weight: 700; overflow: hidden;
        text-overflow: ellipsis; white-space: nowrap;
      }
      .lb-controls { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }
      .lb-btn {
        border: 1px solid rgba(255,255,255,0.22); background: rgba(255,255,255,0.12);
        color: #fff; border-radius: 999px; padding: 6px 13px; font-size: 14px;
        font-weight: 700; cursor: pointer; font-family: inherit;
      }
      .lb-btn:hover { background: #c94b7c; border-color: #c94b7c; }
      .lb-stage {
        flex: 1; position: relative; overflow: hidden;
        display: flex; align-items: center; justify-content: center;
        touch-action: none; cursor: grab;
      }
      .lb-stage.dragging { cursor: grabbing; }
      .lb-stage img {
        max-width: 92vw; max-height: 82vh; border-radius: 12px;
        box-shadow: 0 20px 60px rgba(0,0,0,0.45);
        transform-origin: center center;
        transition: transform 0.08s ease-out;
        pointer-events: none;
      }
      .lb-stage.dragging img { transition: none; }
      .lb-hint {
        text-align: center; color: rgba(255,255,255,0.7);
        font-size: 12px; padding: 8px 16px 14px;
      }
    `;
    document.head.appendChild(style);

    const overlay = document.createElement("div");
    overlay.className = "lb-overlay";
    overlay.innerHTML = `
      <div class="lb-bar">
        <div class="lb-caption" id="lbCaption">Foto</div>
        <div class="lb-controls">
          <button type="button" class="lb-btn" id="lbZoomOut" aria-label="Perkecil">−</button>
          <button type="button" class="lb-btn" id="lbReset" aria-label="Reset zoom">100%</button>
          <button type="button" class="lb-btn" id="lbZoomIn" aria-label="Perbesar">+</button>
          <button type="button" class="lb-btn" id="lbClose" aria-label="Tutup">×</button>
        </div>
      </div>
      <div class="lb-stage" id="lbStage">
        <img id="lbImg" alt="Preview foto" />
      </div>
      <div class="lb-hint">Geser untuk menggerakkan foto • Scroll / cubit / tombol + − untuk zoom</div>
    `;
    document.body.appendChild(overlay);

    const lbImg = document.getElementById("lbImg");
    const lbCaption = document.getElementById("lbCaption");
    const lbStage = document.getElementById("lbStage");
    const lbReset = document.getElementById("lbReset");

    let scale = 1;
    let tx = 0;
    let ty = 0;
    let isDragging = false;
    let startX = 0;
    let startY = 0;
    let pinchStartDist = 0;
    let pinchStartScale = 1;

    function applyTransform() {
      scale = Math.min(4, Math.max(0.75, scale));
      lbImg.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
      lbReset.textContent = `${Math.round(scale * 100)}%`;
    }

    function resetView() {
      scale = 1;
      tx = 0;
      ty = 0;
      applyTransform();
    }

    function openLightbox(src, caption) {
      lbImg.src = src;
      lbCaption.textContent = caption || "Foto";
      resetView();
      overlay.classList.add("open");
      document.body.style.overflow = "hidden";
    }

    function closeLightbox() {
      overlay.classList.remove("open");
      document.body.style.overflow = "";
    }

    document.getElementById("lbZoomIn").addEventListener("click", () => {
      scale += 0.35;
      applyTransform();
    });
    document.getElementById("lbZoomOut").addEventListener("click", () => {
      scale -= 0.35;
      if (scale <= 1) { tx = 0; ty = 0; }
      applyTransform();
    });
    lbReset.addEventListener("click", resetView);
    document.getElementById("lbClose").addEventListener("click", closeLightbox);

    // Wheel zoom (desktop)
    lbStage.addEventListener("wheel", (e) => {
      e.preventDefault();
      scale += e.deltaY < 0 ? 0.2 : -0.2;
      if (scale <= 1) { tx = 0; ty = 0; }
      applyTransform();
    }, { passive: false });

    // Double-click toggle zoom
    lbStage.addEventListener("dblclick", () => {
      if (scale > 1.1) {
        resetView();
      } else {
        scale = 2.2;
        applyTransform();
      }
    });

    // Mouse drag
    lbStage.addEventListener("mousedown", (e) => {
      if (e.target === lbStage && scale <= 1) {
        closeLightbox();
        return;
      }
      isDragging = true;
      startX = e.clientX - tx;
      startY = e.clientY - ty;
      lbStage.classList.add("dragging");
    });
    window.addEventListener("mousemove", (e) => {
      if (!isDragging) return;
      tx = e.clientX - startX;
      ty = e.clientY - startY;
      applyTransform();
    });
    window.addEventListener("mouseup", () => {
      isDragging = false;
      lbStage.classList.remove("dragging");
    });

    // Touch drag + pinch zoom (HP)
    function touchDist(t1, t2) {
      return Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
    }
    lbStage.addEventListener("touchstart", (e) => {
      if (e.touches.length === 2) {
        isDragging = false;
        pinchStartDist = touchDist(e.touches[0], e.touches[1]);
        pinchStartScale = scale;
      } else if (e.touches.length === 1) {
        isDragging = true;
        startX = e.touches[0].clientX - tx;
        startY = e.touches[0].clientY - ty;
        lbStage.classList.add("dragging");
      }
    }, { passive: true });
    lbStage.addEventListener("touchmove", (e) => {
      if (e.touches.length === 2 && pinchStartDist > 0) {
        e.preventDefault();
        const dist = touchDist(e.touches[0], e.touches[1]);
        scale = pinchStartScale * (dist / pinchStartDist);
        applyTransform();
      } else if (e.touches.length === 1 && isDragging) {
        e.preventDefault();
        tx = e.touches[0].clientX - startX;
        ty = e.touches[0].clientY - startY;
        applyTransform();
      }
    }, { passive: false });
    lbStage.addEventListener("touchend", () => {
      isDragging = false;
      pinchStartDist = 0;
      lbStage.classList.remove("dragging");
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && overlay.classList.contains("open")) closeLightbox();
    });

    // Delegated click listener for zoomable photos (Beranda, Profil, UMKM, Berita, Detail Berita)
    // Foto di halaman Pengembang membuka Modal Profil Pengembang dengan Bingkai KKM 14
    const selector = ".hero-photo img, .article-hero-img, .org-avatar img, .card-photo img";
    document.addEventListener("click", (e) => {
      const img = e.target.closest(selector);
      if (!img || !img.src) return;
      e.preventDefault();
      openLightbox(img.src, img.alt || "Foto");
    });
  })();

  // Jika URL CSV Google Sheets / Apps Script sudah diisi di data.js, muat data live otomatis
  async function syncFromGoogleSheets() {
    if (typeof GOOGLE_SHEETS_CONFIG === "undefined") return;
    // 1. Coba muat Struktur & Info terbaru langsung via Apps Script JSON (tanpa delay cache CSV)
    try {
      if (typeof fetchRemoteAllFromScript === "function") {
        const all = await fetchRemoteAllFromScript();
        if (all) {
          if (all.info && Object.keys(all.info).length) {
            saveInfoMap(all.info);
            applyInfoMap(all.info);
          }
          if (Array.isArray(all.struktur) && all.struktur.length) {
            saveStrukturList(all.struktur);
            renderOrgChart();
          }
          if (Array.isArray(all.umkm)) {
            saveUmkmList(all.umkm);
            renderUmkm();
          }
          if (Array.isArray(all.news)) {
            saveNewsList(all.news);
            renderNews();
            renderArticleDetail();
          }
          if (Array.isArray(all.aspirasi) && typeof saveAspirasiList === "function") {
            saveAspirasiList(all.aspirasi);
            renderAspirasiPublic();
          }
          if (Array.isArray(all.surat) && typeof saveSuratList === "function") {
            saveSuratList(all.surat);
            renderSuratPublic();
          }
          return;
        }
      }
    } catch (err) {
      console.info("Fallback ke CSV Google Sheets:", err.message);
    }

    try {
      if (typeof fetchRemoteInfo === "function" && GOOGLE_SHEETS_CONFIG.infoCsvUrl) {
        const remoteInfo = await fetchRemoteInfo();
        if (remoteInfo && Object.keys(remoteInfo).length) {
          saveInfoMap(remoteInfo);
          applyInfoMap(remoteInfo);
          renderOrgChart();
        }
      }
    } catch (err) {
      console.warn("InfoDesa Google Sheets tidak dapat dimuat:", err);
    }
    try {
      if (typeof fetchRemoteNews === "function" && GOOGLE_SHEETS_CONFIG.newsCsvUrl) {
        const remoteNews = await fetchRemoteNews();
        if (Array.isArray(remoteNews)) {
          saveNewsList(remoteNews);
          renderNews();
          renderArticleDetail();
        }
      }
    } catch (err) {
      console.error("Berita Google Sheets gagal dimuat:", err);
      if (newsGrid) {
        const existingBanner = document.getElementById("sheetErrorBanner");
        if (!existingBanner) {
          const banner = document.createElement("div");
          banner.id = "sheetErrorBanner";
          banner.className = "verified-note";
          banner.style.marginBottom = "18px";
          banner.innerHTML = `<strong>Info Teknis:</strong> Gagal memuat data langsung dari Google Sheets (${escapeHTML(err.message)}). Pastikan halaman dibuka lewat server lokal (<code>http://localhost</code>) atau sudah online di Vercel/Netlify.`;
          newsGrid.parentElement.insertBefore(banner, newsGrid);
        }
      }
    }

    try {
      if (typeof fetchRemoteUmkm === "function" && GOOGLE_SHEETS_CONFIG.umkmCsvUrl) {
        const remoteUmkm = await fetchRemoteUmkm();
        if (remoteUmkm && remoteUmkm.length) {
          saveUmkmList(remoteUmkm);
          renderUmkm();
        }
      }
    } catch (err) {
      console.warn("UMKM Google Sheets tidak dapat dimuat, memakai cache/dummy:", err);
    }
  }

  syncFromGoogleSheets();
})();
