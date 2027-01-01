import React from 'react';
import {
  TrendingDown,
  TrendingUp,
  Info,
  Wallet,
  Receipt,
  CheckCircle2,
  AlertTriangle,
  GitCompare,
  ClipboardCheck,
} from 'lucide-react';
import {
  AnnualComparisonResult,
  AnnualTaxResult,
  AnnualTaxYear,
  CASUAL_INCOME_NO_FINALIZATION_THRESHOLD,
} from '../types';
import { formatCurrency, formatPercent } from '../utils/taxCalculator';

interface AnnualSummaryProps {
  data: AnnualComparisonResult;
  taxYear: AnnualTaxYear;
  showLegacyComparison: boolean;
  onToggleLegacyComparison: () => void;
}

const EPSILON = 1;

type SettlementKind = 'refund' | 'due' | 'even';

const getSettlementKind = (settlement: number): SettlementKind => {
  if (settlement < -EPSILON) return 'refund';
  if (settlement > EPSILON) return 'due';
  return 'even';
};

interface SettlementTheme {
  heading: string;
  card: string;
  accent: string;
  chip: string;
  icon: React.ComponentType<{ className?: string }>;
}

const SETTLEMENT_THEME: Record<SettlementKind, SettlementTheme> = {
  refund: {
    heading: 'ĐƯỢC HOÀN THUẾ',
    card: 'bg-emerald-50 border-emerald-200',
    accent: 'text-emerald-700',
    chip: 'bg-emerald-100 text-emerald-800',
    icon: TrendingDown,
  },
  due: {
    heading: 'PHẢI NỘP THÊM',
    card: 'bg-amber-50 border-amber-200',
    accent: 'text-amber-700',
    chip: 'bg-amber-100 text-amber-800',
    icon: TrendingUp,
  },
  even: {
    heading: 'VỪA ĐỦ, KHÔNG PHẢI NỘP THÊM',
    card: 'bg-slate-50 border-slate-200',
    accent: 'text-slate-700',
    chip: 'bg-slate-200 text-slate-700',
    icon: Wallet,
  },
};

const buildReasons = (reg: AnnualTaxResult, kind: SettlementKind, taxYear: AnnualTaxYear): string[] => {
  if (kind === 'even') {
    return [
      'Thu nhập trải đều cả năm và không có khoản giảm trừ bổ sung nào chỉ tính khi quyết toán, ' +
        'nên tổng thuế tạm khấu trừ hằng tháng khớp đúng với nghĩa vụ thuế cả năm.',
    ];
  }

  const reasons: string[] = [];

  if (reg.months.some((m) => m.bonus > 0)) {
    reasons.push(
      'Khoản thưởng một lần (thưởng Tết, lương tháng 13...) bị tạm khấu trừ ở bậc thuế cao của riêng tháng chi trả. ' +
        'Khi quyết toán, thu nhập được dàn đều trên biểu thuế 12 tháng nên rơi về bậc thấp hơn.'
    );
  }

  if (reg.annual.specialDeduction > 0) {
    reasons.push(
      'Chi phí y tế (tối đa 23tr/năm) và giáo dục - đào tạo (tối đa 24tr/năm) chỉ được giảm trừ khi tự quyết toán năm, ' +
        'doanh nghiệp không trừ khi tạm khấu trừ hằng tháng.'
    );
  }

  if (reg.months.some((m) => m.salary === 0)) {
    reasons.push(
      'Bạn không làm việc đủ 12 tháng nhưng cá nhân cư trú vẫn được giảm trừ bản thân đủ 12 tháng (186 triệu/năm) khi quyết toán.'
    );
  }

  if (reg.casualIncomeYear > 0) {
    reasons.push(
      `Thu nhập vãng lai (${formatCurrency(reg.casualIncomeYear)}/năm) đã bị tạm khấu trừ 10% (${formatCurrency(reg.casualWithheldTax)}) tại nguồn. ` +
        'Khi gộp vào quyết toán lũy tiến, nếu bậc biên thực tế của bạn cao hơn 10% sẽ phải nộp thêm, ngược lại nếu thấp hơn 10% sẽ được hoàn.'
    );
  }

  if (taxYear === 2026 && reasons.length === 0) {
    reasons.push(
      'Năm 2026 là năm chuyển tiếp (trần BHXH tăng từ 46,8tr lên 50,6tr và trần ăn ca tăng từ 730k lên 1,2tr từ 01/07/2026), ' +
        'khiến thu nhập tính thuế giữa 6 tháng đầu và 6 tháng cuối năm không hoàn toàn bằng nhau.'
    );
  }

  if (reasons.length === 0) {
    reasons.push(
      'Thuế tạm khấu trừ tính trên từng tháng riêng lẻ, còn quyết toán năm gộp cả năm lên biểu thuế năm nên có thể chênh lệch khi thu nhập giữa các tháng khác nhau.'
    );
  }

  return reasons;
};

type RowTone = 'plain' | 'deduction' | 'subtotal' | 'total';

interface SummaryRow {
  label: string;
  note?: string;
  oldValue: number;
  newValue: number;
  diff?: number;
  tone: RowTone;
  favorable?: 'higher' | 'lower';
  hidden?: boolean;
  oldNotApplicableLabel?: string;
}

const TONE_ROW_CLASS: Record<RowTone, string> = {
  plain: '',
  deduction: '',
  subtotal: 'bg-slate-50',
  total: 'bg-emerald-50',
};

const TONE_VALUE_CLASS: Record<RowTone, string> = {
  plain: '',
  deduction: 'text-rose-500',
  subtotal: 'font-semibold',
  total: 'font-bold text-emerald-700',
};

export const AnnualSummary: React.FC<AnnualSummaryProps> = ({
  data,
  taxYear,
  showLegacyComparison,
  onToggleLegacyComparison,
}) => {
  const { oldReg, newReg } = data;
  const kind = getSettlementKind(newReg.settlement);
  const theme = SETTLEMENT_THEME[kind];
  const SettlementIcon = theme.icon;
  const reasons = buildReasons(newReg, kind, taxYear);

  const avgCasualPerMonth = newReg.casualIncomeYear / 12;
  const casualExemptFromFinalization =
    newReg.casualIncomeYear > 0 && avgCasualPerMonth <= CASUAL_INCOME_NO_FINALIZATION_THRESHOLD;
  const mustSelfFinalize =
    newReg.annual.specialDeduction > 0 ||
    newReg.casualIncomeYear > 0 ||
    kind === 'due' ||
    newReg.months.some((m) => m.salary === 0);

  const rows: SummaryRow[] = [
    {
      label: 'Tổng thu nhập năm',
      note:
        newReg.casualIncomeYear > 0
          ? `Lương + thưởng + vãng lai (${formatCurrency(newReg.casualIncomeYear)})`
          : 'Lương 12 tháng + thưởng',
      oldValue: oldReg.annual.grossIncome,
      newValue: newReg.annual.grossIncome,
      tone: 'plain',
    },
    {
      label: 'Bảo hiểm xã hội (8%)',
      oldValue: oldReg.annual.insuranceDetails.social,
      newValue: newReg.annual.insuranceDetails.social,
      tone: 'deduction',
    },
    {
      label: 'Bảo hiểm y tế (1,5%)',
      oldValue: oldReg.annual.insuranceDetails.health,
      newValue: newReg.annual.insuranceDetails.health,
      tone: 'deduction',
    },
    {
      label: 'Bảo hiểm thất nghiệp (1%)',
      oldValue: oldReg.annual.insuranceDetails.unemployment,
      newValue: newReg.annual.insuranceDetails.unemployment,
      tone: 'deduction',
    },
    {
      label: 'Thu nhập trước thuế',
      oldValue: oldReg.annual.incomeBeforeTax,
      newValue: newReg.annual.incomeBeforeTax,
      tone: 'subtotal',
    },
    {
      label: 'Thu nhập miễn thuế',
      note:
        taxYear === 2026
          ? 'Ăn giữa ca (H1: 730k, H2: 1,2tr) + làm thêm giờ, ban đêm'
          : 'Ăn giữa ca (tối đa 1,2tr/tháng) + làm thêm giờ, ban đêm',
      oldValue: oldReg.annual.exemptIncome,
      newValue: newReg.annual.exemptIncome,
      tone: 'deduction',
      favorable: 'higher',
      hidden: oldReg.annual.exemptIncome <= 0 && newReg.annual.exemptIncome <= 0,
    },
    {
      label: 'Giảm trừ bản thân (cả năm)',
      note: 'Đủ 12 tháng kể cả khi không làm việc trọn năm',
      oldValue: oldReg.annual.personalDeduction,
      newValue: newReg.annual.personalDeduction,
      tone: 'deduction',
      favorable: 'higher',
    },
    {
      label: 'Giảm trừ người phụ thuộc',
      oldValue: oldReg.annual.dependentDeduction,
      newValue: newReg.annual.dependentDeduction,
      tone: 'deduction',
      favorable: 'higher',
      hidden: oldReg.annual.dependentDeduction <= 0 && newReg.annual.dependentDeduction <= 0,
    },
    {
      label: 'Quỹ hưu trí tự nguyện / BH nhân thọ',
      note: 'Điều 46 NĐ 253/2026: tối đa 3tr/tháng (36tr/năm)',
      oldValue: oldReg.annual.voluntaryPensionDeduction,
      newValue: newReg.annual.voluntaryPensionDeduction,
      tone: 'deduction',
      favorable: 'higher',
      hidden:
        oldReg.annual.voluntaryPensionDeduction <= 0 && newReg.annual.voluntaryPensionDeduction <= 0,
    },
    {
      label: 'Giảm trừ chi phí y tế / giáo dục',
      note: 'Bắt buộc tự quyết toán năm (tối đa 23tr y tế + 24tr giáo dục)',
      oldValue: oldReg.annual.specialDeduction,
      newValue: newReg.annual.specialDeduction,
      tone: 'deduction',
      favorable: 'higher',
      hidden: oldReg.annual.specialDeduction <= 0 && newReg.annual.specialDeduction <= 0,
      oldNotApplicableLabel: 'Không áp dụng',
    },
    {
      label: 'Thu nhập tính thuế cả năm',
      oldValue: oldReg.annual.taxableIncome,
      newValue: newReg.annual.taxableIncome,
      tone: 'subtotal',
    },
    {
      label: 'Thuế TNCN phải nộp cả năm',
      note: `Thuế suất thực tế: ${formatPercent(newReg.annual.effectiveTaxRate)} • Bậc biên: ${newReg.annual.marginalTaxRate}%`,
      oldValue: oldReg.annual.taxAmount,
      newValue: newReg.annual.taxAmount,
      diff: data.diffTax,
      tone: 'deduction',
      favorable: 'lower',
    },
    {
      label: 'Thực nhận cả năm (Net)',
      oldValue: oldReg.netIncomeYear,
      newValue: newReg.netIncomeYear,
      diff: data.diffNet,
      tone: 'total',
      favorable: 'higher',
    },
  ];

  const visibleRows = rows.filter((r) => !r.hidden);

  const renderAmount = (value: number, tone: RowTone): string =>
    tone === 'deduction' ? `− ${formatCurrency(value)}` : formatCurrency(value);

  const renderDiffCell = (row: SummaryRow): React.ReactNode => {
    const diff = row.diff !== undefined ? row.diff : row.newValue - row.oldValue;
    if (Math.abs(diff) < EPSILON) {
      return <span className="text-slate-300">—</span>;
    }
    let color = 'text-slate-700';
    if (row.favorable === 'higher') color = diff > 0 ? 'text-emerald-600' : 'text-amber-600';
    if (row.favorable === 'lower') color = diff < 0 ? 'text-emerald-600' : 'text-amber-600';
    return <span className={`font-semibold ${color}`}>{formatCurrency(diff)}</span>;
  };

  return (
    <div className="space-y-6">
      {/* Top Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-slate-600">
          <span className="inline-block w-2 h-2 rounded-full bg-blue-600" />
          <span>
            {taxYear === 2026 ? (
              <>
                <strong className="text-slate-900">Quyết toán năm 2026 (Chuyển tiếp H1/H2)</strong> • Hạn tự quyết toán: <strong>30/04/2027</strong>
              </>
            ) : (
              <>
                <strong className="text-slate-900">Dự tính quyết toán năm 2027</strong> • NĐ 161/2026 &amp; NĐ 399/2026 (trọn 12 tháng)
              </>
            )}
          </span>
        </div>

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
      </div>

      {/* 1. Primary Annual Settlement Card */}
      <div className={`rounded-2xl shadow-xs border p-6 ${theme.card}`}>
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <Receipt className="w-5 h-5 text-slate-600" />
          <h3 className="text-lg font-bold text-slate-900">
            Kết quả quyết toán thuế TNCN năm {taxYear}
          </h3>
          <span className="ml-auto text-xs font-bold px-2.5 py-1 rounded-full bg-slate-900 text-white">
            Luật hiện hành (5 bậc)
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
          <div className="bg-white/80 border border-slate-200/80 rounded-xl p-3.5">
            <div className="text-xs text-slate-500">Tổng thực nhận cả năm (Net)</div>
            <div className="text-lg font-extrabold text-emerald-700 mt-0.5 tabular-nums">
              {formatCurrency(newReg.netIncomeYear)}
            </div>
            <div className="text-[11px] text-slate-400">
              ≈ {formatCurrency(newReg.netIncomeYear / 12)}/tháng
            </div>
          </div>

          <div className="bg-white/80 border border-slate-200/80 rounded-xl p-3.5">
            <div className="text-xs text-slate-500">Thuế phải nộp cả năm</div>
            <div className="text-lg font-extrabold text-slate-900 mt-0.5 tabular-nums">
              {formatCurrency(newReg.annual.taxAmount)}
            </div>
            <div className="text-[11px] text-slate-400">
              Thuế suất thực tế {formatPercent(newReg.annual.effectiveTaxRate)}
            </div>
          </div>

          <div className="bg-white/80 border border-slate-200/80 rounded-xl p-3.5">
            <div className="text-xs text-slate-500">Đã tạm khấu trừ trong năm</div>
            <div className="text-lg font-extrabold text-slate-900 mt-0.5 tabular-nums">
              {formatCurrency(newReg.totalWithheld)}
            </div>
            <div className="text-[11px] text-slate-400">
              {newReg.casualWithheldTax > 0
                ? `Gồm ${formatCurrency(newReg.casualWithheldTax)} thuế vãng lai 10%`
                : 'Khấu trừ qua 12 tháng lương'}
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-300/60 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
          <div className={`flex items-center gap-2 font-bold ${theme.accent}`}>
            <SettlementIcon className="w-5 h-5" />
            <span className="text-sm sm:text-base">{theme.heading}</span>
          </div>
          <div className={`text-2xl sm:text-3xl font-extrabold tabular-nums ${theme.accent}`}>
            {formatCurrency(Math.abs(newReg.settlement))}
          </div>
        </div>

        <div className="mt-4 bg-white/80 border border-slate-200 rounded-xl p-4">
          <div className="flex items-start gap-2.5">
            <Info className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
            <div className="space-y-1.5 text-xs sm:text-sm text-slate-600">
              {reasons.map((reason, idx) => (
                <p key={idx}>{reason}</p>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 2. Smart Self-Finalization Checklist (NĐ 253/2026) */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
        <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <ClipboardCheck className="w-4 h-4 text-blue-600" />
          Checklist thủ tục quyết toán năm {taxYear}
        </h4>

        <div className="space-y-2.5 text-xs text-slate-700">
          {newReg.annual.specialDeduction > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-start gap-2.5 text-amber-950">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="font-bold">
                  Bắt buộc tự quyết toán trực tiếp với cơ quan thuế (Khoản 3 Điều 51 NĐ 253/2026/NĐ-CP)
                </div>
                <p>
                  Vì bạn có khai giảm trừ <strong>y tế / giáo dục ({formatCurrency(newReg.annual.specialDeduction)})</strong>,
                  bạn <strong>không được ủy quyền</strong> cho công ty quyết toán thay. Cần chuẩn bị: hóa đơn điện tử mang tên người nộp thuế/NPT,
                  bảng kê chi phí khám chữa bệnh theo mẫu Bộ Y tế (với y tế), và không trùng phần đã được BHYT/bảo hiểm khác chi trả.
                </p>
              </div>
            </div>
          )}

          {casualExemptFromFinalization && (
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 flex items-start gap-2.5 text-blue-950">
              <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <div>
                <strong>Lưu ý thu nhập vãng lai (Điều 51 NĐ 253/2026):</strong> Thu nhập vãng lai bình quân của bạn là{' '}
                <strong>{formatCurrency(avgCasualPerMonth)}/tháng</strong> (≤ 15 triệu/tháng) và đã khấu trừ 10%. Nếu gộp vào làm phát sinh{' '}
                <em>nộp thêm thuế</em>, bạn có quyền <strong>không quyết toán phần thu nhập vãng lai này</strong> (giữ nguyên mức đã khấu trừ 10%).
              </div>
            </div>
          )}

          <ul className="space-y-1.5 pl-1">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                <strong>Hình thức thực hiện:</strong>{' '}
                {mustSelfFinalize
                  ? 'Nên tự quyết toán trực tiếp trên eTax Mobile hoặc Cổng Thuế điện tử (hạn 30/04 năm sau).'
                  : 'Nếu chỉ có thu nhập tại 1 công ty trọn năm và không giảm trừ y tế/giáo dục, bạn có thể ủy quyền cho công ty quyết toán thay (trước 31/03).'}
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                <strong>Chứng từ cần lấy từ công ty:</strong> Chứng từ khấu trừ thuế TNCN điện tử &amp; Thư xác nhận thu nhập cả năm {taxYear}.
              </span>
            </li>
            {newReg.annual.voluntaryPensionDeduction > 0 && (
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Chứng từ BH nhân thọ / Quỹ hưu trí tự nguyện:</strong> Lưu hóa đơn/biên lai đóng phí do doanh nghiệp bảo hiểm cấp để giảm trừ tối đa 3tr/tháng (Điều 46 NĐ 253/2026).
                </span>
              </li>
            )}
          </ul>
        </div>
      </div>

      {/* 3. Single Authoritative Annual Detail Table (1-col by default, 3-col if Legacy Comparison ON) */}
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden">
        <div className="p-5 border-b border-slate-100">
          <h3 className="text-base font-bold text-slate-900">Diễn giải chi tiết cả năm {taxYear} (VNĐ)</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Tổng hợp 12 tháng theo biểu thuế năm và các khoản giảm trừ thực tế
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm text-left text-slate-700 tabular-nums">
            <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Khoản mục</th>
                {showLegacyComparison && <th className="px-4 py-3 text-right">Luật cũ</th>}
                <th className="px-4 py-3 text-right text-slate-800">
                  {showLegacyComparison ? 'Hiện hành' : 'Số tiền (VNĐ)'}
                </th>
                {showLegacyComparison && <th className="px-4 py-3 text-right">Chênh lệch</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleRows.map((row: SummaryRow) => (
                <tr key={row.label} className={TONE_ROW_CLASS[row.tone]}>
                  <th className="px-4 py-3 font-semibold">
                    {row.label}
                    {row.note && (
                      <span className="block text-xs font-normal text-slate-400">{row.note}</span>
                    )}
                  </th>
                  {showLegacyComparison &&
                    (row.oldNotApplicableLabel && row.oldValue <= 0 ? (
                      <td className="px-4 py-3 text-right whitespace-nowrap text-slate-400">
                        {row.oldNotApplicableLabel}
                      </td>
                    ) : (
                      <td
                        className={`px-4 py-3 text-right whitespace-nowrap ${TONE_VALUE_CLASS[row.tone]}`}
                      >
                        {renderAmount(row.oldValue, row.tone)}
                      </td>
                    ))}
                  <td
                    className={`px-4 py-3 text-right whitespace-nowrap ${TONE_VALUE_CLASS[row.tone]}`}
                  >
                    {renderAmount(row.newValue, row.tone)}
                  </td>
                  {showLegacyComparison && (
                    <td className="px-4 py-3 text-right whitespace-nowrap">{renderDiffCell(row)}</td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {showLegacyComparison && (
          <p className="px-4 py-3 text-xs text-slate-500 bg-slate-50 border-t border-slate-100">
            Cột chênh lệch = Luật hiện hành (5 bậc, 15,5tr/6,2tr) − Luật cũ (7 bậc, 11tr/4,4tr). Tiết kiệm thuế cả năm:{' '}
            <strong className="text-emerald-700">{formatCurrency(Math.max(0, -data.diffTax))}</strong>.
          </p>
        )}
      </div>

      {/* 4. Opt-in Legacy Settlement Comparison */}
      {showLegacyComparison && (
        <div className="bg-amber-50/60 border border-amber-200 rounded-2xl p-5">
          <h4 className="text-sm font-bold text-slate-900 mb-3">
            So sánh số phải quyết toán: Luật cũ vs Hiện hành
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(
              [
                { label: 'Luật cũ (Trước 2026)', reg: oldReg },
                { label: 'Luật hiện hành (2026–2027)', reg: newReg },
              ] as { label: string; reg: AnnualTaxResult }[]
            ).map(({ label, reg }) => {
              const regKind = getSettlementKind(reg.settlement);
              const regTheme = SETTLEMENT_THEME[regKind];
              return (
                <div key={label} className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-500 mb-1.5">{label}</div>
                  <div className={`text-lg font-bold tabular-nums ${regTheme.accent}`}>
                    {formatCurrency(Math.abs(reg.settlement))}
                  </div>
                  <span
                    className={`inline-block mt-2 text-xs font-semibold px-2 py-0.5 rounded ${regTheme.chip}`}
                  >
                    {regTheme.heading}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
