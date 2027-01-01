# AGENTS.md

This file provides guidance for AI agents working on the **Vietnam Tax Calculator** codebase.

> See [CLAUDE.md](CLAUDE.md) for the detailed architecture notes and conventions.

## Project Overview

A Vietnam Personal Income Tax (TNCN) & Salary Calculator built for current 2027 regulations —
Luật Thuế TNCN 2025 (109/2025/QH15), Nghị định 253/2026/NĐ-CP, Nghị định 161/2026/NĐ-CP (base
salary 2.53M → 50.6M BHXH/BHYT cap), Nghị định 399/2026/NĐ-CP (2027 regional minimum wages),
Nghị định 424/2026/NĐ-CP (0.3% BHTNLĐ–BNN rate), and Luật Quản lý thuế 2025 (108/2025/QH15).
Includes an opt-in legacy comparison toggle against pre-2026 rules, annual finalization (including
2026 H1/H2 transitional rules), side-by-side Offer Comparison (A vs B), demo profiles, and a late
payment interest calculator.

**Live Demo**: https://vietvudanh.github.io/vietnam-tax-2025/

## Tech Stack

- **Framework**: React 19 with TypeScript
- **Build Tool**: Vite
- **Styling**: TailwindCSS (via CDN)
- **Charts**: Recharts
- **Icons**: Lucide React

## Project Structure

```
├── App.tsx           # Main application shell with 6 tabs, URL share & localStorage state
├── index.tsx         # React entry point
├── index.html        # HTML template with TailwindCSS CDN & SEO/JSON-LD metadata
├── types.ts          # Legal constants and TypeScript type definitions
├── data/             # Static datasets (incl. demoProfiles.ts - 20 taxpayer profiles)
├── components/       # UI components (InputForm, SalaryOverview, AnnualSummary, OfferComparison, DemoProfiles, LatePaymentCalculator, TaxMethodologyAndGuides, LawChangelog)
├── utils/            # Pure tax math (taxCalculator.ts, latePaymentCalculator.ts)
├── assets/           # Static assets (images, screenshots)
├── public/           # Public static files (llms.txt, sitemap.xml)
└── test_requests/    # Recorded HAR fixtures for regression testing
```

## Development Commands

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## Key Features

1. **Unified Monthly Calculator (`Tính lương & Thuế`)**: Current-law (2027) first Gross ↔ Net calculator with 4 Hero KPIs, 100% Gross/CTC bar, 5-bracket visual ladder, contextual tax optimization tips, employer CTC breakdown, URL sharing, and opt-in pre-2026 law comparison toggle
2. **Annual Finalization (`Quyết toán năm`)**: Supports 2027 full-year and 2026 H1/H2 transitional rules, irregular bonuses, 10% casual income withholding, and Art. 51 NĐ 253/2026 mandatory self-finalization checklist
3. **Offer Comparison (`So sánh Offer`)**: Dedicated Offer A vs Offer B comparator with Gross/Net inputs, bonuses, BHXH base trade-off alerts, Recharts bar chart, and one-click load into the calculator
4. **NĐ 253/2026/NĐ-CP Exemptions & Deductions**: Meal allowance cap (1.2M/month from 07/2026), statutory OT/night-shift exemption (Art. 26), voluntary pension/life insurance deduction (3M/month, Art. 46), medical (23M/year) and education (24M/year) deductions
5. **Demo Profiles (`Hồ sơ mẫu`)**: 20 pre-defined taxpayer archetypes with instant load into calculator, filtering, and cross-comparison matrix
6. **Late Payment Calculator (`Tính chậm nộp`)**: Tax (0.03%/day per Law 108/2025/QH15) and BHXH/BHYT/BHTN (0.03%/day) interest calculator
7. **Law & Analysis (`Luật & Phân tích`)**: Complete 2027 guides, worked example, FAQ, Law Changelog timeline (2007–2027), and legacy 7-vs-5 bracket reduction analysis

## Important Notes

- Tax calculations follow Vietnamese tax law regulations as of 2027
- Legal constants live in `types.ts`; tax math lives in `utils/taxCalculator.ts`
- Policy periods supported: `year_2027` (default, 2.53M base / 5.7M R-I), `h2_2026` (2.53M base / 5.31M R-I), `h1_2026` (2.34M base / 5.31M R-I), and `legacy` (2.34M base / 4.96M R-I)
- Minimum wage regions affect BHTN caps (20× regional minimum wage); BHXH/BHYT cap is 20× base salary (50.6M from 07/2026)

## Code Style Guidelines

- Use TypeScript for all new code
- Follow React functional component patterns with hooks
- Use descriptive variable names (Vietnamese terms are acceptable for tax-related terminology)
- Keep components focused and reusable
- Add comments for complex tax calculation logic

## Testing

- `npx tsx test.ts` replays the recorded HAR fixtures in `test_requests/` against the calculator
- `npx tsc --noEmit` typechecks the project
- Run both before finishing a change

## Deployment

The app is deployed to GitHub Pages at:
https://vietvudanh.github.io/vietnam-tax-2025/

---

**Maintainer**: [vietvudanh](https://github.com/vietvudanh)
