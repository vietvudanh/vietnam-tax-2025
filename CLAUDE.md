# CLAUDE.md

Guidance for AI agents working in this repository.

## Project

**Tính Lương & Thuế TNCN 2027 (Vietnam Tax Calculator)** — a single-page React app for calculating
Vietnamese Personal Income Tax (TNCN), bidirectional **Gross ⇄ Net** salary conversion, **Offer A vs B**
comparison, and **annual tax finalization (2026 transitional & 2027)** under **Luật Thuế TNCN 2025 (109/2025/QH15)**,
**Nghị quyết 110/2025/UBTVQH15**, **Nghị định 253/2026/NĐ-CP**, **Thông tư 87/2026/TT-BTC**,
**Nghị định 161/2026/NĐ-CP**, **Nghị định 399/2026/NĐ-CP**, and **Nghị định 424/2026/NĐ-CP**.

Live: https://vietvudanh.github.io/vietnam-tax-2025/ (repo name keeps the `2025` slug for URL stability).

UI language is Vietnamese. Legal terminology stays in Vietnamese in both UI strings and code comments.

## Commands

```bash
npm install
npm run dev      # Vite dev server on http://localhost:3000/vietnam-tax-2025/
npm run build    # production build to dist/
npm run preview
npx tsc --noEmit # typecheck (TypeScript 7, native Go compiler)
npx tsx test.ts  # regression tests against HAR fixtures + 2026/2027 unit assertions
```

Before finishing a change, run **both** `npx tsc --noEmit` and `npx tsx test.ts`.

## Architecture

```
App.tsx                         # Layout, 6-tab switching, URL/localStorage sync, sticky InputForm
├── components/
│   ├── InputForm.tsx           # Unified Gross ⇄ Net & Annual inputs, progressive disclosure accordions,
│   │                           #   2026 transitional vs 2027 year selector, policy period & NĐ 424 settings
│   ├── SalaryOverview.tsx      # Current-law first hero KPIs, Gross/CTC stacked bar, 5-bracket visual ladder,
│   │                           #   tax optimizer hints, opt-in legacy comparison toggle, detail & employer tables
│   ├── AnnualSummary.tsx       # Year mode: settlement card, self-finalization checklist (Art. 51 NĐ 253),
│   │                           #   single authoritative year-total table, opt-in legacy comparison
│   ├── MonthlyBreakdownTable.tsx # Year mode: 12-month withholding table (shows H1/H2 2026 tags & spikes)
│   ├── OfferComparison.tsx     # Tab 3: dedicated Offer A vs Offer B comparison (monthly/annual Net, CTC, BHXH)
│   ├── DemoProfiles.tsx        # Tab 4: 20 realistic & meme taxpayer profiles gallery + matrix table
│   ├── LatePaymentCalculator.tsx # Tab 5: late tax/fine interest calculator (incl. Law 108/2025/QH15)
│   ├── TaxMethodologyAndGuides.tsx # Tab 6: unified Guides, Law Changelog (2007–2027), & 7-vs-5 Legacy Analysis
│   ├── LawChangelog.tsx        # Sub-tab in Tab 6: law history timeline (2007–2027)
│   ├── BracketTable.tsx        # Sub-tab in Tab 6: 7-bracket vs 5-bracket historical table
│   ├── DeductionDetailTable.tsx # Sub-tab in Tab 6: rates, deductions, exemption caps
│   ├── TaxReductionChart.tsx   # Sub-tab in Tab 6: legacy vs current tax reduction curve
│   └── ComparisonChart.tsx     # Used inside opt-in legacy comparison panel
├── data/
│   └── demoProfiles.ts         # 20 taxpayer profiles updated to 50.6M cap & 3M voluntary pension
├── utils/
│   ├── taxCalculator.ts        # All tax, insurance, CTC, solver, & 2026 H1/H2 transitional annual math
│   └── latePaymentCalculator.ts # Late payment rules (incl. 01/07/2026 Law 108/2025/QH15 milestone)
└── types.ts                    # Types + every legal constant (deductions, caps, thresholds, rates)
```

**Key rule: legal constants live in `types.ts`, tax math lives in `utils/taxCalculator.ts`.**
Components import constants; they never hardcode amounts.

## Current Legal Parameters (As of 01/01/2027)

| Parameter | Legacy (Pre-2026) | Current (2026–2027) |
|---|---|---|
| Brackets | 7 (5%–35%) | 5 (5, 10, 20, 30, 35%) — Luật 109/2025/QH15 |
| Giảm trừ bản thân | 11tr | 15,5tr — NQ 110/2025/UBTVQH15 |
| Giảm trừ người phụ thuộc | 4,4tr | 6,2tr (ngưỡng TN NPT ≤ 3tr — TT 87/2026/TT-BTC) |
| Tiền ăn giữa ca miễn thuế | 730k/tháng | 1,2tr/tháng từ 01/07/2026 (Điều 8 & 69 NĐ 253/2026) |
| Làm thêm giờ / ban đêm | Chỉ miễn phần chênh | Miễn 100% trong giới hạn BLLĐ (Điều 26 NĐ 253/2026) |
| Quỹ hưu trí tự nguyện / BH nhân thọ | 1tr/tháng | 3tr/tháng (Điều 46 NĐ 253/2026) |
| Chi phí y tế / giáo dục | — | 23tr/năm + 24tr/năm (bắt buộc tự quyết toán — Điều 49 & 51) |
| Lương cơ sở / Mức tham chiếu BHXH | 2.340.000 ₫ (trần 46,8tr) | 2.530.000 ₫ (trần 50,6tr) từ 01/07/2026 (NĐ 161/2026) |
| Lương tối thiểu vùng (trần BHTN 20×) | NĐ 74/2024 / NĐ 293/2025 | NĐ 399/2026 từ 01/01/2027: 5,70 / 5,08 / 4,45 / 4,04tr |
| Quỹ BHTNLĐ-BNN (NSDLĐ) | 0,5% | 0,3% từ 01/02/2027–31/12/2027 (0% DN chuyển đổi mới — NĐ 424/2026) |

**Employer BHTN rule**: Employer BHXH (17%), BHYT (3%), and BHTNLĐ-BNN (0.5%/0.3%/0%) apply to `socialHealthBase` (cap 20 × reference salary = 50.6M), while Employer BHTN (1%) applies to `unemploymentBase` (cap 20 × regional min wage = 114M Region I in 2027). Always use `calculateEmployerCost()`.
