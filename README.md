# Mini ERP — Multi-Warehouse Inventory & B2B Procurement System

Sistem manajemen inventaris multi-gudang dan pengadaan B2B (*Enterprise Resource Planning*) berbasis **ASP.NET Core Clean Architecture**, **PostgreSQL**, dan **React + TypeScript**.

Dirancang untuk menangani alur transaksi gudang berintegritas tinggi—mencegah *race condition* (stok minus akibat transaksi paralel), menjaga konsistensi buku besar mutasi stok (*audit trail*), memantau batas stok minimum secara otomatis di latar belakang, serta menghasilkan laporan eksekutif Excel dan PDF.

---

## Live Web

https://mini-erp-inventory-ochre.vercel.app/

## Fitur Utama

* **Multi-Warehouse Inventory & Ledger:** Pelacakan saldo stok per gudang disertai pencatatan mutasi historis (`Inbound`, `Outbound`, `TransferIn`, `TransferOut`) yang tidak dapat diubah (*immutable audit ledger*).
* **Anti Race-Condition (ACID + Optimistic Concurrency):** Mencegah stok minus saat dua transaksi mengurangi item yang sama pada milidetik bersamaan menggunakan transaksi database eksplisit dan *concurrency token* bawaan PostgreSQL (`xmin`).
* **B2B Purchase Order Lifecycle:** Pembuatan PO multi-item dinamis dengan kalkulasi subtotal dan PPN otomatis, dikawal oleh *Domain State Machine* (`Draft` → `Submitted` → `Received` / `Cancelled`) untuk mencegah *double-receiving*.
* **Automated Background Stock Monitor:** Worker periodik (`BackgroundService` + `PeriodicTimer`) yang memindai item di bawah `MinimumStock` dan menyajikan *snapshot* peringatan real-time ke dashboard.
* **Executive Report Export:** Ekspor buku besar mutasi stok terfilter ke format **Excel (`.xlsx`)** menggunakan *ClosedXML* dan **PDF (`.pdf`)** menggunakan *QuestPDF*.
* **Server-Side Data Grid:** Tabel interaktif berbasis **TanStack Table v9** dan **TanStack Query** dengan *server-side pagination*, *sorting*, dan *debounced search*.

---

## Arsitektur Sistem & Struktur Monorepo

Backend menerapkan **Clean Architecture** dengan aturan dependensi mengarah ke dalam (*Dependency Rule*): layer `Domain` berdiri independen tanpa ketergantungan pada framework atau database.

```text
mini-erp-inventory/
├── backend/
│   ├── MiniErp.sln
│   ├── src/
│   │   ├── MiniErp.Domain/         # Rich Entities, Enums, State Machine, Custom Exceptions
│   │   ├── MiniErp.Application/    # DTOs, Service Interfaces, ACID Transaction Orchestration
│   │   ├── MiniErp.Infrastructure/ # EF Core DbContext, Migrations, BackgroundWorker, ClosedXML, QuestPDF
│   │   └── MiniErp.API/            # REST Controllers, RFC 7807 GlobalExceptionHandler, Program.cs
│   └── tests/
│       └── MiniErp.UnitTests/      # xUnit Tests (Domain Invariants, Tax Rounding, Concurrency Conflict)
└── frontend/
    └── src/
        ├── api/                    # Axios Client & ProblemDetails Error Extractor
        ├── features/
        │   ├── inventory/          # TanStack Table v9 Stock Grid, Alert Banner, Outbound & Transfer Modals
        │   └── purchase-orders/    # Dynamic Multi-Item PO Form (RHF + Zod) & PO Lifecycle Table
        ├── hooks/                  # TanStack Query Hooks & Automatic Cache Invalidation
        └── types/                  # End-to-End TypeScript Contracts
```

## Alur Transaksi ACID & Optimistic Concurrency Control

Saat dua admin memproses pengiriman (Outbound) atau penerimaan (Receive) pada barang yang sama secara bersamaan, sistem menjamin atomisitas data dan menolak transaksi yang menggunakan versi baris kedaluwarsa dengan HTTP 409 Conflict.

| No | Tahap | Admin A (Request 1) | Admin B (Request 2) | Status Database (`WarehouseStocks`) |
| ------------- | ------------- | ------------- | ------------- | ------------- |
| 1 | **Awal** | - | - | `Quantity = 5`, `xmin = 1042` |
| 2 | **Read** | `BEGIN` & `SELECT` (baca `xmin = 1042`) | `BEGIN` & `SELECT` (baca `xmin = 1042`) | `Quantity = 5`, `xmin = 1042` |
| 3 | **Validasi** | Lolos cek domain (`5 >= 3`) | Lolos cek domain (`5 >= 3`) | Belum ada perubahan |
| 4 | **Write A** | `UPDATE ... WHERE xmin = 1042` → **Sukses (1 row)** | Menunggu / paralel | `Quantity = 2`, **`xmin = 1043`** |
| 5 | **Write B** | `COMMIT` → **200 OK** | `UPDATE ... WHERE xmin = 1042` → **Gagal (0 row)** | `Quantity = 2`, `xmin = 1043` |
| 6 | **Akhir** | Selesai | `ROLLBACK` → **409 Conflict (ProblemDetails)** | Data tetap konsisten (`Quantity = 2`) |


## Tech Stack & Arsitektur Deployment

| Layer | Teknologi | Peran & Hosting Production | 
| ------------- | ------------- | ------------- |
| Backend API | PostgreSQL  | Relational ACID Database + xmin concurrency — Neon |
| Database | BackgroundService, PeriodicTimer | Pemindaian berkala stok kritis menggunakan IServiceScopeFactory |
| Background Job | ClosedXML, QuestPDF | Generasi file .xlsx dan .pdf langsung di memori (stream) |
| Document Export | React, TypeScript, Vite, Tailwind CSS | UI Modular — Deploy statis di Vercel / Netlify |  
| Frontend SPA  Data & Form | TanStack Table v9, TanStack Query, RHF, Zod | Server-side data grid, cache invalidation, & dynamic form validation | 
| Testing  | xUnit, EF Core In-Memory | Pengujian unit aturan domain, kalkulasi pajak, & simulasi konkurensi |

## Panduan Menjalankan Secara Lokal

### Prasyarat

* .NET SDK 11.0
* Node.js 20+
* Instance PostgreSQL (lokal atau Neon)

1. Setup & Jalankan Backend
```text
Bash/Powershell

cd backend

# Sesuaikan ConnectionStrings:DefaultConnection di src/MiniErp.API/appsettings.Development.json
dotnet ef database update --project src/MiniErp.Infrastructure --startup-project src/MiniErp.API

# Jalankan REST API (otomatis menjalankan DbInitializer seeder saat startup)
dotnet run --project src/MiniErp.API
```
Swagger UI tersedia di http://localhost:5000/swagger (sesuaikan port pada output terminal).

2. Jalankan Automated Tests
```text
Bash/Powershell

cd backend
dotnet test
```

3. Setup & Jalankan Frontend
```text
Bash/Powershell

cd frontend
npm install

# Buat file .env.local berisi: VITE_API_BASE_URL=http://localhost:5000/api (sesuaikan port pada output terminal)
npm run dev
```


