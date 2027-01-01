import React, { useState } from 'react';
import {
  TrendingDown,
  Wallet,
  Shield,
  Receipt,
  Building2,
  Lightbulb,
  Copy,
  Check,
  Link2,
  GitCompare,
  Info,
  AlertTriangle,
} from 'lucide-react';
import {
  ComparisonResult,
  EmployerAccidentRateMode,
  NetGrossMode,
  Region,
  VOLUNTARY_PENSION_CAP_NEW,
  DEPENDENT_INCOME_THRESHOLD,
} from '../types';
import {
  calculateEmployerCost,
  formatCurrency,
  formatPercent,
  NEW_CONFIG,
  POLICY_PERIODS,
  EMPLOYER_RATES,
} from '../utils/taxCalculator';
import { PolicyPeriod } from '../types';
import { ComparisonChart } from './ComparisonChart';

interface SalaryOverviewProps {
  result: ComparisonResult;
  mode: NetGrossMode;
  region: Region;
  policyPeriod: PolicyPeriod;
  employerAccidentRateMode: EmployerAccidentRateMode;
  showLegacyComparison: boolean;
  onToggleLegacyComparison: () => void;
  onNavigateToAnnual: () => void;
  onCopyShareLink: () => void;
  shareCopied: boolean;
}

const BRACKET_COLORS = [
  'bg-sky-500',
  'bg-blue-600',
  'bg-indigo-600',
  'bg-violet-600',
  'bg-rose-600',
];

export const SalaryOverview: React.FC<SalaryOverviewProps> = ({
  result,
  mode,
  region,
  policyPeriod,
  employerAccidentRateMode,
  showLegacyComparison,
  onToggleLegacyComparison,
  onNavigateToAnnual,
  onCopyShareLink,
  shareCopied,
}) => {
  const [distributionView, setDistributionView] = useState<'gross' | 'ctc'>('gross');
  const [summaryCopied, setSummaryCopied] = useState<boolean>(false);

  const current = result.newReg;
  const legacy = result.oldReg;
  const policy = POLICY_PERIODS[policyPeriod];
  const employerCost = calculateEmployerCost(
    current.grossIncome,
    current.insuranceDetails,
    employerAccidentRateMode
  );

  const netShareOfGross = current.grossIncome > 0 ? current.netIncome / current.grossIncome : 0;
  const insShareOfGross = current.grossIncome > 0 ? current.insurance / current.grossIncome : 0;
  const taxShareOfGross = current.grossIncome > 0 ? current.taxAmount / current.grossIncome : 0;

  const ctcTotal = employerCost.totalCostToCompany;
  const netShareOfCtc = ctcTotal > 0 ? current.netIncome / ctcTotal : 0;
  const empInsShareOfCtc = ctcTotal > 0 ? current.insurance / ctcTotal : 0;
  const taxShareOfCtc = ctcTotal > 0 ? current.taxAmount / ctcTotal : 0;
  const employerInsShareOfCtc = ctcTotal > 0 ? employerCost.totalEmployerInsurance / ctcTotal : 0;

  // Mức thu nhập còn trống trước khi bắt đầu phát sinh thuế (nếu hiện đang tax = 0)
  const totalShield =
    current.exemptIncome +
    current.personalDeduction +
    current.dependentDeduction +
    current.voluntaryPensionDeduction +
    current.specialDeduction;
  const headroomBeforeTax = Math.max(0, totalShield - current.incomeBeforeTax);

  // Ước tính thực nhận thêm khi tăng 1.000.000 ₫ lương Gross (tại biên hiện tại)
  const socialHealthCap = 20 * policy.baseSalary;
  const bhtnCap = 20 * policy.minWageMap[region];
  const marginalInsRate =
    (current.grossIncome < socialHealthCap ? 0.095 : 0) +
    (current.grossIncome < bhtnCap ? 0.01 : 0);
  const effectiveNextMarginalTaxRate = current.marginalTaxRate / 100;
  const keepPerMillion = Math.round(
    1_000_000 * (1 - marginalInsRate) * (1 - effectiveNextMarginalTaxRate)
  );

  // Gợi ý tối ưu thuế theo bối cảnh người dùng
  const optimizerHints: { title: string; body: string; tone: 'emerald' | 'amber' | 'blue' }[] = [];

  if (current.taxAmount > 0 && current.voluntaryPensionDeduction < VOLUNTARY_PENSION_CAP_NEW) {
    const remainingRoom = VOLUNTARY_PENSION_CAP_NEW - current.voluntaryPensionDeduction;
    const estAnnualTaxSaved = Math.round(remainingRoom * 12 * (current.marginalTaxRate / 100));
    if (estAnnualTaxSaved >= 500_000) {
      optimizerHints.push({
        tone: 'emerald',
        title: 'Tận dụng giảm trừ Quỹ hưu trí tự nguyện / BH nhân thọ (Điều 46 NĐ 253/2026)',
        body: `Bạn còn hạn mức ${formatCurrency(remainingRoom)}/tháng. Đóng đủ trần 3tr/tháng có thể giúp tiết kiệm tới khoảng ${formatCurrency(estAnnualTaxSaved)}/năm tiền thuế (ở bậc biên ${current.marginalTaxRate}%).`,
      });
    }
  }

  if (current.specialDeduction > 0) {
    optimizerHints.push({
      tone: 'amber',
      title: 'Lưu ý bắt buộc tự quyết toán cho chi phí Y tế / Giáo dục (Khoản 3 Điều 51 NĐ 253/2026)',
      body: 'Doanh nghiệp không trừ chi phí y tế (23tr/năm) và học phí (24tr/năm) hằng tháng. Bạn cần giữ hóa đơn điện tử + bảng kê BHYT và tự quyết toán trực tiếp cuối năm để nhận tiền hoàn thuế.',
    });
  }

  if (current.taxAmount > 0 && current.dependentDeduction === 0) {
    optimizerHints.push({
      tone: 'blue',
      title: 'Kiểm tra quyền đăng ký người phụ thuộc (TT 87/2026/TT-BTC)',
      body: `Ngưỡng thu nhập người phụ thuộc đã tăng gấp 3 lên ${formatCurrency(DEPENDENT_INCOME_THRESHOLD)}/tháng. Mỗi người phụ thuộc được giảm trừ 6,2tr/tháng — giúp giảm khoảng ${formatCurrency(Math.round(6_200_000 * (current.marginalTaxRate / 100)))} thuế mỗi tháng.`,
    });
  }

  const handleCopySummary = async () => {
    const lines = [
      `=== BẢNG TÍNH LƯƠNG & THUẾ TNCN (${policy.shortLabel}) ===`,
      `Chế độ: ${mode === 'netToGross' ? 'Net → Gross' : 'Gross → Net'} | Vùng ${region}`,
      `Lương Gross: ${formatCurrency(current.grossIncome)}/tháng`,
      `Bảo hiểm bắt buộc (10,5%): -${formatCurrency(current.insurance)} (BHXH: ${formatCurrency(current.insuranceDetails.social)}, BHYT: ${formatCurrency(current.insuranceDetails.health)}, BHTN: ${formatCurrency(current.insuranceDetails.unemployment)})`,
      current.exemptIncome > 0 ? `Thu nhập miễn thuế: -${formatCurrency(current.exemptIncome)}` : null,
      `Giảm trừ gia cảnh: -${formatCurrency(current.personalDeduction + current.dependentDeduction)}`,
      current.voluntaryPensionDeduction > 0
        ? `Giảm trừ hưu trí/BH nhân thọ: -${formatCurrency(current.voluntaryPensionDeduction)}`
        : null,
      current.specialDeduction > 0
        ? `Giảm trừ y tế/giáo dục (ước tính/tháng): -${formatCurrency(current.specialDeduction)}`
        : null,
      `Thu nhập tính thuế: ${formatCurrency(current.taxableIncome)}`,
      `Thuế TNCN: -${formatCurrency(current.taxAmount)} (Thuế suất thực tế: ${formatPercent(current.effectiveTaxRate)} | Bậc biên: ${current.marginalTaxRate}%)`,
      `Lương Thực lĩnh (Net): ${formatCurrency(current.netIncome)}/tháng (${formatPercent(netShareOfGross)} Gross)`,
      `Tổng chi phí công ty (CTC): ${formatCurrency(employerCost.totalCostToCompany)}/tháng`,
    ]
      .filter(Boolean)
      .join('\n');

    try {
      await navigator.clipboard.writeText(lines);
      setSummaryCopied(true);
      setTimeout(() => setSummaryCopied(false), 2000);
    } catch {
      // Fallback ignored silently if clipboard blocked
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Toolbar: Policy Status + Opt-in Legacy Toggle + Share/Copy */}
      <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-slate-600">
          <span className="inline-block w-2 h-2 rounded-full bg-emerald-500" />
          <span>
            Áp dụng <strong className="text-slate-900">Luật 109/2025 &amp; NĐ 253/2026</strong> • Trần BHXH{' '}
            <strong className="text-slate-900">{formatCurrency(socialHealthCap)}</strong>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleLegacyComparison}
            className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border transition-colors cursor-pointer ${
              showLegacyComparison
                ? 'bg-amber-50 text-amber-800 border-amber-300'
                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <GitCompare className="w-3.5 h-3.5" />
            <span>{showLegacyComparison ? 'Đang so sánh luật cũ' : 'So sánh luật cũ (trước 2026)'}</span>
          </button>

          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition-colors cursor-pointer"
          >
            {summaryCopied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{summaryCopied ? 'Đã sao chép' : 'Copy tóm tắt'}</span>
          </button>

          <button
            type="button"
            onClick={onCopyShareLink}
            className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition-colors cursor-pointer"
          >
            {shareCopied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Link2 className="w-3.5 h-3.5" />}
            <span>{shareCopied ? 'Đã copy link' : 'Chia sẻ'}</span>
          </button>
        </div>
      </div>

      {/* Hero KPI Grid (4 Metrics — Current Law First) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Card 1: Primary Result (Net in Gross->Net, or Required Gross in Net->Gross) */}
        <div className="bg-gradient-to-br from-emerald-600 to-teal-700 text-white rounded-2xl p-5 shadow-md">
          <div className="flex items-center justify-between text-emerald-100 text-xs font-semibold uppercase tracking-wide">
            <span className="flex items-center gap-1.5">
              <Wallet className="w-4 h-4" />
              {mode === 'netToGross' ? 'Lương Gross tối thiểu cần deal' : 'Thực lĩnh hằng tháng (Net)'}
            </span>
            <span className="bg-white/15 px-2 py-0.5 rounded-full">
              Giữ lại {formatPercent(netShareOfGross)}
            </span>
          </div>
          <div className="text-3xl font-extrabold mt-2 tabular-nums tracking-tight">
            {formatCurrency(mode === 'netToGross' ? current.grossIncome : current.netIncome)}
          </div>
          <div className="mt-3 pt-3 border-t border-white/15 flex items-center justify-between text-xs text-emerald-50">
            <span>
              {mode === 'netToGross'
                ? `Thực lĩnh đạt: ${formatCurrency(current.netIncome)}`
                : `Lương Gross: ${formatCurrency(current.grossIncome)}`}
            </span>
            <span className="font-semibold">≈ {formatCurrency(Math.round(current.netIncome) * 12)}/năm</span>
          </div>
        </div>

        {/* Card 2: Personal Income Tax + Effective & Marginal Rate */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span className="flex items-center gap-1.5 uppercase tracking-wide">
              <Receipt className="w-4 h-4 text-rose-500" />
              Thuế TNCN phải đóng
            </span>
            <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 font-bold">
              {current.marginalTaxRate > 0 ? `Bậc biên ${current.marginalTaxRate}%` : 'Miễn thuế (0%)'}
            </span>
          </div>
          <div className="text-3xl font-extrabold text-slate-900 mt-2 tabular-nums">
            {formatCurrency(current.taxAmount)}
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
            <span>
              Thuế suất thực tế: <strong className="text-slate-900">{formatPercent(current.effectiveTaxRate)}</strong>
            </span>
            <span>TNTT: {formatCurrency(current.taxableIncome)}</span>
          </div>
        </div>

        {/* Card 3: Compulsory Employee Insurance */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span className="flex items-center gap-1.5 uppercase tracking-wide">
              <Shield className="w-4 h-4 text-blue-600" />
              Bảo hiểm NLĐ (10,5%)
            </span>
            <span className="text-blue-700 font-bold">{formatPercent(insShareOfGross)} Gross</span>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1.5 tabular-nums">
            {formatCurrency(current.insurance)}
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 grid grid-cols-3 gap-2 text-[11px] text-slate-500">
            <div>
              <div>BHXH (8%)</div>
              <div className="font-semibold text-slate-800 tabular-nums">{formatCurrency(current.insuranceDetails.social)}</div>
            </div>
            <div>
              <div>BHYT (1,5%)</div>
              <div className="font-semibold text-slate-800 tabular-nums">{formatCurrency(current.insuranceDetails.health)}</div>
            </div>
            <div>
              <div>BHTN (1%)</div>
              <div className="font-semibold text-slate-800 tabular-nums">{formatCurrency(current.insuranceDetails.unemployment)}</div>
            </div>
          </div>
        </div>

        {/* Card 4: Total Cost to Company (CTC) */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span className="flex items-center gap-1.5 uppercase tracking-wide">
              <Building2 className="w-4 h-4 text-indigo-600" />
              Tổng chi phí công ty (CTC)
            </span>
            <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-semibold">
              NSDLĐ +{((EMPLOYER_RATES.bhxh + EMPLOYER_RATES.bhyt + EMPLOYER_RATES.bhtn + employerCost.bhtnldRate) * 100).toFixed(1).replace('.', ',')}%
            </span>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1.5 tabular-nums">
            {formatCurrency(employerCost.totalCostToCompany)}
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span>
              BH công ty đóng: <strong className="text-slate-800">{formatCurrency(employerCost.totalEmployerInsurance)}</strong>
            </span>
            <span>Net / CTC: <strong className="text-emerald-700">{formatPercent(netShareOfCtc)}</strong></span>
          </div>
        </div>
      </div>

      {/* Horizontal Stacked Distribution Bar (100% Gross or 100% CTC) */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900">Phân bổ thu nhập</h3>
            <p className="text-xs text-slate-500">
              {distributionView === 'gross'
                ? '100% lương Gross được chia thành Thực lĩnh, Bảo hiểm NLĐ và Thuế TNCN'
                : '100% chi phí doanh nghiệp chi trả (CTC) cho vị trí của bạn'}
            </p>
          </div>
          <div className="inline-flex bg-slate-100 p-0.5 rounded-lg text-xs">
            <button
              type="button"
              onClick={() => setDistributionView('gross')}
              className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                distributionView === 'gross' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
              }`}
            >
              Theo Gross
            </button>
            <button
              type="button"
              onClick={() => setDistributionView('ctc')}
              className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                distributionView === 'ctc' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
              }`}
            >
              Theo Chi phí Cty
            </button>
          </div>
        </div>

        <div className="h-5 w-full rounded-full bg-slate-100 overflow-hidden flex">
          {distributionView === 'gross' ? (
            <>
              <div
                className="bg-emerald-500 transition-all duration-300"
                style={{ width: `${netShareOfGross * 100}%` }}
                title={`Thực lĩnh: ${formatPercent(netShareOfGross)}`}
              />
              <div
                className="bg-blue-500 transition-all duration-300"
                style={{ width: `${insShareOfGross * 100}%` }}
                title={`Bảo hiểm NLĐ: ${formatPercent(insShareOfGross)}`}
              />
              <div
                className="bg-rose-500 transition-all duration-300"
                style={{ width: `${taxShareOfGross * 100}%` }}
                title={`Thuế TNCN: ${formatPercent(taxShareOfGross)}`}
              />
            </>
          ) : (
            <>
              <div
                className="bg-emerald-500 transition-all duration-300"
                style={{ width: `${netShareOfCtc * 100}%` }}
              />
              <div
                className="bg-blue-500 transition-all duration-300"
                style={{ width: `${empInsShareOfCtc * 100}%` }}
              />
              <div
                className="bg-rose-500 transition-all duration-300"
                style={{ width: `${taxShareOfCtc * 100}%` }}
              />
              <div
                className="bg-indigo-400 transition-all duration-300"
                style={{ width: `${employerInsShareOfCtc * 100}%` }}
              />
            </>
          )}
        </div>

        <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-600">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            <span>
              Thực lĩnh:{' '}
              <strong className="text-slate-900">
                {formatPercent(distributionView === 'gross' ? netShareOfGross : netShareOfCtc)}
              </strong>
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
            <span>
              BH NLĐ:{' '}
              <strong className="text-slate-900">
                {formatPercent(distributionView === 'gross' ? insShareOfGross : empInsShareOfCtc)}
              </strong>
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
            <span>
              Thuế TNCN:{' '}
              <strong className="text-slate-900">
                {formatPercent(distributionView === 'gross' ? taxShareOfGross : taxShareOfCtc)}
              </strong>
            </span>
          </div>
          {distributionView === 'ctc' && (
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-400" />
              <span>
                BH công ty đóng:{' '}
                <strong className="text-slate-900">{formatPercent(employerInsShareOfCtc)}</strong>
              </span>
            </div>
          )}
        </div>
      </div>

      {/* 5-Bracket Progressive Ladder Visualizer */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900">Biểu thuế lũy tiến 5 bậc hiện hành</h3>
            <p className="text-xs text-slate-500">
              Thu nhập tính thuế của bạn được phân bổ qua từng bậc như sau (Luật 109/2025/QH15)
            </p>
          </div>
          <div className="text-xs font-semibold text-slate-700 bg-slate-100 px-3 py-1 rounded-full">
            Tổng thuế: <span className="text-rose-600">{formatCurrency(current.taxAmount)}</span>
          </div>
        </div>

        <div className="space-y-3">
          {NEW_CONFIG.brackets.map((bracket, idx) => {
            const level = idx + 1;
            const item = current.bracketsBreakdown.find((b) => b.level === level);
            const capacityMillion = bracket.max === null ? null : bracket.max - bracket.min;
            const filledMillion = item ? item.amountInBracket / 1_000_000 : 0;
            const fillPct =
              capacityMillion !== null
                ? Math.min(100, (filledMillion / capacityMillion) * 100)
                : filledMillion > 0
                  ? 100
                  : 0;
            const rangeText =
              bracket.min === 0
                ? `Đến ${bracket.max}tr`
                : bracket.max === null
                  ? `Trên ${bracket.min}tr`
                  : `${bracket.min} – ${bracket.max}tr`;

            return (
              <div key={level} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center justify-center w-11 py-0.5 rounded font-bold text-white text-[11px] ${
                        item ? BRACKET_COLORS[idx] : 'bg-slate-300'
                      }`}
                    >
                      {bracket.rate}%
                    </span>
                    <span className={item ? 'font-semibold text-slate-800' : 'text-slate-400'}>
                      Bậc {level} ({rangeText})
                    </span>
                  </div>
                  <div className="text-right tabular-nums">
                    {item ? (
                      <>
                        <span className="font-bold text-slate-900">{formatCurrency(item.tax)}</span>
                        <span className="text-slate-400 ml-1.5 hidden sm:inline">
                          ({formatCurrency(item.amountInBracket)} × {bracket.rate}%)
                        </span>
                      </>
                    ) : (
                      <span className="text-slate-300">0 ₫</span>
                    )}
                  </div>
                </div>
                <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${BRACKET_COLORS[idx]}`}
                    style={{ width: `${fillPct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Marginal Insight Banner */}
        <div className="bg-blue-50/70 border border-blue-100 rounded-xl p-3.5 text-xs text-blue-900 flex items-start gap-2.5">
          <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            {current.taxableIncome <= 0 ? (
              <p>
                Bạn hiện <strong>chưa phải đóng thuế TNCN</strong>. Thu nhập sau bảo hiểm còn dư{' '}
                <strong>{formatCurrency(headroomBeforeTax)}</strong> trước khi chạm Bậc 1 (5%).
              </p>
            ) : current.nextBracketGap !== null ? (
              <p>
                Bạn đang ở <strong>Bậc biên {current.marginalTaxRate}%</strong> — còn cách bậc tiếp theo{' '}
                <strong>{formatCurrency(current.nextBracketGap)}</strong> thu nhập tính thuế.
              </p>
            ) : (
              <p>
                Bạn đang ở <strong>bậc thuế cao nhất (35%)</strong> — mọi phần thu nhập tính thuế vượt 100 triệu/tháng chịu thuế suất 35%.
              </p>
            )}
            <p className="text-blue-800/80">
              Tại mức lương hiện tại, nếu tăng thêm <strong>1.000.000 ₫</strong> Gross, bạn thực nhận thêm khoảng{' '}
              <strong>{formatCurrency(keepPerMillion)}</strong> Net.
            </p>
          </div>
        </div>
      </div>

      {/* Opt-in Legacy Comparison Section (Only shown when toggled ON) */}
      {showLegacyComparison && (
        <div className="bg-amber-50/60 border border-amber-200 rounded-2xl p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <GitCompare className="w-4 h-4 text-amber-600" />
                So sánh với Luật cũ (Trước 2026: 7 bậc &amp; giảm trừ 11tr / 4,4tr)
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                So sánh chuẩn giữa quy định cũ (Luật 2007 + NQ 954/2020) và quy định hiện hành (Luật 109/2025 + NĐ 253/2026)
              </p>
            </div>
            <div className="bg-emerald-600 text-white px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5">
              <TrendingDown className="w-4 h-4" />
              <span>
                {mode === 'netToGross'
                  ? `Giảm Gross cần trả: ${formatCurrency(Math.max(0, legacy.grossIncome - current.grossIncome))}/th`
                  : `Tiết kiệm thuế: ${formatCurrency(Math.max(0, legacy.taxAmount - current.taxAmount))}/th`}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
              <div className="text-xs font-bold text-slate-500 uppercase">Luật cũ (7 bậc · 11tr / 4,4tr)</div>
              <div className="flex justify-between">
                <span className="text-slate-600">Gross:</span>
                <span className="font-semibold tabular-nums">{formatCurrency(legacy.grossIncome)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Thuế TNCN:</span>
                <span className="font-semibold text-rose-600 tabular-nums">{formatCurrency(legacy.taxAmount)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-100 pt-2">
                <span className="font-semibold text-slate-700">Thực lĩnh (Net):</span>
                <span className="font-bold text-slate-900 tabular-nums">{formatCurrency(legacy.netIncome)}</span>
              </div>
            </div>

            <div className="bg-white border-2 border-emerald-500 rounded-xl p-4 space-y-2">
              <div className="text-xs font-bold text-emerald-700 uppercase">Luật hiện hành (5 bậc · 15,5tr / 6,2tr)</div>
              <div className="flex justify-between">
                <span className="text-slate-600">Gross:</span>
                <span className="font-semibold tabular-nums">{formatCurrency(current.grossIncome)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Thuế TNCN:</span>
                <span className="font-semibold text-emerald-700 tabular-nums">{formatCurrency(current.taxAmount)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-100 pt-2">
                <span className="font-semibold text-slate-700">Thực lĩnh (Net):</span>
                <span className="font-bold text-emerald-700 tabular-nums">{formatCurrency(current.netIncome)}</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-4 border border-slate-200">
            <ComparisonChart data={result} period="month" />
          </div>
        </div>
      )}

      {/* Contextual Tax Optimizer Hints */}
      {optimizerHints.length > 0 && (
        <div className="space-y-2.5">
          {optimizerHints.map((hint) => (
            <div
              key={hint.title}
              className={`rounded-xl border p-4 flex items-start gap-3 text-xs ${
                hint.tone === 'emerald'
                  ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                  : hint.tone === 'amber'
                    ? 'bg-amber-50/70 border-amber-200 text-amber-950'
                    : 'bg-blue-50/70 border-blue-200 text-blue-950'
              }`}
            >
              {hint.tone === 'amber' ? (
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              ) : (
                <Lightbulb
                  className={`w-4 h-4 shrink-0 mt-0.5 ${
                    hint.tone === 'emerald' ? 'text-emerald-600' : 'text-blue-600'
                  }`}
                />
              )}
              <div className="space-y-1 flex-1">
                <div className="font-bold">{hint.title}</div>
                <p className="leading-relaxed opacity-90">{hint.body}</p>
                {hint.tone === 'amber' && (
                  <button
                    type="button"
                    onClick={onNavigateToAnnual}
                    className="inline-block font-bold underline mt-1 cursor-pointer"
                  >
                    Chuyển sang tab Quyết toán năm để tính chính xác tiền hoàn thuế →
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Detail Breakdown Table (Clean 1-column default, expands to 2-column if Legacy Comparison ON) */}
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden">
        <div className="p-5 border-b border-slate-100">
          <h3 className="text-base font-bold text-slate-900">Diễn giải chi tiết (VNĐ/tháng)</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Vùng {region} (LTV {formatCurrency(policy.minWageMap[region])}) • Mức tham chiếu {formatCurrency(policy.baseSalary)}
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm text-left text-slate-700">
            <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Khoản mục</th>
                {showLegacyComparison && (
                  <th className="px-4 py-3 text-right">Luật cũ</th>
                )}
                <th className="px-4 py-3 text-right text-slate-800">
                  {showLegacyComparison ? 'Hiện hành' : 'Số tiền (VNĐ)'}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              <tr>
                <th className="px-4 py-3 font-semibold">Lương GROSS</th>
                {showLegacyComparison && <td className="px-4 py-3 text-right">{formatCurrency(legacy.grossIncome)}</td>}
                <td className="px-4 py-3 text-right font-semibold">{formatCurrency(current.grossIncome)}</td>
              </tr>
              <tr>
                <th className="px-4 py-2.5 font-normal text-slate-600">
                  Bảo hiểm xã hội (8%)
                  <span className="block text-[11px] text-slate-400">
                    Trên mức đóng {formatCurrency(current.insuranceDetails.socialHealthBase)}
                  </span>
                </th>
                {showLegacyComparison && (
                  <td className="px-4 py-2.5 text-right text-rose-500">− {formatCurrency(legacy.insuranceDetails.social)}</td>
                )}
                <td className="px-4 py-2.5 text-right text-rose-500">− {formatCurrency(current.insuranceDetails.social)}</td>
              </tr>
              <tr>
                <th className="px-4 py-2.5 font-normal text-slate-600">Bảo hiểm y tế (1,5%)</th>
                {showLegacyComparison && (
                  <td className="px-4 py-2.5 text-right text-rose-500">− {formatCurrency(legacy.insuranceDetails.health)}</td>
                )}
                <td className="px-4 py-2.5 text-right text-rose-500">− {formatCurrency(current.insuranceDetails.health)}</td>
              </tr>
              <tr>
                <th className="px-4 py-2.5 font-normal text-slate-600">
                  Bảo hiểm thất nghiệp (1%)
                  <span className="block text-[11px] text-slate-400">
                    Trên mức đóng {formatCurrency(current.insuranceDetails.unemploymentBase)}
                  </span>
                </th>
                {showLegacyComparison && (
                  <td className="px-4 py-2.5 text-right text-rose-500">− {formatCurrency(legacy.insuranceDetails.unemployment)}</td>
                )}
                <td className="px-4 py-2.5 text-right text-rose-500">− {formatCurrency(current.insuranceDetails.unemployment)}</td>
              </tr>
              <tr className="bg-slate-50/80">
                <th className="px-4 py-3 font-semibold">Thu nhập trước thuế</th>
                {showLegacyComparison && <td className="px-4 py-3 text-right font-medium">{formatCurrency(legacy.incomeBeforeTax)}</td>}
                <td className="px-4 py-3 text-right font-semibold">{formatCurrency(current.incomeBeforeTax)}</td>
              </tr>
              {(current.exemptIncome > 0 || (showLegacyComparison && legacy.exemptIncome > 0)) && (
                <tr>
                  <th className="px-4 py-2.5 font-normal text-slate-600">
                    Thu nhập miễn thuế
                    <span className="block text-[11px] text-slate-400">
                      Ăn ca ({formatCurrency(current.exemptIncomeBreakdown.meal)}) + OT/ca đêm ({formatCurrency(current.exemptIncomeBreakdown.overtime)})
                    </span>
                  </th>
                  {showLegacyComparison && (
                    <td className="px-4 py-2.5 text-right text-emerald-700">− {formatCurrency(legacy.exemptIncome)}</td>
                  )}
                  <td className="px-4 py-2.5 text-right text-emerald-700">− {formatCurrency(current.exemptIncome)}</td>
                </tr>
              )}
              <tr>
                <th className="px-4 py-2.5 font-normal text-slate-600">Giảm trừ bản thân</th>
                {showLegacyComparison && (
                  <td className="px-4 py-2.5 text-right text-slate-500">− {formatCurrency(legacy.personalDeduction)}</td>
                )}
                <td className="px-4 py-2.5 text-right text-slate-700">− {formatCurrency(current.personalDeduction)}</td>
              </tr>
              {current.dependentDeduction > 0 && (
                <tr>
                  <th className="px-4 py-2.5 font-normal text-slate-600">Giảm trừ người phụ thuộc</th>
                  {showLegacyComparison && (
                    <td className="px-4 py-2.5 text-right text-slate-500">− {formatCurrency(legacy.dependentDeduction)}</td>
                  )}
                  <td className="px-4 py-2.5 text-right text-slate-700">− {formatCurrency(current.dependentDeduction)}</td>
                </tr>
              )}
              {current.voluntaryPensionDeduction > 0 && (
                <tr>
                  <th className="px-4 py-2.5 font-normal text-slate-600">
                    Quỹ hưu trí tự nguyện / BH nhân thọ
                    <span className="block text-[11px] text-slate-400">Tối đa 3tr/tháng (Điều 46 NĐ 253/2026)</span>
                  </th>
                  {showLegacyComparison && (
                    <td className="px-4 py-2.5 text-right text-slate-500">− {formatCurrency(legacy.voluntaryPensionDeduction)}</td>
                  )}
                  <td className="px-4 py-2.5 text-right text-emerald-700">− {formatCurrency(current.voluntaryPensionDeduction)}</td>
                </tr>
              )}
              {current.specialDeduction > 0 && (
                <tr>
                  <th className="px-4 py-2.5 font-normal text-slate-600">
                    Giảm trừ y tế, giáo dục (ước tính ÷ 12)
                    <span className="block text-[11px] text-slate-400">Thực tế khấu trừ khi tự quyết toán năm</span>
                  </th>
                  {showLegacyComparison && (
                    <td className="px-4 py-2.5 text-right text-slate-400">Không áp dụng</td>
                  )}
                  <td className="px-4 py-2.5 text-right text-emerald-700">− {formatCurrency(current.specialDeduction)}</td>
                </tr>
              )}
              <tr className="bg-slate-50/80">
                <th className="px-4 py-3 font-semibold">Thu nhập tính thuế</th>
                {showLegacyComparison && <td className="px-4 py-3 text-right font-medium">{formatCurrency(legacy.taxableIncome)}</td>}
                <td className="px-4 py-3 text-right font-semibold">{formatCurrency(current.taxableIncome)}</td>
              </tr>
              <tr>
                <th className="px-4 py-3 font-semibold">Thuế thu nhập cá nhân</th>
                {showLegacyComparison && (
                  <td className="px-4 py-3 text-right font-semibold text-rose-600">− {formatCurrency(legacy.taxAmount)}</td>
                )}
                <td className="px-4 py-3 text-right font-bold text-rose-600">− {formatCurrency(current.taxAmount)}</td>
              </tr>
              <tr className="bg-emerald-50">
                <th className="px-4 py-3.5 font-bold text-emerald-950">Lương Thực lĩnh (NET)</th>
                {showLegacyComparison && (
                  <td className="px-4 py-3.5 text-right font-bold text-slate-700">{formatCurrency(legacy.netIncome)}</td>
                )}
                <td className="px-4 py-3.5 text-right font-extrabold text-emerald-700 text-base">
                  {formatCurrency(current.netIncome)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Employer Cost Breakdown Table (Fixed BHTN unemploymentBase + NĐ 424/2026) */}
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900">Chi phí người sử dụng lao động (VNĐ/tháng)</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              BHXH/BHYT/BHTNLĐ tính trên {formatCurrency(employerCost.socialHealthBase)} • BHTN tính trên{' '}
              {formatCurrency(employerCost.unemploymentBase)}
            </p>
          </div>
          {employerAccidentRateMode !== 'standard05' && (
            <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">
              NĐ 424/2026: BHTNLĐ {(employerCost.bhtnldRate * 100).toFixed(1).replace('.', ',')}%
            </span>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm text-left text-slate-700 tabular-nums">
            <tbody className="divide-y divide-slate-100">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Lương GROSS</th>
                <td className="px-4 py-2.5 text-right">{formatCurrency(employerCost.grossIncome)}</td>
              </tr>
              <tr>
                <th className="px-4 py-2.5 font-normal text-slate-600">BHXH (17%)</th>
                <td className="px-4 py-2.5 text-right">{formatCurrency(employerCost.bhxh)}</td>
              </tr>
              <tr>
                <th className="px-4 py-2.5 font-normal text-slate-600">BHYT (3%)</th>
                <td className="px-4 py-2.5 text-right">{formatCurrency(employerCost.bhyt)}</td>
              </tr>
              <tr>
                <th className="px-4 py-2.5 font-normal text-slate-600">
                  BHTN (1% — trần 20 × LTV Vùng {region})
                </th>
                <td className="px-4 py-2.5 text-right">{formatCurrency(employerCost.bhtn)}</td>
              </tr>
              <tr>
                <th className="px-4 py-2.5 font-normal text-slate-600">
                  BHTNLĐ–BNN ({(employerCost.bhtnldRate * 100).toFixed(1).replace('.', ',')}%)
                </th>
                <td className="px-4 py-2.5 text-right">{formatCurrency(employerCost.bhtnld_bnn)}</td>
              </tr>
              <tr className="bg-slate-50 font-bold text-slate-900">
                <th className="px-4 py-3">Tổng chi phí công ty chi trả (CTC)</th>
                <td className="px-4 py-3 text-right text-base">{formatCurrency(employerCost.totalCostToCompany)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
