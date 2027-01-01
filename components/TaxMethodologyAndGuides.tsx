import React, { useMemo, useState } from 'react';
import {
  Scale,
  BookOpen,
  Calculator,
  HelpCircle,
  CheckCircle2,
  ExternalLink,
  ShieldCheck,
  Calendar,
  Globe,
  FileText,
  ArrowRight,
  Info,
  Sparkles,
  Users,
  History,
  GitCompare,
} from 'lucide-react';
import {
  calculateComparison,
  formatCurrency,
  OLD_CONFIG,
  NEW_CONFIG,
  INSURANCE_RATES,
  BHXH_MAX_CAP,
  LUONG_CO_BAN,
  REGIONAL_MIN_WAGE_2027,
  BASE_SALARY_CURRENT,
} from '../utils/taxCalculator';
import {
  MEAL_ALLOWANCE_CAP_OLD,
  MEAL_ALLOWANCE_CAP_NEW,
  VOLUNTARY_PENSION_CAP_NEW,
  MEDICAL_DEDUCTION_CAP_YEAR,
  EDUCATION_DEDUCTION_CAP_YEAR,
  DEPENDENT_INCOME_THRESHOLD,
  CASUAL_INCOME_WITHHOLDING_THRESHOLD,
  CASUAL_INCOME_NO_FINALIZATION_THRESHOLD,
  TaxPeriod,
} from '../types';
import { LawChangelog } from './LawChangelog';
import { BracketTable } from './BracketTable';
import { DeductionDetailTable } from './DeductionDetailTable';
import { TaxReductionChart } from './TaxReductionChart';

export type AppTabId = 'calculator' | 'annual' | 'offer' | 'profiles' | 'latePayment' | 'guides';

export interface TaxMethodologyAndGuidesProps {
  onNavigateToTab?: (tab: AppTabId) => void;
  onQuickLoadSalary?: (gross: number, dependents: number, targetPeriod?: TaxPeriod) => void;
}

type GuideSubTab = 'methodology' | 'changelog' | 'legacyAnalysis';

interface LegalSourceItem {
  code: string;
  title: string;
  issuedBy: string;
  effectiveDate: string;
  scope: string;
  govUrl: string;
  tvplUrl: string;
}

const OFFICIAL_LEGAL_SOURCES: LegalSourceItem[] = [
  {
    code: 'Luật số 109/2025/QH15',
    title: 'Luật Thuế thu nhập cá nhân 2025 (sửa đổi bởi Luật 09/2026 & 33/2026)',
    issuedBy: 'Quốc hội khóa XV (thông qua 10/12/2025)',
    effectiveDate: 'Kỳ tính thuế 2026 & 2027',
    scope: 'Rút gọn biểu thuế lũy tiến từ 7 bậc xuống 5 bậc (5%, 10%, 20%, 30%, 35%); nâng ngưỡng chịu thuế suất 35% lên 100 triệu đồng/tháng; quy định khung giảm trừ gia cảnh, y tế, giáo dục.',
    govUrl: 'https://vanban.chinhphu.vn/?classid=1&docid=216495&pageid=27160&typegroupid=1',
    tvplUrl: 'https://thuvienphapluat.vn/van-ban/Thue-Phi-Le-Phi/Luat-Thue-thu-nhap-ca-nhan-2025-so-109-2025-QH15-665870.aspx',
  },
  {
    code: 'Nghị quyết 110/2025/UBTVQH15',
    title: 'Điều chỉnh mức giảm trừ gia cảnh thuế TNCN',
    issuedBy: 'Ủy ban Thường vụ Quốc hội',
    effectiveDate: 'Từ kỳ tính thuế 2026',
    scope: 'Giảm trừ bản thân: 15,5 triệu đồng/tháng (186 triệu/năm); giảm trừ mỗi người phụ thuộc: 6,2 triệu đồng/tháng (74,4 triệu/năm).',
    govUrl: 'https://vanban.chinhphu.vn/',
    tvplUrl: 'https://thuvienphapluat.vn/van-ban/Thue-Phi-Le-Phi/Nghi-quyet-110-2025-UBTVQH15-muc-giam-tru-gia-canh-thue-thu-nhap-ca-nhan-665865.aspx',
  },
  {
    code: 'Nghị định 253/2026/NĐ-CP',
    title: 'Quy định chi tiết và hướng dẫn thi hành Luật Thuế TNCN',
    issuedBy: 'Chính phủ (ban hành 30/06/2026)',
    effectiveDate: '01/07/2026 (tiền lương từ kỳ 2026)',
    scope: 'Miễn thuế 100% tiền lương OT/ca đêm trong giới hạn BLLĐ (Điều 26); trần ăn ca 1,2tr/tháng từ 01/07/2026 (Điều 8); giảm trừ quỹ hưu trí bổ sung/BH nhân thọ tối đa 3tr/tháng (Điều 46); giảm trừ y tế 23tr & giáo dục 24tr/năm — bắt buộc tự quyết toán (Điều 49 & 51); vãng lai khấu trừ 10% từ 5tr/lần (Điều 50).',
    govUrl: 'https://vanban.chinhphu.vn/?classid=1&docid=218684&pageid=27160',
    tvplUrl: 'https://thuvienphapluat.vn/van-ban/Thue-Phi-Le-Phi/Nghi-dinh-253-2026-ND-CP-huong-dan-Luat-Thue-thu-nhap-ca-nhan-699193.aspx',
  },
  {
    code: 'Thông tư 87/2026/TT-BTC',
    title: 'Hướng dẫn Luật Thuế TNCN và Nghị định 253/2026/NĐ-CP',
    issuedBy: 'Bộ Tài chính (ban hành 30/06/2026)',
    effectiveDate: '01/07/2026',
    scope: 'Nâng ngưỡng thu nhập bình quân tháng tối đa của người phụ thuộc từ 1 triệu lên 3 triệu đồng/tháng; hướng dẫn hồ sơ chứng minh người phụ thuộc.',
    govUrl: 'https://vanban.chinhphu.vn/?docid=218772&pageid=27160',
    tvplUrl: 'https://thuvienphapluat.vn/van-ban/Thue-Phi-Le-Phi/Thong-tu-87-2026-TT-BTC-huong-dan-Luat-Thue-thu-nhap-ca-nhan-Nghi-dinh-253-2026-ND-CP-713265.aspx',
  },
  {
    code: 'Nghị định 161/2026/NĐ-CP',
    title: 'Quy định mức lương cơ sở (mức tham chiếu BHXH/BHYT)',
    issuedBy: 'Chính phủ (ban hành 15/05/2026)',
    effectiveDate: '01/07/2026 & năm 2027',
    scope: 'Tăng mức lương cơ sở từ 2.340.000 ₫ lên 2.530.000 ₫/tháng → mức tham chiếu đóng BHXH/BHYT theo Điều 5 NĐ 158/2025/NĐ-CP tăng tương ứng, đẩy trần đóng BHXH & BHYT (20×) lên 50.600.000 ₫/tháng.',
    govUrl: 'https://xaydungchinhsach.chinhphu.vn/toan-van-nghi-dinh-161-2026-nd-cp-quy-dinh-muc-luong-co-so-va-che-do-tien-thuong-119260517103309025.htm',
    tvplUrl: 'https://thuvienphapluat.vn/van-ban/Lao-dong-Tien-luong/Nghi-dinh-161-2026-ND-CP-muc-luong-co-so-doi-voi-can-bo-cong-chuc-vien-chuc-luc-luong-vu-trang-705681.aspx',
  },
  {
    code: 'Nghị định 399/2026/NĐ-CP',
    title: 'Mức lương tối thiểu vùng áp dụng từ năm 2027',
    issuedBy: 'Chính phủ (ban hành 02/11/2026)',
    effectiveDate: '01/01/2027',
    scope: 'Thay thế NĐ 293/2025/NĐ-CP. Lương tối thiểu tháng: Vùng I 5.700.000 ₫, Vùng II 5.080.000 ₫, Vùng III 4.450.000 ₫, Vùng IV 4.040.000 ₫. Trần đóng BHTN (20×) tăng lên 114 / 101,6 / 89 / 80,8 triệu ₫/tháng.',
    govUrl: 'https://xaydungchinhsach.chinhphu.vn/tu-01-01-2027-luong-toi-thieu-vung-tang-muc-dong-bhxh-bhyt-bhtn-thay-doi-the-nao-11926122517354808.htm',
    tvplUrl: 'https://thuvienphapluat.vn/lao-dong-tien-luong/nghi-dinh-3992026ndcp-tang-luong-toi-thieu-vung-tu-112027-cu-the-ra-sao-67845.html',
  },
  {
    code: 'Nghị định 424/2026/NĐ-CP',
    title: 'Giảm tỷ lệ đóng Quỹ BHTNLĐ-BNN của NSDLĐ năm 2027',
    issuedBy: 'Chính phủ (ban hành 27/11/2026)',
    effectiveDate: '01/02/2027 – 31/12/2027',
    scope: 'Giảm tỷ lệ đóng của doanh nghiệp vào Quỹ bảo hiểm tai nạn lao động, bệnh nghề nghiệp từ 0,5% xuống 0,3% (mặc định; 0% với DN thành lập mới từ hộ KD/HTX đủ điều kiện).',
    govUrl: 'https://vanban.chinhphu.vn/',
    tvplUrl: 'https://thuvienphapluat.vn/van-ban/Bao-hiem/Nghi-dinh-424-2026-ND-CP-muc-dong-bao-hiem-xa-hoi-bat-buoc-vao-Quy-bao-hiem-tai-nan-lao-dong-704104.aspx',
  },
  {
    code: 'Luật 33/2026/QH16 & NĐ 398/2026/NĐ-CP',
    title: 'Chính sách hỗ trợ thuế cho Hộ & Cá nhân kinh doanh (2026–2027)',
    issuedBy: 'Quốc hội & Chính phủ',
    effectiveDate: '2026 – 2027 (Luật 33 từ 01/01/2027)',
    scope: 'Giảm 30% thuế TNCN năm 2026–2027 cho cá nhân kinh doanh doanh thu ≤ 10 tỷ (NĐ 398) & nâng ngưỡng tự chọn phương pháp tính thuế lên 10 tỷ (Luật 33). Lưu ý: KHÔNG áp dụng cho thu nhập từ tiền lương, tiền công.',
    govUrl: 'https://xaydungchinhsach.chinhphu.vn/giam-thue-thu-nhap-ca-nhan-thue-thu-nhap-doanh-nghiep-119261101192523427.htm',
    tvplUrl: 'https://thuvienphapluat.vn/van-ban/Thue-Phi-Le-Phi/Nghi-dinh-398-2026-ND-CP-huong-dan-Nghi-quyet-43-2026-QH16-giam-thue-thu-nhap-ca-nhan-731163.aspx',
  },
];

interface BenchmarkSpec {
  gross: number;
  dependents: number;
  label: string;
  highlight?: boolean;
}

const BENCHMARK_SPECS: BenchmarkSpec[] = [
  { gross: 17_000_000, dependents: 0, label: '17 triệu (0 NPT)' },
  { gross: 20_000_000, dependents: 0, label: '20 triệu (0 NPT)' },
  { gross: 25_000_000, dependents: 1, label: '25 triệu (1 NPT)' },
  { gross: 30_000_000, dependents: 1, label: '30 triệu (1 NPT)' },
  { gross: 50_000_000, dependents: 1, label: '50 triệu (1 NPT)', highlight: true },
  { gross: 80_000_000, dependents: 2, label: '80 triệu (2 NPT)' },
  { gross: 100_000_000, dependents: 2, label: '100 triệu (2 NPT)' },
];

export const TaxMethodologyAndGuides: React.FC<TaxMethodologyAndGuidesProps> = ({
  onNavigateToTab,
  onQuickLoadSalary,
}) => {
  const [subTab, setSubTab] = useState<GuideSubTab>('methodology');

  const workedExample50M = useMemo(() => {
    const minWage = REGIONAL_MIN_WAGE_2027.I;
    const oldSide = calculateComparison(
      50_000_000,
      1,
      'I',
      null,
      OLD_CONFIG.personalDeduction,
      OLD_CONFIG.dependentDeduction,
      minWage,
      undefined,
      BASE_SALARY_CURRENT
    ).oldReg;
    const newSide = calculateComparison(
      50_000_000,
      1,
      'I',
      null,
      NEW_CONFIG.personalDeduction,
      NEW_CONFIG.dependentDeduction,
      minWage,
      undefined,
      BASE_SALARY_CURRENT
    ).newReg;
    const savingsMonth = oldSide.taxAmount - newSide.taxAmount;
    const savingsYear = savingsMonth * 12;
    const savingsPct = ((savingsMonth / oldSide.taxAmount) * 100).toFixed(1);
    return { oldSide, newSide, savingsMonth, savingsYear, savingsPct };
  }, []);

  const benchmarkRows = useMemo(() => {
    const minWage = REGIONAL_MIN_WAGE_2027.I;
    return BENCHMARK_SPECS.map((spec) => {
      const oldSide = calculateComparison(
        spec.gross,
        spec.dependents,
        'I',
        null,
        OLD_CONFIG.personalDeduction,
        OLD_CONFIG.dependentDeduction,
        minWage,
        undefined,
        BASE_SALARY_CURRENT
      ).oldReg;
      const newSide = calculateComparison(
        spec.gross,
        spec.dependents,
        'I',
        null,
        NEW_CONFIG.personalDeduction,
        NEW_CONFIG.dependentDeduction,
        minWage,
        undefined,
        BASE_SALARY_CURRENT
      ).newReg;
      const savingsYear = (oldSide.taxAmount - newSide.taxAmount) * 12;
      return {
        ...spec,
        oldTax: oldSide.taxAmount,
        newTax: newSide.taxAmount,
        savingsYear,
        newNet: newSide.netIncome,
      };
    });
  }, []);

  return (
    <section
      aria-label="Luật Thuế TNCN 2027, Phương pháp tính, Lịch sử luật và Phân tích biểu thuế"
      className="space-y-6"
    >
      {/* Sub-tab Switcher */}
      <div className="bg-white border border-slate-200 rounded-2xl p-2 flex flex-wrap gap-1.5 shadow-xs">
        {(
          [
            { id: 'methodology', label: 'Phương pháp & Căn cứ 2027', icon: BookOpen },
            { id: 'changelog', label: 'Lịch sử luật (2007–2027)', icon: History },
            { id: 'legacyAnalysis', label: 'Phân tích 7 bậc vs 5 bậc', icon: GitCompare },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setSubTab(id)}
            className={`flex-1 min-w-[180px] flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
              subTab === id
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Icon className="w-4 h-4" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {subTab === 'changelog' && <LawChangelog />}

      {subTab === 'legacyAnalysis' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden">
            <div className="p-6 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <GitCompare className="w-5 h-5 text-blue-600" />
                So sánh Biểu thuế 7 bậc cũ (Luật 2007) và 5 bậc hiện hành (Luật 109/2025)
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Lưu trữ phục vụ tra cứu lịch sử cải cách biểu thuế lũy tiến Việt Nam.
              </p>
            </div>
            <BracketTable />
          </div>

          <DeductionDetailTable />

          <TaxReductionChart />
        </div>
      )}

      {subTab === 'methodology' && (
        <div className="space-y-8">
          {/* 1. Trust & Verification Banner */}
          <div className="bg-gradient-to-r from-slate-900 to-blue-950 text-white rounded-2xl p-6 sm:p-8 shadow-md">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              <div className="space-y-3 max-w-3xl">
                <div className="inline-flex items-center gap-2 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-3 py-1 rounded-full text-xs font-semibold">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>Đã đối chiếu đầy đủ văn bản hiệu lực năm 2027 (Luật 109/2025, NĐ 253/2026, NĐ 161/2026, NĐ 399/2026, NĐ 424/2026)</span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                  Phương Pháp Tính Thuế TNCN 2027, Căn Cứ Pháp Lý &amp; Giải Đáp Chi Tiết
                </h2>
                <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
                  Minh bạch hóa toàn bộ công thức tính lương Gross ⇄ Net, bảo hiểm bắt buộc (trần BHXH/BHYT mới 50,6 triệu ₫,
                  trần BHTN mới theo NĐ 399/2026), giảm trừ gia cảnh, giảm trừ quỹ hưu trí/BH nhân thọ (3 triệu/tháng), chi phí y tế/giáo dục
                  và hướng dẫn quyết toán năm 2026–2027.
                </p>
              </div>

              <div className="bg-white/10 backdrop-blur-sm border border-white/15 rounded-xl p-4 text-xs space-y-2 shrink-0">
                <div className="flex items-center gap-2 font-bold text-emerald-300 text-sm">
                  <Calendar className="w-4 h-4" />
                  <span>Thông tin rà soát dữ liệu</span>
                </div>
                <div className="text-slate-200">
                  <span className="text-slate-400">Rà soát lần cuối:</span>{' '}
                  <time dateTime="2027-01-01" className="font-semibold text-white">
                    01/01/2027
                  </time>
                </div>
                <div className="text-slate-200">
                  <span className="text-slate-400">Trần BHXH/BHYT:</span>{' '}
                  <span className="font-semibold text-white">{formatCurrency(BHXH_MAX_CAP)}</span>
                </div>
                <div className="text-slate-200">
                  <span className="text-slate-400">Phiên bản công cụ:</span>{' '}
                  <span className="font-semibold text-white">v2027.01 (Open Source)</span>
                </div>
              </div>
            </div>
          </div>

          {/* 2. Worked Example (50M VND Gross, 2027) + Benchmark Table */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <article className="lg:col-span-6 bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden flex flex-col justify-between">
              <div>
                <div className="p-6 border-b border-slate-100 bg-slate-50/50">
                  <div className="flex items-center gap-2 text-blue-600 text-xs font-bold uppercase tracking-wider mb-1">
                    <Calculator className="w-4 h-4" />
                    <span>Ví dụ minh họa từng bước (Chuẩn 2027)</span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Bài toán mẫu: Lương Gross 50.000.000 ₫/tháng (1 người phụ thuộc)
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Giả định chuẩn 2027: Vùng I (LTV {formatCurrency(REGIONAL_MIN_WAGE_2027.I)}), trần BHXH/BHYT{' '}
                    {formatCurrency(BHXH_MAX_CAP)} theo NĐ 161/2026 (nên mức 50tr đóng đủ 10,5% không chạm trần).
                  </p>
                </div>

                <div className="p-6 space-y-4">
                  <div className="overflow-x-auto">
                    <table className="min-w-full text-xs sm:text-sm text-left text-slate-700 tabular-nums">
                      <thead className="bg-slate-100 text-xs text-slate-600 uppercase">
                        <tr>
                          <th className="px-3 py-2.5">Bước tính</th>
                          <th className="px-3 py-2.5 text-right">Luật Cũ (7 bậc)</th>
                          <th className="px-3 py-2.5 text-right text-emerald-700 bg-emerald-50/60">Hiện hành 2027 (5 bậc)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        <tr>
                          <td className="px-3 py-2.5 font-medium">1. Lương Gross tháng</td>
                          <td className="px-3 py-2.5 text-right">{formatCurrency(workedExample50M.oldSide.grossIncome)}</td>
                          <td className="px-3 py-2.5 text-right font-semibold bg-emerald-50/20">{formatCurrency(workedExample50M.newSide.grossIncome)}</td>
                        </tr>
                        <tr>
                          <td className="px-3 py-2.5">
                            2. Bảo hiểm bắt buộc (10,5%)
                            <span className="block text-[11px] text-slate-400">
                              BHXH 8% + BHYT 1,5% (trần 50,6tr) + BHTN 1% (trần 114tr)
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-right text-rose-600">− {formatCurrency(workedExample50M.oldSide.insurance)}</td>
                          <td className="px-3 py-2.5 text-right text-rose-600 bg-emerald-50/20">− {formatCurrency(workedExample50M.newSide.insurance)}</td>
                        </tr>
                        <tr className="bg-slate-50/70">
                          <td className="px-3 py-2.5 font-medium">3. Thu nhập trước thuế (1 − 2)</td>
                          <td className="px-3 py-2.5 text-right font-medium">{formatCurrency(workedExample50M.oldSide.incomeBeforeTax)}</td>
                          <td className="px-3 py-2.5 text-right font-medium bg-emerald-50/20">{formatCurrency(workedExample50M.newSide.incomeBeforeTax)}</td>
                        </tr>
                        <tr>
                          <td className="px-3 py-2.5">4. Giảm trừ bản thân</td>
                          <td className="px-3 py-2.5 text-right text-slate-600">− {formatCurrency(workedExample50M.oldSide.personalDeduction)}</td>
                          <td className="px-3 py-2.5 text-right text-emerald-700 font-medium bg-emerald-50/20">− {formatCurrency(workedExample50M.newSide.personalDeduction)}</td>
                        </tr>
                        <tr>
                          <td className="px-3 py-2.5">5. Giảm trừ 1 người phụ thuộc</td>
                          <td className="px-3 py-2.5 text-right text-slate-600">− {formatCurrency(workedExample50M.oldSide.dependentDeduction)}</td>
                          <td className="px-3 py-2.5 text-right text-emerald-700 font-medium bg-emerald-50/20">− {formatCurrency(workedExample50M.newSide.dependentDeduction)}</td>
                        </tr>
                        <tr className="bg-slate-50/70">
                          <td className="px-3 py-2.5 font-semibold">6. Thu nhập tính thuế (TNTT)</td>
                          <td className="px-3 py-2.5 text-right font-semibold">{formatCurrency(workedExample50M.oldSide.taxableIncome)}</td>
                          <td className="px-3 py-2.5 text-right font-bold text-slate-900 bg-emerald-50/20">{formatCurrency(workedExample50M.newSide.taxableIncome)}</td>
                        </tr>
                        <tr>
                          <td className="px-3 py-2.5">
                            7. Thuế TNCN lũy tiến
                            <span className="block text-[11px] text-slate-400">
                              Hiện hành: 10tr×5% + phần trên 10tr×10%
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-right font-bold text-rose-600">{formatCurrency(workedExample50M.oldSide.taxAmount)}</td>
                          <td className="px-3 py-2.5 text-right font-bold text-emerald-700 bg-emerald-50/20">{formatCurrency(workedExample50M.newSide.taxAmount)}</td>
                        </tr>
                        <tr className="bg-emerald-50 font-bold">
                          <td className="px-3 py-3 text-slate-900">8. Lương Thực Lĩnh (NET)</td>
                          <td className="px-3 py-3 text-right text-slate-800">{formatCurrency(workedExample50M.oldSide.netIncome)}</td>
                          <td className="px-3 py-3 text-right text-emerald-700">{formatCurrency(workedExample50M.newSide.netIncome)}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 text-xs text-emerald-900 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <strong>So với luật cũ:</strong> Giảm <strong>{formatCurrency(workedExample50M.savingsMonth)}/tháng</strong> tiền thuế (
                      <strong>{formatCurrency(workedExample50M.savingsYear)}/năm</strong>, giảm ~{workedExample50M.savingsPct}%).
                    </div>
                    {onQuickLoadSalary && (
                      <button
                        type="button"
                        onClick={() => onQuickLoadSalary(50_000_000, 1, 'month')}
                        className="shrink-0 inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                      >
                        <span>Nạp ví dụ 50M</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </article>

            {/* Benchmark Table */}
            <article className="lg:col-span-6 bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden flex flex-col justify-between">
              <div>
                <div className="p-6 border-b border-slate-100 bg-slate-50/50">
                  <div className="flex items-center gap-2 text-emerald-600 text-xs font-bold uppercase tracking-wider mb-1">
                    <Sparkles className="w-4 h-4" />
                    <span>Bảng tra cứu nhanh Gross → Net 2027</span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Mức thuế &amp; Thực lĩnh các mức lương phổ biến năm 2027
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Tính theo Vùng I 2027 (LTV 5,7tr, trần BHXH 50,6tr) và giảm trừ 15,5tr / 6,2tr.
                  </p>
                </div>

                <div className="p-6 space-y-4">
                  <div className="overflow-x-auto">
                    <table className="min-w-full text-xs sm:text-sm text-left text-slate-700 tabular-nums">
                      <thead className="bg-slate-100 text-xs text-slate-600 uppercase">
                        <tr>
                          <th className="px-3 py-2.5">Mức lương Gross</th>
                          <th className="px-3 py-2.5 text-right">Thuế 2027</th>
                          <th className="px-3 py-2.5 text-right">Thực lĩnh Net</th>
                          <th className="px-3 py-2.5 text-right text-emerald-700">Tiết kiệm/Năm</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {benchmarkRows.map((row) => (
                          <tr
                            key={row.label}
                            className={`hover:bg-slate-50 ${row.highlight ? 'bg-blue-50/30' : ''}`}
                          >
                            <td className={`px-3 py-2.5 ${row.highlight ? 'font-semibold text-blue-900' : 'font-medium'}`}>
                              {row.label}
                            </td>
                            <td className={`px-3 py-2.5 text-right ${row.newTax === 0 ? 'font-bold text-emerald-600' : 'font-semibold text-rose-600'}`}>
                              {formatCurrency(row.newTax)}
                            </td>
                            <td className="px-3 py-2.5 text-right font-bold text-slate-900">
                              {formatCurrency(row.newNet)}
                            </td>
                            <td className="px-3 py-2.5 text-right font-semibold text-emerald-700">
                              +{formatCurrency(row.savingsYear)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {onNavigateToTab && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onNavigateToTab('offer')}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-900 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                      >
                        <Scale className="w-3.5 h-3.5" />
                        <span>So sánh 2 Offer lương</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigateToTab('profiles')}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                      >
                        <Users className="w-3.5 h-3.5" />
                        <span>Xem 20 Hồ sơ mẫu</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </article>
          </div>

          {/* 3. Methodology Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <article className="bg-white rounded-2xl shadow-xs border border-slate-200 p-6 space-y-3">
              <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                <BookOpen className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">1. Công thức chuẩn 2027</h3>
              <ol className="text-xs text-slate-700 space-y-2 list-decimal list-inside bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                <li>
                  <strong>Thu nhập trước thuế</strong> = Gross − BH bắt buộc ({(INSURANCE_RATES.bhxh * 100).toFixed(0)}% BHXH + {(INSURANCE_RATES.bhyt * 100).toFixed(1)}% BHYT trần {formatCurrency(BHXH_MAX_CAP)} + {(INSURANCE_RATES.bhtn * 100).toFixed(0)}% BHTN trần 20×LTV).
                </li>
                <li>
                  <strong>Trừ khoản miễn thuế</strong>: Ăn ca (tối đa {formatCurrency(MEAL_ALLOWANCE_CAP_NEW)}/tháng) + 100% lương OT/ca đêm trong giới hạn BLLĐ (Điều 26 NĐ 253).
                </li>
                <li>
                  <strong>Trừ các khoản giảm trừ</strong>: Bản thân ({formatCurrency(NEW_CONFIG.personalDeduction)}) + NPT ({formatCurrency(NEW_CONFIG.dependentDeduction)}/người) + Quỹ hưu trí/BH nhân thọ (tối đa {formatCurrency(VOLUNTARY_PENSION_CAP_NEW)}/tháng) + Y tế ({formatCurrency(MEDICAL_DEDUCTION_CAP_YEAR)}/năm) &amp; Giáo dục ({formatCurrency(EDUCATION_DEDUCTION_CAP_YEAR)}/năm).
                </li>
                <li>
                  <strong>Thuế TNCN</strong> = Áp biểu lũy tiến 5 bậc (5% – 10% – 20% – 30% – 35%) lên Thu nhập tính thuế.
                </li>
              </ol>
            </article>

            <article className="bg-white rounded-2xl shadow-xs border border-slate-200 p-6 space-y-3">
              <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <Scale className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">2. Quyết toán năm 2026 &amp; 2027</h3>
              <ul className="text-xs text-slate-700 space-y-2">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Chuyển tiếp năm 2026:</strong> T1–T6/2026 dùng trần BHXH 46,8tr &amp; ăn ca 730k; T7–T12/2026 dùng trần 50,6tr &amp; ăn ca 1,2tr. Biểu thuế 5 bậc &amp; giảm trừ 15,5tr/6,2tr áp cả năm.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Bắt buộc tự quyết toán (Khoản 3 Điều 51 NĐ 253):</strong> Nếu khai giảm trừ chi phí y tế (23tr) hoặc học phí (24tr), cá nhân không được ủy quyền công ty mà phải tự quyết toán trực tiếp.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Giảm trừ bản thân đủ 12 tháng (186tr/năm)</strong> ngay cả khi làm việc không đủ 12 tháng trong năm.
                  </span>
                </li>
              </ul>
              {onNavigateToTab && (
                <button
                  type="button"
                  onClick={() => onNavigateToTab('annual')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
                >
                  <span>Mở công cụ Quyết toán năm</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </article>

            <article className="bg-white rounded-2xl shadow-xs border border-slate-200 p-6 space-y-3">
              <div className="w-10 h-10 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
                <Globe className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">3. Người nước ngoài (Expats)</h3>
              <div className="space-y-2.5 text-xs">
                <div className="bg-purple-50/60 border border-purple-100 rounded-xl p-3">
                  <div className="font-bold text-purple-900">Cá nhân cư trú (≥ 183 ngày/năm)</div>
                  <p className="text-slate-600 mt-1">
                    Áp biểu thuế lũy tiến 5 bậc (5% – 35%) và giảm trừ 15,5tr / 6,2tr như công dân Việt Nam. Đóng BHXH (8%) và BHYT (1,5%) tối đa trên trần <strong>{formatCurrency(BHXH_MAX_CAP)}</strong> (không đóng 1% BHTN).
                  </p>
                </div>
                <div className="bg-amber-50/60 border border-amber-100 rounded-xl p-3">
                  <div className="font-bold text-amber-900">Cá nhân không cư trú (&lt; 183 ngày/năm)</div>
                  <p className="text-slate-600 mt-1">
                    Thuế suất toàn phần cố định <strong>20%</strong> trên thu nhập phát sinh tại Việt Nam, không được trừ giảm trừ gia cảnh.
                  </p>
                </div>
              </div>
            </article>
          </div>

          {/* 4. Official Legal Sources */}
          <div className="bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-blue-600" />
                  Căn cứ pháp lý chính thức (Cập nhật 01/01/2027)
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Toàn bộ hằng số và công thức trong ứng dụng bám sát hệ thống văn bản quy phạm pháp luật mới nhất.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSubTab('changelog')}
                className="shrink-0 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 px-3.5 py-2 rounded-lg transition-colors cursor-pointer"
              >
                <span>Xem dòng thời gian 2007 → 2027</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full text-xs sm:text-sm text-left text-slate-700">
                <thead className="bg-slate-50 text-xs text-slate-600 uppercase border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Số hiệu văn bản</th>
                    <th className="px-4 py-3">Hiệu lực</th>
                    <th className="px-4 py-3">Nội dung áp dụng</th>
                    <th className="px-4 py-3 text-right">Tra cứu</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {OFFICIAL_LEGAL_SOURCES.map((doc) => (
                    <tr key={doc.code} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3.5 align-top">
                        <div className="font-bold text-slate-900">{doc.code}</div>
                        <div className="text-xs text-slate-500">{doc.title}</div>
                        <div className="text-[11px] text-slate-400 mt-0.5">{doc.issuedBy}</div>
                      </td>
                      <td className="px-4 py-3.5 align-top whitespace-nowrap">
                        <span className="inline-block bg-blue-50 text-blue-700 font-medium text-xs px-2.5 py-1 rounded-md border border-blue-100">
                          {doc.effectiveDate}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 align-top text-xs text-slate-600 leading-relaxed max-w-xl">
                        {doc.scope}
                      </td>
                      <td className="px-4 py-3.5 align-top text-right whitespace-nowrap space-y-1.5">
                        <div>
                          <a
                            href={doc.govUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
                          >
                            <span>Chính phủ</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                        <div>
                          <a
                            href={doc.tvplUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs text-slate-500 hover:underline"
                          >
                            <span>TVPL</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 5. FAQ Section (Updated for 2027) */}
          <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-6 space-y-6">
            <div className="border-b border-slate-100 pb-4">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-blue-600" />
                Câu hỏi thường gặp về Thuế TNCN &amp; BHXH 2027
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs text-slate-600 leading-relaxed">
              <div className="space-y-1.5">
                <h4 className="text-sm font-bold text-slate-900">
                  1. Chính sách giảm 30% thuế TNCN 2026–2027 (NĐ 398/2026) có áp dụng cho người đi làm hưởng lương không?
                </h4>
                <p>
                  <strong>Không.</strong> Nghị định 398/2026/NĐ-CP (hướng dẫn NQ 43/2026/QH16) giảm 30% thuế TNCN năm 2026 và 2027{' '}
                  <strong>chỉ áp dụng cho cá nhân sản xuất, kinh doanh</strong> có doanh thu năm không quá 10 tỷ đồng. Thu nhập từ tiền lương, tiền công vẫn tính theo biểu 5 bậc và các khoản giảm trừ của Luật 109/2025 &amp; NĐ 253/2026.
                </p>
              </div>

              <div className="space-y-1.5">
                <h4 className="text-sm font-bold text-slate-900">
                  2. Vì sao trần đóng BHXH/BHYT năm 2027 là 50,6 triệu chứ không phải 46,8 triệu?
                </h4>
                <p>
                  Theo <strong>Nghị định 161/2026/NĐ-CP</strong>, mức lương cơ sở (cũng là mức tham chiếu đóng BHXH/BHYT) đã tăng từ 2,34 triệu lên{' '}
                  <strong>{formatCurrency(LUONG_CO_BAN)}/tháng</strong> từ 01/07/2026 → trần 20 lần mức tham chiếu là{' '}
                  <strong>{formatCurrency(BHXH_MAX_CAP)}/tháng</strong>. Riêng BHTN áp trần 20 lần lương tối thiểu vùng theo NĐ 399/2026 (Vùng I: 114 triệu/tháng).
                </p>
              </div>

              <div className="space-y-1.5">
                <h4 className="text-sm font-bold text-slate-900">
                  3. Mua bảo hiểm nhân thọ hoặc đóng quỹ hưu trí tự nguyện được trừ thuế bao nhiêu?
                </h4>
                <p>
                  Theo <strong>điểm a khoản 2 Điều 46 Nghị định 253/2026/NĐ-CP</strong>, mức giảm trừ tối đa cho tổng các khoản đóng quỹ hưu trí bổ sung, bảo hiểm hưu trí tự nguyện và bảo hiểm nhân thọ đủ điều kiện đã tăng từ 1 triệu lên{' '}
                  <strong>{formatCurrency(VOLUNTARY_PENSION_CAP_NEW)}/người/tháng</strong> (36 triệu đồng/năm).
                </p>
              </div>

              <div className="space-y-1.5">
                <h4 className="text-sm font-bold text-slate-900">
                  4. Muốn giảm trừ 47 triệu chi phí y tế &amp; học phí có ủy quyền công ty quyết toán được không?
                </h4>
                <p>
                  <strong>Không.</strong> Theo khoản 3 Điều 51 NĐ 253/2026/NĐ-CP, cá nhân phát sinh giảm trừ chi phí y tế (tối đa {formatCurrency(MEDICAL_DEDUCTION_CAP_YEAR)}/năm) và giáo dục ({formatCurrency(EDUCATION_DEDUCTION_CAP_YEAR)}/năm){' '}
                  <strong>phải tự quyết toán trực tiếp</strong> với cơ quan thuế kèm hóa đơn, chứng từ và bảng kê chi phí khám chữa bệnh hợp lệ.
                </p>
              </div>

              <div className="space-y-1.5">
                <h4 className="text-sm font-bold text-slate-900">
                  5. Lương làm thêm giờ (OT), làm ca đêm miễn thuế 100% có điều kiện gì không?
                </h4>
                <p>
                  Theo <strong>Điều 26 NĐ 253/2026/NĐ-CP</strong>, toàn bộ tiền lương làm việc ban đêm, làm thêm giờ và tiền trả ngày chưa nghỉ phép được miễn thuế TNCN{' '}
                  <strong>trong phạm vi giới hạn giờ làm thêm theo Bộ luật Lao động</strong>. Phần tiền lương vượt mức luật định vẫn phải tính vào thu nhập chịu thuế.
                </p>
              </div>

              <div className="space-y-1.5">
                <h4 className="text-sm font-bold text-slate-900">
                  6. Thu nhập vãng lai (Freelancer) và ngưỡng người phụ thuộc năm 2027 ra sao?
                </h4>
                <p>
                  Ngưỡng thu nhập bình quân tháng của người phụ thuộc là <strong>{formatCurrency(DEPENDENT_INCOME_THRESHOLD)}/tháng</strong> (TT 87/2026). Thu nhập vãng lai chỉ khấu trừ 10% khi chi trả từ{' '}
                  <strong>{formatCurrency(CASUAL_INCOME_WITHHOLDING_THRESHOLD)}/lần</strong> (Điều 50) và bình quân ≤{' '}
                  <strong>{formatCurrency(CASUAL_INCOME_NO_FINALIZATION_THRESHOLD)}/tháng</strong> không bắt buộc phải quyết toán lại (Điều 51).
                </p>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs text-slate-600 flex items-start gap-2.5">
              <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <div>
                <strong>Miễn trừ trách nhiệm:</strong> Công cụ ước tính dựa trên văn bản pháp luật Việt Nam hiện hành (rà soát 01/01/2027) phục vụ mục đích tham khảo, lập kế hoạch tài chính cá nhân và đối chiếu lương; không thay thế tờ khai thuế chính thức.
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
