import React, { useMemo, useState } from 'react';
import {
  Scale,
  Trophy,
  ArrowRight,
  Users,
  Sparkles,
  AlertCircle,
  HeartPulse,
  GraduationCap,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import {
  EmployerAccidentRateMode,
  OfferInput,
  PolicyPeriod,
  Region,
  TaxPeriod,
  ExtraIncomeInput,
} from '../types';
import {
  calculateAnnual,
  calculateEmployerCost,
  calculateTaxForConfig,
  calculateInsurance,
  formatCurrency,
  formatPercent,
  NEW_CONFIG,
  POLICY_PERIODS,
  solveGrossForTargetNet,
} from '../utils/taxCalculator';
import { DemoProfile } from '../data/demoProfiles';

interface OfferComparisonProps {
  policyPeriod: PolicyPeriod;
  employerAccidentRateMode: EmployerAccidentRateMode;
  onLoadOfferToCalculator: (profile: DemoProfile, targetPeriod: TaxPeriod) => void;
}

const DEFAULT_OFFER_A: OfferInput = {
  name: 'Công ty hiện tại (Offer A)',
  inputMode: 'grossToNet',
  monthlyAmount: 42_000_000,
  monthsPaid: 12,
  annualBonus: 42_000_000,
  bonusSubjectToInsurance: false,
  region: 'I',
  autoInsurance: true,
  customInsuranceSalary: 0,
  mealAllowance: 1_200_000,
  overtimePay: 0,
  voluntaryPension: 0,
};

const DEFAULT_OFFER_B: OfferInput = {
  name: 'Offer mới (Offer B)',
  inputMode: 'grossToNet',
  monthlyAmount: 48_000_000,
  monthsPaid: 12,
  annualBonus: 72_000_000,
  bonusSubjectToInsurance: false,
  region: 'I',
  autoInsurance: true,
  customInsuranceSalary: 0,
  mealAllowance: 1_200_000,
  overtimePay: 0,
  voluntaryPension: 0,
};

interface OfferPreset {
  label: string;
  desc: string;
  dependents: number;
  offerA: OfferInput;
  offerB: OfferInput;
}

const OFFER_PRESETS: OfferPreset[] = [
  {
    label: 'Full BH vs Đóng BH tối thiểu',
    desc: '42tr đóng BH full vs 40tr đóng BH mức vùng I (5,7tr)',
    dependents: 1,
    offerA: {
      ...DEFAULT_OFFER_A,
      name: 'Offer A — Full BHXH',
      monthlyAmount: 42_000_000,
      annualBonus: 42_000_000,
      autoInsurance: true,
    },
    offerB: {
      ...DEFAULT_OFFER_B,
      name: 'Offer B — Đóng BH 5,7tr',
      monthlyAmount: 40_000_000,
      annualBonus: 40_000_000,
      autoInsurance: false,
      customInsuranceSalary: 5_700_000,
    },
  },
  {
    label: 'Lương tháng cao vs Thưởng nhiều',
    desc: '48tr × 13 tháng vs 42tr × 15 tháng',
    dependents: 0,
    offerA: {
      ...DEFAULT_OFFER_A,
      name: 'Offer A — Lương cao (13T)',
      monthlyAmount: 48_000_000,
      annualBonus: 48_000_000,
      autoInsurance: true,
    },
    offerB: {
      ...DEFAULT_OFFER_B,
      name: 'Offer B — Thưởng 3 tháng (15T)',
      monthlyAmount: 42_000_000,
      annualBonus: 126_000_000,
      autoInsurance: true,
    },
  },
  {
    label: 'Deal Gross vs Deal Net',
    desc: 'Gross 55tr/tháng vs Net 45tr/tháng (cùng thưởng T13)',
    dependents: 1,
    offerA: {
      ...DEFAULT_OFFER_A,
      name: 'Offer A — Gross 55tr',
      inputMode: 'grossToNet',
      monthlyAmount: 55_000_000,
      annualBonus: 55_000_000,
      autoInsurance: true,
    },
    offerB: {
      ...DEFAULT_OFFER_B,
      name: 'Offer B — Net 45tr',
      inputMode: 'netToGross',
      monthlyAmount: 45_000_000,
      annualBonus: 55_000_000,
      autoInsurance: true,
    },
  },
];

interface EvaluatedOffer {
  monthlyGross: number;
  monthlyNet: number;
  monthlyTax: number;
  monthlyInsurance: number;
  monthlySocialHealthBase: number;
  annualGross: number;
  annualInsurance: number;
  annualTax: number;
  annualNet: number;
  avgMonthlyNetWithBonus: number;
  annualEmployerCost: number;
  effectiveTaxRate: number;
  marginalTaxRate: number;
}

const parseAmount = (value: string): number => parseFloat(value.replace(/[^0-9]/g, '')) || 0;

const formatInput = (amount: number): string =>
  amount === 0 ? '' : Math.round(amount).toLocaleString('vi-VN');

function evaluateOffer(
  offer: OfferInput,
  dependents: number,
  medicalYear: number,
  educationYear: number,
  policyPeriod: PolicyPeriod,
  accidentRateMode: EmployerAccidentRateMode
): EvaluatedOffer {
  const policy = POLICY_PERIODS[policyPeriod];
  const minWage = policy.minWageMap[offer.region];
  const customIns = offer.autoInsurance ? null : offer.customInsuranceSalary;

  const extra: ExtraIncomeInput = {
    mealAllowance: offer.mealAllowance,
    overtimePay: offer.overtimePay,
    voluntaryPension: offer.voluntaryPension,
    medicalExpensesYear: medicalYear,
    educationExpensesYear: educationYear,
  };

  // Xác định Gross tháng chuẩn (nếu nhập Net thì giải ngược tìm Gross tối thiểu)
  const monthlyResult =
    offer.inputMode === 'netToGross'
      ? solveGrossForTargetNet(
          offer.monthlyAmount,
          NEW_CONFIG,
          dependents,
          offer.region,
          customIns,
          minWage,
          extra,
          policy.baseSalary
        )
      : (() => {
          const insSalary = customIns !== null ? customIns : offer.monthlyAmount;
          const ins = calculateInsurance(insSalary, offer.region, minWage, policy.baseSalary);
          return calculateTaxForConfig(offer.monthlyAmount, dependents, ins, NEW_CONFIG, extra);
        })();

  const monthlyGross = monthlyResult.grossIncome;

  const annualResult = calculateAnnual(
    {
      monthlyGross,
      monthsWorked: Math.min(12, Math.max(1, offer.monthsPaid)),
      bonuses:
        offer.annualBonus > 0
          ? [
              {
                id: 'annual-bonus',
                label: 'Thưởng năm / T13',
                amount: offer.annualBonus,
                month: 12,
                subjectToInsurance: offer.bonusSubjectToInsurance,
              },
            ]
          : [],
      dependents,
      region: offer.region,
      customInsuranceSalary: customIns,
      extra,
    },
    NEW_CONFIG,
    minWage,
    policy.baseSalary
  );

  const employerCostAnnual = calculateEmployerCost(
    annualResult.totalGross,
    annualResult.annual.insuranceDetails,
    accidentRateMode
  );

  return {
    monthlyGross,
    monthlyNet: monthlyResult.netIncome,
    monthlyTax: monthlyResult.taxAmount,
    monthlyInsurance: monthlyResult.insurance,
    monthlySocialHealthBase: monthlyResult.insuranceDetails.socialHealthBase,
    annualGross: annualResult.totalGross,
    annualInsurance: annualResult.totalInsurance,
    annualTax: annualResult.annual.taxAmount,
    annualNet: annualResult.netIncomeYear,
    avgMonthlyNetWithBonus: annualResult.netIncomeYear / 12,
    annualEmployerCost: employerCostAnnual.totalCostToCompany,
    effectiveTaxRate: annualResult.annual.effectiveTaxRate,
    marginalTaxRate: annualResult.annual.marginalTaxRate,
  };
}

export const OfferComparison: React.FC<OfferComparisonProps> = ({
  policyPeriod,
  employerAccidentRateMode,
  onLoadOfferToCalculator,
}) => {
  const [offerA, setOfferA] = useState<OfferInput>(DEFAULT_OFFER_A);
  const [offerB, setOfferB] = useState<OfferInput>(DEFAULT_OFFER_B);
  const [dependents, setDependents] = useState<number>(0);
  const [medicalYear, setMedicalYear] = useState<number>(0);
  const [educationYear, setEducationYear] = useState<number>(0);

  const policy = POLICY_PERIODS[policyPeriod];

  const evalA = useMemo(
    () => evaluateOffer(offerA, dependents, medicalYear, educationYear, policyPeriod, employerAccidentRateMode),
    [offerA, dependents, medicalYear, educationYear, policyPeriod, employerAccidentRateMode]
  );

  const evalB = useMemo(
    () => evaluateOffer(offerB, dependents, medicalYear, educationYear, policyPeriod, employerAccidentRateMode),
    [offerB, dependents, medicalYear, educationYear, policyPeriod, employerAccidentRateMode]
  );

  const diffAnnualNet = evalB.annualNet - evalA.annualNet;
  const winner: 'A' | 'B' | 'tie' =
    Math.abs(diffAnnualNet) < 10_000 ? 'tie' : diffAnnualNet > 0 ? 'B' : 'A';

  // Cảnh báo nếu bên thắng có nền đóng BHXH thấp hơn đáng kể (> 2tr/tháng),
  // hoặc ghi chú chênh lệch nền đóng BHXH nếu hai phương án lệch >= 5tr/tháng.
  const bhxhGap = Math.abs(evalA.monthlySocialHealthBase - evalB.monthlySocialHealthBase);
  const bhxhTradeoffWarning =
    (winner === 'B' && evalB.monthlySocialHealthBase + 2_000_000 < evalA.monthlySocialHealthBase) ||
    (winner === 'A' && evalA.monthlySocialHealthBase + 2_000_000 < evalB.monthlySocialHealthBase);
  const bhxhGapInfo = !bhxhTradeoffWarning && bhxhGap >= 5_000_000;

  const chartData = [
    {
      name: 'Net tháng',
      OfferA: Math.round(evalA.monthlyNet),
      OfferB: Math.round(evalB.monthlyNet),
    },
    {
      name: 'Net TB năm',
      OfferA: Math.round(evalA.avgMonthlyNetWithBonus),
      OfferB: Math.round(evalB.avgMonthlyNetWithBonus),
    },
    {
      name: 'Thuế TB/th',
      OfferA: Math.round(evalA.annualTax / 12),
      OfferB: Math.round(evalB.annualTax / 12),
    },
  ];

  const openOfferInCalculator = (offer: OfferInput, evaluated: EvaluatedOffer) => {
    const profile: DemoProfile = {
      id: `offer-${Date.now()}`,
      title: offer.name,
      role: 'Nạp từ So sánh Offer',
      avatarEmoji: '⚖️',
      badgeLabel: `${Math.round(evaluated.monthlyGross / 1_000_000)}M/th`,
      badgeVariant: 'blue',
      description: `Phương án ${offer.name}`,
      tier: '300m_600m',
      monthlyGross: evaluated.monthlyGross,
      annualGross: evaluated.annualGross,
      monthsWorked: Math.min(12, Math.max(1, offer.monthsPaid)),
      dependents,
      region: offer.region,
      customInsuranceSalary: offer.autoInsurance ? null : offer.customInsuranceSalary,
      extra: {
        mealAllowance: offer.mealAllowance,
        overtimePay: offer.overtimePay,
        voluntaryPension: offer.voluntaryPension,
        medicalExpensesYear: medicalYear,
        educationExpensesYear: educationYear,
      },
      bonuses:
        offer.annualBonus > 0
          ? [
              {
                id: 'offer-bonus',
                label: 'Thưởng năm / T13',
                amount: offer.annualBonus,
                month: 12,
                subjectToInsurance: offer.bonusSubjectToInsurance,
              },
            ]
          : [],
      highlights: [],
      suggestedPeriod: offer.annualBonus > 0 ? 'year' : 'month',
    };
    onLoadOfferToCalculator(profile, offer.annualBonus > 0 ? 'year' : 'month');
  };

  const renderOfferEditor = (
    offer: OfferInput,
    setOffer: React.Dispatch<React.SetStateAction<OfferInput>>,
    evaluated: EvaluatedOffer,
    accent: 'blue' | 'emerald'
  ) => {
    const borderClass = accent === 'emerald' ? 'border-emerald-200' : 'border-blue-200';
    const headerBg = accent === 'emerald' ? 'bg-emerald-50/70' : 'bg-blue-50/70';
    const badgeColor = accent === 'emerald' ? 'bg-emerald-600' : 'bg-blue-600';

    return (
      <div className={`bg-white rounded-2xl border ${borderClass} shadow-xs overflow-hidden flex flex-col`}>
        <div className={`p-4 border-b border-slate-100 ${headerBg} flex items-center justify-between gap-2`}>
          <input
            type="text"
            value={offer.name}
            onChange={(e) => setOffer({ ...offer, name: e.target.value })}
            className="font-bold text-slate-900 bg-transparent border-b border-transparent focus:border-slate-400 focus:outline-none text-base flex-1 min-w-0"
          />
          <span className={`text-[11px] font-bold text-white px-2.5 py-0.5 rounded-full shrink-0 ${badgeColor}`}>
            {accent === 'blue' ? 'Offer A' : 'Offer B'}
          </span>
        </div>

        <div className="p-5 space-y-4 flex-1">
          {/* Gross / Net mode */}
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setOffer({ ...offer, inputMode: 'grossToNet' })}
              className={`py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                offer.inputMode === 'grossToNet' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
              }`}
            >
              Nhập lương Gross
            </button>
            <button
              type="button"
              onClick={() => setOffer({ ...offer, inputMode: 'netToGross' })}
              className={`py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                offer.inputMode === 'netToGross' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
              }`}
            >
              Nhập lương Net
            </button>
          </div>

          {/* Monthly Amount */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {offer.inputMode === 'netToGross' ? 'Lương Net hằng tháng (VNĐ)' : 'Lương Gross hằng tháng (VNĐ)'}
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={formatInput(offer.monthlyAmount)}
              onChange={(e) => setOffer({ ...offer, monthlyAmount: parseAmount(e.target.value) })}
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg font-bold text-slate-900 tabular-nums"
              placeholder="0"
            />
            {offer.inputMode === 'netToGross' && (
              <p className="text-[11px] text-slate-500 mt-1">
                Quy đổi Gross tương đương: <strong>{formatCurrency(evaluated.monthlyGross)}/tháng</strong>
              </p>
            )}
          </div>

          {/* Annual Bonus & Months */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Thưởng năm / T13 (VNĐ)
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={formatInput(offer.annualBonus)}
                onChange={(e) => setOffer({ ...offer, annualBonus: parseAmount(e.target.value) })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-semibold text-slate-800 tabular-nums"
                placeholder="0"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Số tháng</label>
              <select
                value={offer.monthsPaid}
                onChange={(e) => setOffer({ ...offer, monthsPaid: parseInt(e.target.value, 10) || 12 })}
                className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-sm bg-white text-slate-800"
              >
                {[12, 11, 10, 9, 8, 7, 6].map((m) => (
                  <option key={m} value={m}>
                    {m} tháng
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Insurance Base & Region */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Lương đóng bảo hiểm</label>
              <div className="flex gap-1.5 mb-1.5">
                <button
                  type="button"
                  onClick={() => setOffer({ ...offer, autoInsurance: true })}
                  className={`flex-1 py-1.5 text-[11px] font-semibold rounded-md border cursor-pointer ${
                    offer.autoInsurance
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-600 border-slate-200'
                  }`}
                >
                  Full lương
                </button>
                <button
                  type="button"
                  onClick={() => setOffer({ ...offer, autoInsurance: false })}
                  className={`flex-1 py-1.5 text-[11px] font-semibold rounded-md border cursor-pointer ${
                    !offer.autoInsurance
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-600 border-slate-200'
                  }`}
                >
                  Mức khác
                </button>
              </div>
              {!offer.autoInsurance && (
                <input
                  type="text"
                  inputMode="numeric"
                  value={formatInput(offer.customInsuranceSalary)}
                  onChange={(e) =>
                    setOffer({ ...offer, customInsuranceSalary: parseAmount(e.target.value) })
                  }
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-md text-xs font-semibold tabular-nums"
                  placeholder="VD: 5.700.000"
                />
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Vùng lương tối thiểu</label>
              <div className="grid grid-cols-4 gap-1">
                {(['I', 'II', 'III', 'IV'] as Region[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setOffer({ ...offer, region: r })}
                    className={`py-1.5 text-xs font-semibold rounded-md border cursor-pointer ${
                      offer.region === r
                        ? 'bg-blue-50 text-blue-800 border-blue-500'
                        : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Extra Allowances / Deductions */}
          <div className="grid grid-cols-3 gap-2 border-t border-slate-100 pt-3">
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">Ăn ca/tháng</label>
              <input
                type="text"
                inputMode="numeric"
                value={formatInput(offer.mealAllowance)}
                onChange={(e) => setOffer({ ...offer, mealAllowance: parseAmount(e.target.value) })}
                className="w-full px-2.5 py-1.5 border border-slate-200 rounded-md text-xs tabular-nums"
                placeholder="1.200.000"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">OT miễn thuế</label>
              <input
                type="text"
                inputMode="numeric"
                value={formatInput(offer.overtimePay)}
                onChange={(e) => setOffer({ ...offer, overtimePay: parseAmount(e.target.value) })}
                className="w-full px-2.5 py-1.5 border border-slate-200 rounded-md text-xs tabular-nums"
                placeholder="0"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">Hưu trí/BHNT</label>
              <input
                type="text"
                inputMode="numeric"
                value={formatInput(offer.voluntaryPension)}
                onChange={(e) => setOffer({ ...offer, voluntaryPension: parseAmount(e.target.value) })}
                className="w-full px-2.5 py-1.5 border border-slate-200 rounded-md text-xs tabular-nums"
                placeholder="Tối đa 3tr"
              />
            </div>
          </div>
        </div>

        {/* Mini summary footer */}
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2">
          <div>
            <div className="text-[11px] text-slate-500">Tổng thực nhận cả năm</div>
            <div className="text-base font-extrabold text-slate-900 tabular-nums">
              {formatCurrency(evaluated.annualNet)}
            </div>
          </div>
          <button
            type="button"
            onClick={() => openOfferInCalculator(offer, evaluated)}
            className="text-xs font-semibold text-blue-600 hover:text-blue-800 inline-flex items-center gap-1 cursor-pointer"
          >
            <span>Chi tiết</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  };

  const renderDiff = (valA: number, valB: number, favorable: 'higher' | 'lower' = 'higher') => {
    const diff = valB - valA;
    if (Math.abs(diff) < 1) return <span className="text-slate-300">—</span>;
    const isGood = favorable === 'higher' ? diff > 0 : diff < 0;
    return (
      <span className={`font-semibold ${isGood ? 'text-emerald-600' : 'text-rose-600'}`}>
        {diff > 0 ? '+' : ''}
        {formatCurrency(diff)}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header & Presets */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Scale className="w-6 h-6 text-blue-600" />
              So sánh 2 Offer lương (A vs B)
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Đặt lên bàn cân tổng thu nhập thực nhận cả năm (gồm thưởng Tết, lương tháng 13, mức đóng BHXH &amp; phụ cấp) theo Luật hiện hành ({policy.shortLabel}).
            </p>
          </div>

          {/* Shared Personal Context */}
          <div className="flex flex-wrap items-center gap-3 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-slate-500" />
              <span className="font-medium text-slate-700">Người phụ thuộc:</span>
              <button
                type="button"
                onClick={() => setDependents(Math.max(0, dependents - 1))}
                className="w-6 h-6 rounded bg-white border border-slate-300 font-bold cursor-pointer"
              >
                −
              </button>
              <span className="w-5 text-center font-bold">{dependents}</span>
              <button
                type="button"
                onClick={() => setDependents(dependents + 1)}
                className="w-6 h-6 rounded bg-white border border-slate-300 font-bold cursor-pointer"
              >
                +
              </button>
            </div>
            <div className="flex items-center gap-1.5 border-l border-slate-200 pl-3">
              <HeartPulse className="w-3.5 h-3.5 text-rose-500" />
              <input
                type="text"
                inputMode="numeric"
                value={formatInput(medicalYear)}
                onChange={(e) => setMedicalYear(parseAmount(e.target.value))}
                className="w-24 px-2 py-1 border border-slate-300 rounded bg-white text-xs tabular-nums"
                placeholder="Y tế/năm"
              />
            </div>
            <div className="flex items-center gap-1.5">
              <GraduationCap className="w-3.5 h-3.5 text-blue-500" />
              <input
                type="text"
                inputMode="numeric"
                value={formatInput(educationYear)}
                onChange={(e) => setEducationYear(parseAmount(e.target.value))}
                className="w-24 px-2 py-1 border border-slate-300 rounded bg-white text-xs tabular-nums"
                placeholder="Học phí/năm"
              />
            </div>
          </div>
        </div>

        {/* Preset Scenarios */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-xs font-semibold text-slate-500 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            Kịch bản phổ biến:
          </span>
          {OFFER_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                setDependents(preset.dependents);
                setOfferA(preset.offerA);
                setOfferB(preset.offerB);
              }}
              className="text-xs bg-slate-50 hover:bg-blue-50 hover:border-blue-200 text-slate-700 font-medium px-3 py-1.5 rounded-lg border border-slate-200 transition-colors cursor-pointer"
              title={preset.desc}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Winner Banner */}
      <div
        className={`rounded-2xl p-5 border shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4 ${
          winner === 'tie'
            ? 'bg-slate-50 border-slate-200'
            : winner === 'B'
              ? 'bg-emerald-50 border-emerald-200'
              : 'bg-blue-50 border-blue-200'
        }`}
      >
        <div className="flex items-start gap-3">
          <div
            className={`p-2.5 rounded-xl shrink-0 ${
              winner === 'tie'
                ? 'bg-slate-200 text-slate-700'
                : winner === 'B'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-blue-600 text-white'
            }`}
          >
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-wide text-slate-500">Kết luận tổng thu nhập thực nhận cả năm</div>
            <div className="text-lg sm:text-xl font-extrabold text-slate-900 mt-0.5">
              {winner === 'tie' ? (
                'Hai Offer có tổng thực nhận năm tương đương nhau'
              ) : (
                <>
                  {winner === 'B' ? offerB.name : offerA.name} cao hơn{' '}
                  <span className={winner === 'B' ? 'text-emerald-700' : 'text-blue-700'}>
                    +{formatCurrency(Math.abs(diffAnnualNet))}/năm
                  </span>
                </>
              )}
            </div>
            {winner !== 'tie' && (
              <p className="text-xs text-slate-600 mt-1">
                Tương đương chênh lệch bình quân{' '}
                <strong>+{formatCurrency(Math.abs(diffAnnualNet) / 12)}/tháng</strong> sau thuế &amp; bảo hiểm.
              </p>
            )}
          </div>
        </div>

        {bhxhTradeoffWarning && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5 text-xs text-amber-900 flex items-start gap-2 max-w-md">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>
              <strong>Lưu ý quyền lợi BHXH:</strong> Phương án Net cao hơn đang có nền đóng BHXH thấp hơn đáng kể (
              {formatCurrency(Math.min(evalA.monthlySocialHealthBase, evalB.monthlySocialHealthBase))} vs{' '}
              {formatCurrency(Math.max(evalA.monthlySocialHealthBase, evalB.monthlySocialHealthBase))}/tháng), sẽ ảnh hưởng đến chế độ thai sản, thất nghiệp &amp; lương hưu.
            </span>
          </div>
        )}
        {bhxhGapInfo && (
          <div className="bg-blue-50/80 border border-blue-200 rounded-xl px-3.5 py-2.5 text-xs text-blue-900 flex items-start gap-2 max-w-md">
            <AlertCircle className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <span>
              <strong>Lợi thế kép về BHXH:</strong> Phương án Net cao hơn còn có nền đóng BHXH tốt hơn (
              {formatCurrency(Math.max(evalA.monthlySocialHealthBase, evalB.monthlySocialHealthBase))} vs{' '}
              {formatCurrency(Math.min(evalA.monthlySocialHealthBase, evalB.monthlySocialHealthBase))}/tháng).
            </span>
          </div>
        )}
      </div>

      {/* Side-by-side Editable Offer Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {renderOfferEditor(offerA, setOfferA, evalA, 'blue')}
        {renderOfferEditor(offerB, setOfferB, evalB, 'emerald')}
      </div>

      {/* Visual Chart & Detailed Diff Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <h3 className="text-base font-bold text-slate-900 mb-1">Biểu đồ đối chiếu</h3>
          <p className="text-xs text-slate-500 mb-4">So sánh thực lĩnh &amp; thuế bình quân tháng (VNĐ)</p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
                <XAxis dataKey="name" interval={0} tick={{ fill: '#64748b', fontSize: 11 }} />
                <YAxis
                  tickFormatter={(v: number) => `${(v / 1_000_000).toFixed(0)}M`}
                  tick={{ fill: '#64748b', fontSize: 11 }}
                />
                <Tooltip
                  formatter={(value: number) => formatCurrency(value)}
                  contentStyle={{ borderRadius: '0.75rem', borderColor: '#e2e8f0', fontSize: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="OfferA" name={offerA.name} fill="#2563eb" radius={[4, 4, 0, 0]} />
                <Bar dataKey="OfferB" name={offerB.name} fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100">
            <h3 className="text-base font-bold text-slate-900">Bảng so sánh chi tiết (B − A)</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Đã quyết toán cả năm (bao gồm hoàn thuế thưởng Tết &amp; giảm trừ y tế/giáo dục nếu có)
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-xs sm:text-sm text-left text-slate-700 tabular-nums">
              <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Chỉ tiêu</th>
                  <th className="px-4 py-3 text-right text-blue-700">Offer A</th>
                  <th className="px-4 py-3 text-right text-emerald-700">Offer B</th>
                  <th className="px-4 py-3 text-right">Chênh lệch (B − A)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Lương Gross tháng</th>
                  <td className="px-4 py-2.5 text-right">{formatCurrency(evalA.monthlyGross)}</td>
                  <td className="px-4 py-2.5 text-right">{formatCurrency(evalB.monthlyGross)}</td>
                  <td className="px-4 py-2.5 text-right">{renderDiff(evalA.monthlyGross, evalB.monthlyGross)}</td>
                </tr>
                <tr>
                  <th className="px-4 py-2.5 font-medium">Thực lĩnh Net tháng (chưa thưởng)</th>
                  <td className="px-4 py-2.5 text-right font-semibold">{formatCurrency(evalA.monthlyNet)}</td>
                  <td className="px-4 py-2.5 text-right font-semibold">{formatCurrency(evalB.monthlyNet)}</td>
                  <td className="px-4 py-2.5 text-right">{renderDiff(evalA.monthlyNet, evalB.monthlyNet)}</td>
                </tr>
                <tr>
                  <th className="px-4 py-2.5 font-medium">Tổng Gross cả năm (gồm thưởng)</th>
                  <td className="px-4 py-2.5 text-right">{formatCurrency(evalA.annualGross)}</td>
                  <td className="px-4 py-2.5 text-right">{formatCurrency(evalB.annualGross)}</td>
                  <td className="px-4 py-2.5 text-right">{renderDiff(evalA.annualGross, evalB.annualGross)}</td>
                </tr>
                <tr>
                  <th className="px-4 py-2.5 font-medium">
                    Bảo hiểm NLĐ cả năm
                    <span className="block text-[11px] font-normal text-slate-400">
                      Nền BHXH: {formatCurrency(evalA.monthlySocialHealthBase)} vs {formatCurrency(evalB.monthlySocialHealthBase)}
                    </span>
                  </th>
                  <td className="px-4 py-2.5 text-right text-slate-600">{formatCurrency(evalA.annualInsurance)}</td>
                  <td className="px-4 py-2.5 text-right text-slate-600">{formatCurrency(evalB.annualInsurance)}</td>
                  <td className="px-4 py-2.5 text-right">{renderDiff(evalA.annualInsurance, evalB.annualInsurance, 'higher')}</td>
                </tr>
                <tr>
                  <th className="px-4 py-2.5 font-medium">
                    Thuế TNCN cả năm
                    <span className="block text-[11px] font-normal text-slate-400">
                      Thực tế: {formatPercent(evalA.effectiveTaxRate)} vs {formatPercent(evalB.effectiveTaxRate)}
                    </span>
                  </th>
                  <td className="px-4 py-2.5 text-right text-rose-600">{formatCurrency(evalA.annualTax)}</td>
                  <td className="px-4 py-2.5 text-right text-rose-600">{formatCurrency(evalB.annualTax)}</td>
                  <td className="px-4 py-2.5 text-right">{renderDiff(evalA.annualTax, evalB.annualTax, 'lower')}</td>
                </tr>
                <tr className="bg-emerald-50 font-bold">
                  <th className="px-4 py-3 text-emerald-950">Tổng Thực lĩnh cả năm (Net)</th>
                  <td className="px-4 py-3 text-right text-blue-800">{formatCurrency(evalA.annualNet)}</td>
                  <td className="px-4 py-3 text-right text-emerald-800">{formatCurrency(evalB.annualNet)}</td>
                  <td className="px-4 py-3 text-right">{renderDiff(evalA.annualNet, evalB.annualNet)}</td>
                </tr>
                <tr className="bg-slate-50">
                  <th className="px-4 py-2.5 font-semibold">Thực lĩnh TB/tháng (chia 12)</th>
                  <td className="px-4 py-2.5 text-right font-semibold">{formatCurrency(evalA.avgMonthlyNetWithBonus)}</td>
                  <td className="px-4 py-2.5 text-right font-semibold">{formatCurrency(evalB.avgMonthlyNetWithBonus)}</td>
                  <td className="px-4 py-2.5 text-right">{renderDiff(evalA.avgMonthlyNetWithBonus, evalB.avgMonthlyNetWithBonus)}</td>
                </tr>
                <tr>
                  <th className="px-4 py-2.5 font-medium text-slate-500">Tổng chi phí công ty cả năm (CTC)</th>
                  <td className="px-4 py-2.5 text-right text-slate-600">{formatCurrency(evalA.annualEmployerCost)}</td>
                  <td className="px-4 py-2.5 text-right text-slate-600">{formatCurrency(evalB.annualEmployerCost)}</td>
                  <td className="px-4 py-2.5 text-right">{renderDiff(evalA.annualEmployerCost, evalB.annualEmployerCost)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
