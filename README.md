# FileSure CIN & LLPIN Checker

A fast, client-side bulk validator and decoder for Indian **Corporate Identity Numbers (CIN)** and **Limited Liability Partnership Identification Numbers (LLPIN)**, designed for Chartered Accountants, corporate lawyers, credit/KYB analysts, and founders.

## Features

- **Bulk Multi-Line Verification**: Paste a single identifier or 500+ lines at once (with blank-line skipping, line-number preservation, `.txt`/`.csv` drag-and-drop upload, and duplicate detection).
- **CIN Decoding (21 Characters)**:
  - **Listing Status**: `L` (Listed) vs `U` (Unlisted)
  - **NIC Industry Code (Pos 2–6)**: Decodes 5-digit codes across both **NIC-2004** (legacy MCA codes like `17110` Textiles, `72900`, `74999`) and **NIC-2008** divisions (`01`–`99`)
  - **State / UT Code (Pos 7–8)**: All 40 active, legacy, and alternate MCA RoC codes (`MH`, `DL`, `KA`, `TG`/`TS`, `OD`/`OR`, `UT`/`UR`, `CT`, `LA`, `DD`, `DN`, etc.)
  - **Incorporation Year (Pos 9–12)**: Validated against India's corporate registry history (`1850`–present)
  - **Company Type (Pos 13–15)**: `PTC`, `PLC`, `OPC`, `NPL` (Section 8), `FTC`, `FLC`, `GOI`, `SGC`, `GAP`, `GAT`, `ULL`, `ULT`
  - **ROC Registration Number (Pos 16–21)**: Sequential 6-digit validation (rejecting `000000`)
- **LLPIN Decoding (`AAA-1234`)**:
  - Validates 3-letter series + ASCII hyphen + 4-digit serial (`0001`–`9999`), distinguishing LLPs cleanly from companies and noting that state and incorporation year are not encoded in LLPINs.
- **Pinpoint Error Diagnostics & Auto-Fix**:
  - Flags exact character positions, length mismatches by segment, OCR lookalikes (`O` vs `0`, `I` vs `1`), wrong state/type abbreviations (`CG` → `CT`, `PVT` → `PTC`), Unicode dashes (`–`), missing LLPIN hyphens (`AAA1234`), FCRNs (`F04662`), legal contradictions (`L` + `OPC`), and compliance advisories (`L` + `PTC` debt listing, pre-2014 `OPC` conversions).
  - One-click **Apply Fix** and **Auto-fix formats** directly inside the editor.
- **500+ Line Performance & Export**:
  - Paginated desktop ledger table, responsive mobile card stack, interactive status/entity/state/type filters, search, copy valid/errors, and **CSV export**.

## Tech Stack

- **React 19** + **TypeScript** + **Vite**
- **Tailwind CSS v4**
- **Lucide React**
- **Vitest**

## Local Development

```bash
npm install
npm test
npm run build
npm run dev
```

## Deploying Online

Because `vite.config.ts` uses `base: './'`, the static `dist/` output works seamlessly on any static host:

- **GitHub Pages**: Push to `main` and enable **Settings → Pages → Source: GitHub Actions** (uses `.github/workflows/deploy.yml`).
- **Vercel**: Run `npx vercel --prod` or import the GitHub repository on vercel.com.
- **Netlify**: Run `npx netlify deploy --prod --dir=dist` or connect the repository (build command `npm run build`, publish directory `dist`).
