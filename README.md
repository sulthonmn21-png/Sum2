# RT Summary Hub

Aplikasi web statis untuk manajemen **Summary Radiography Test (NDT)** pengganti ekstensi Google Apps Script, dirancang agar dapat langsung dijalankan dan di-host di **GitHub Pages** dengan sinkronisasi data ke repositori GitHub.

## Fitur Utama

- **Ringkasan & Progres Rate Otomatis**: Menghitung `Original`, `After Rep 1 (R1)`, `After Rep N (Rn)`, `All Accepted`, `Remaining Repair`, dan `Rekap Film (4X10" & 4X15")` secara otomatis tanpa `#ERROR!`.
- **Data Joint Lengkap**: Pencarian, filter status (`ACC`, `REP`, `RSC`, `Pending R1/Rn`), filter Line No. dan Report Number, serta impor/ekspor CSV sesuai template `PT INTERGY INDONESIA`.
- **Input & Edit Joint**: Formulir terstruktur dengan kalkulasi `Remarks Original` otomatis dan tombol **Simpan & Tambah Lagi** untuk input cepat.
- **Sinkronisasi GitHub**: Tarik (`Pull`) dan simpan (`Commit & Push`) dataset `data/summary-rt.json` atau CSV langsung ke repositori GitHub melalui GitHub REST API.

## Cara Menjalankan di GitHub Pages

1. Push seluruh kode proyek ini ke repositori GitHub Anda (branch `main`).
2. Buka **Settings → Pages** di repositori GitHub Anda.
3. Pada bagian **Build and deployment → Source**, pilih **GitHub Actions**.
4. Workflow `.github/workflows/deploy.yml` akan otomatis melakukan build (`npm run build`) dan mempublikasikan aplikasi ke `https://<username>.github.io/<nama-repo>/`.
5. Saat dibuka dari GitHub Pages, aplikasi otomatis mendeteksi `owner` dan `repo` Anda pada menu **Sinkron GitHub**. Untuk menyimpan perubahan kembali ke repositori, masukkan **GitHub Personal Access Token (PAT)** dengan izin `Contents: Read and write`.

## Pengembangan Lokal

```bash
npm install
npm run dev
```
