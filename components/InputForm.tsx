import React, { useEffect, useMemo, useState } from 'react';
import {
  Calculator,
  Users,
  ShieldCheck,
  Utensils,
  Moon,
  HeartPulse,
  GraduationCap,
  CalendarDays,
  Gift,
  Plus,
  X,
  Sparkles,
  ChevronDown,
  ChevronUp,
  PiggyBank,
  SlidersHorizontal,
  ArrowLeftRight,
  Briefcase,
} from 'lucide-react';
import { formatCurrency, POLICY_PERIODS } from '../utils/taxCalculator';
import {
  ExtraIncomeInput,
  MEAL_ALLOWANCE_CAP_NEW,
  VOLUNTARY_PENSION_CAP_NEW,
  MEDICAL_DEDUCTION_CAP_YEAR,
  EDUCATION_DEDUCTION_CAP_YEAR,
  CASUAL_INCOME_WITHHOLDING_THRESHOLD,
  CASUAL_INCOME_NO_FINALIZATION_THRESHOLD,
  PolicyPeriod,
  TaxPeriod,
  AnnualTaxYear,
  BonusEntry,
  NetGrossMode,
  Region,
  REGION_CITY_HINTS,
  EmployerAccidentRateMode,
} from '../types';
import { DEMO_PROFILES, DemoProfile } from '../data/demoProfiles';

export interface CalculatorFormValues {
  mode: NetGrossMode;
  amount: number;
  dependents: number;
  // null = đóng bảo hiểm theo toàn bộ lương gross
  insurance: number | null;
  region: Region;
  extra: ExtraIncomeInput;
  casualIncomeYear: number;
}

interface InputFormProps {
  onCalculate: (values: CalculatorFormValues) => void;
  policyPeriod: PolicyPeriod;
  onChangePolicyPeriod: (period: PolicyPeriod) => void;
  employerAccidentRateMode: EmployerAccidentRateMode;
  onChangeEmployerAccidentRateMode: (mode: EmployerAccidentRateMode) => void;
  period: TaxPeriod;
  annualTaxYear: AnnualTaxYear;
  onChangeAnnualTaxYear: (year: AnnualTaxYear) => void;
  monthsWorked: number;
  bonuses: BonusEntry[];
  onChangeMonthsWorked: (n: number) => void;
  onChangeBonuses: (next: BonusEntry[]) => void;
  appliedProfile?: DemoProfile | null;
  initialValues?: Partial<{
    mode: NetGrossMode;
    amount: number;
    dependents: number;
    region: Region;
    insurance: number | null;
    mealAllowance: number;
    overtimePay: number;
    voluntaryPension: number;
    medicalExpensesYear: number;
    educationExpensesYear: number;
  }>;
  onNavigateToProfiles?: () => void;
}

const parseAmount = (value: string): number => parseFloat(value.replace(/[^0-9]/g, '')) || 0;

const POLICY_PERIOD_ORDER: PolicyPeriod[] = ['year_2027', 'h2_2026', 'h1_2026', 'legacy'];

const MONTH_OPTIONS: number[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

const QUICK_SALARIES = [
  { label: '15tr', value: 15_000_000 },
  { label: '25tr', value: 25_000_000 },
  { label: '40tr', value: 40_000_000 },
  { label: '60tr', value: 60_000_000 },
  { label: '100tr', value: 100_000_000 },
];

let bonusIdCounter = 0;
const nextBonusId = (): string => {
  bonusIdCounter += 1;
  return `bonus-${bonusIdCounter}`;
};

const formatAmountValue = (amount: number): string =>
  amount === 0 ? '' : Math.round(amount).toLocaleString('vi-VN');

export const InputForm: React.FC<InputFormProps> = ({
  onCalculate,
  policyPeriod,
  onChangePolicyPeriod,
  employerAccidentRateMode,
  onChangeEmployerAccidentRateMode,
  period,
  annualTaxYear,
  onChangeAnnualTaxYear,
  monthsWorked,
  bonuses,
  onChangeMonthsWorked,
  onChangeBonuses,
  appliedProfile,
  initialValues,
  onNavigateToProfiles,
}) => {
  const [mode, setMode] = useState<NetGrossMode>(initialValues?.mode ?? 'grossToNet');
  const [amountStr, setAmountStr] = useState<string>(
    Math.round(initialValues?.amount ?? 30_000_000).toLocaleString('vi-VN')
  );
  const [dependents, setDependents] = useState<number>(initialValues?.dependents ?? 0);
  const [autoInsurance, setAutoInsurance] = useState<boolean>(
    initialValues?.insurance === undefined || initialValues?.insurance === null
  );
  const [insuranceStr, setInsuranceStr] = useState<string>(
    initialValues?.insurance !== undefined && initialValues?.insurance !== null
      ? Math.round(initialValues.insurance).toLocaleString('vi-VN')
      : ''
  );
  const [region, setRegion] = useState<Region>(initialValues?.region ?? 'I');
  const [mealStr, setMealStr] = useState<string>(formatAmountValue(initialValues?.mealAllowance ?? 0));
  const [overtimeStr, setOvertimeStr] = useState<string>(formatAmountValue(initialValues?.overtimePay ?? 0));
  const [pensionStr, setPensionStr] = useState<string>(formatAmountValue(initialValues?.voluntaryPension ?? 0));
  const [medicalStr, setMedicalStr] = useState<string>(formatAmountValue(initialValues?.medicalExpensesYear ?? 0));
  const [educationStr, setEducationStr] = useState<string>(formatAmountValue(initialValues?.educationExpensesYear ?? 0));
  const [casualIncomeStr, setCasualIncomeStr] = useState<string>('');

  const [showExtras, setShowExtras] = useState<boolean>(
    Boolean(
      (initialValues?.mealAllowance ?? 0) > 0 ||
        (initialValues?.overtimePay ?? 0) > 0 ||
        (initialValues?.voluntaryPension ?? 0) > 0 ||
        (initialValues?.medicalExpensesYear ?? 0) > 0 ||
        (initialValues?.educationExpensesYear ?? 0) > 0
    )
  );
  const [showPolicySettings, setShowPolicySettings] = useState<boolean>(false);

  const activePolicy = POLICY_PERIODS[policyPeriod];
  const socialHealthCap = 20 * activePolicy.baseSalary;
  const bhtnCap = 20 * activePolicy.minWageMap[region];

  const applyProfile = (profile: DemoProfile) => {
    setMode('grossToNet');
    setAmountStr(Math.round(profile.monthlyGross).toLocaleString('vi-VN'));
    setDependents(profile.dependents);
    setRegion(profile.region);
    if (profile.customInsuranceSalary !== null) {
      setAutoInsurance(false);
      setInsuranceStr(Math.round(profile.customInsuranceSalary).toLocaleString('vi-VN'));
    } else {
      setAutoInsurance(true);
      setInsuranceStr('');
    }
    const meal = profile.extra.mealAllowance || 0;
    const ot = profile.extra.overtimePay || 0;
    const pension = profile.extra.voluntaryPension || 0;
    const med = profile.extra.medicalExpensesYear || 0;
    const edu = profile.extra.educationExpensesYear || 0;
    setMealStr(formatAmountValue(meal));
    setOvertimeStr(formatAmountValue(ot));
    setPensionStr(formatAmountValue(pension));
    setMedicalStr(formatAmountValue(med));
    setEducationStr(formatAmountValue(edu));
    if (meal > 0 || ot > 0 || pension > 0 || med > 0 || edu > 0) {
      setShowExtras(true);
    }
    onChangeMonthsWorked(profile.monthsWorked);
    onChangeBonuses(profile.bonuses);
  };

  useEffect(() => {
    if (appliedProfile) {
      applyProfile(appliedProfile);
    }
  }, [appliedProfile]);

  const amount = parseAmount(amountStr);
  const parsedInsuranceSalary = parseAmount(insuranceStr);
  const customInsuranceSalaryToPass = autoInsurance ? null : parsedInsuranceSalary;

  const insurancePreviewBase = Math.min(autoInsurance ? amount : parsedInsuranceSalary, socialHealthCap);

  const extra: ExtraIncomeInput = useMemo(
    () => ({
      mealAllowance: parseAmount(mealStr),
      overtimePay: parseAmount(overtimeStr),
      voluntaryPension: parseAmount(pensionStr),
      medicalExpensesYear: parseAmount(medicalStr),
      educationExpensesYear: parseAmount(educationStr),
    }),
    [mealStr, overtimeStr, pensionStr, medicalStr, educationStr]
  );

  const casualIncomeYear = parseAmount(casualIncomeStr);

  const activeExtrasCount = useMemo(() => {
    let count = 0;
    if (extra.mealAllowance > 0) count++;
    if (extra.overtimePay > 0) count++;
    if ((extra.voluntaryPension ?? 0) > 0) count++;
    if (extra.medicalExpensesYear > 0) count++;
    if (extra.educationExpensesYear > 0) count++;
    return count;
  }, [extra]);

  useEffect(() => {
    if (autoInsurance) {
      setInsuranceStr('');
    }
  }, [autoInsurance]);

  // Ở chế độ quyết toán năm luôn dùng chiều Gross (vì bảng thưởng & 12 tháng tính theo Gross)
  const effectiveMode: NetGrossMode = period === 'year' ? 'grossToNet' : mode;

  useEffect(() => {
    onCalculate({
      mode: effectiveMode,
      amount,
      dependents,
      insurance: customInsuranceSalaryToPass,
      region,
      extra,
      casualIncomeYear,
    });
  }, [effectiveMode, amount, dependents, customInsuranceSalaryToPass, region, extra, casualIncomeYear, onCalculate]);

  const handleAmountChange = (setter: (v: string) => void) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const cleaned = e.target.value.replace(/[^0-9]/g, '');
    setter(cleaned === '' ? '' : (parseInt(cleaned, 10) || 0).toLocaleString('vi-VN'));
  };

  const handleInsuranceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const cleaned = e.target.value.replace(/[^0-9]/g, '');
    setInsuranceStr(cleaned === '' ? '' : (parseInt(cleaned, 10) || 0).toLocaleString('vi-VN'));
    setAutoInsurance(false);
  };

  const updateBonus = (id: string, patch: Partial<BonusEntry>) => {
    onChangeBonuses(bonuses.map((b: BonusEntry) => (b.id === id ? { ...b, ...patch } : b)));
  };

  const handleAddBonus = () => {
    onChangeBonuses([
      ...bonuses,
      { id: nextBonusId(), label: 'Thưởng Tết / T13', amount: 0, month: 12, subjectToInsurance: false },
    ]);
  };

  const handleRemoveBonus = (id: string) => {
    onChangeBonuses(bonuses.filter((b: BonusEntry) => b.id !== id));
  };

  const bonusTotal = bonuses.reduce((sum: number, b: BonusEntry) => sum + b.amount, 0);
  const yearTotalIncome = amount * monthsWorked + bonusTotal + casualIncomeYear;

  return (
    <div className="bg-white p-5 sm:p-6 rounded-2xl shadow-sm border border-slate-200 space-y-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <Calculator className="w-5 h-5 text-blue-600" />
          {period === 'year' ? 'Thông tin quyết toán năm' : 'Thông tin lương & thuế'}
        </h2>
        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-100 whitespace-nowrap shrink-0">
          {period === 'year' ? `Năm ${annualTaxYear}` : activePolicy.shortLabel}
        </span>
      </div>

      {/* Mode Switch: Gross -> Net vs Net -> Gross (Monthly mode) */}
      {period === 'month' && (
        <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl">
          <button
            type="button"
            onClick={() => setMode('grossToNet')}
            className={`py-2 px-3 rounded-lg text-sm font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              mode === 'grossToNet'
                ? 'bg-white text-blue-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            Gross → Net
          </button>
          <button
            type="button"
            onClick={() => setMode('netToGross')}
            className={`py-2 px-3 rounded-lg text-sm font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              mode === 'netToGross'
                ? 'bg-white text-emerald-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            Net → Gross
          </button>
        </div>
      )}

      {/* Annual Tax Year Selector (2026 Transitional vs 2027) */}
      {period === 'year' && (
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide">
            Chọn kỳ quyết toán
          </label>
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => onChangeAnnualTaxYear(2026)}
              className={`py-2 px-2.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                annualTaxYear === 2026
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Năm 2026 (Chuyển tiếp)
            </button>
            <button
              type="button"
              onClick={() => onChangeAnnualTaxYear(2027)}
              className={`py-2 px-2.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                annualTaxYear === 2027
                  ? 'bg-white text-emerald-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Dự tính 2027
            </button>
          </div>
          {annualTaxYear === 2026 && (
            <p className="text-[11px] text-blue-800 bg-blue-50 border border-blue-100 rounded-lg px-2.5 py-2 leading-relaxed">
              <strong>Tự động tách H1/H2 năm 2026:</strong> T1–T6 áp trần BHXH 46,8tr &amp; ăn ca 730k;
              T7–T12 áp trần 50,6tr (NĐ 161/2026) &amp; ăn ca 1,2tr (NĐ 253/2026). Biểu thuế 5 bậc &amp; giảm
              trừ 15,5tr/6,2tr áp trọn cả năm.
            </p>
          )}
        </div>
      )}

      {/* Salary Input + Quick Chips */}
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1.5">
          {effectiveMode === 'netToGross'
            ? 'Lương Thực lĩnh (Net) mục tiêu / tháng'
            : period === 'year'
              ? 'Lương Gross hằng tháng'
              : 'Lương Gross / tháng'}
        </label>
        <div className="relative">
          <input
            type="text"
            inputMode="numeric"
            value={amountStr}
            onChange={handleAmountChange(setAmountStr)}
            className="w-full pl-4 pr-14 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-lg font-bold text-slate-900 tabular-nums"
            placeholder="30.000.000"
          />
          <span className="absolute right-4 top-3.5 text-slate-400 text-xs font-semibold">VNĐ</span>
        </div>

        {/* Quick Salary Chips */}
        <div className="flex flex-wrap gap-1.5 mt-2">
          {QUICK_SALARIES.map((chip) => (
            <button
              key={chip.value}
              type="button"
              onClick={() => setAmountStr(chip.value.toLocaleString('vi-VN'))}
              className={`text-xs px-2.5 py-1 rounded-md border transition-colors cursor-pointer ${
                amount === chip.value
                  ? 'bg-blue-600 text-white border-blue-600 font-semibold'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      {/* Dependents */}
      <div className="flex items-center justify-between gap-4 py-1">
        <div>
          <label className="text-sm font-medium text-slate-700 flex items-center gap-1.5">
            <Users className="w-4 h-4 text-slate-500" />
            Người phụ thuộc
          </label>
          <p className="text-[11px] text-slate-400">6,2tr/người (ngưỡng TN ≤ 3tr/tháng)</p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setDependents(Math.max(0, dependents - 1))}
            aria-label="Giảm người phụ thuộc"
            className="w-9 h-9 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-lg flex items-center justify-center transition-colors cursor-pointer"
          >
            −
          </button>
          <input
            type="number"
            min={0}
            value={dependents}
            onChange={(e) => setDependents(Math.max(0, parseInt(e.target.value, 10) || 0))}
            className="w-14 text-center py-1.5 border border-slate-300 rounded-lg font-bold text-slate-900 tabular-nums"
          />
          <button
            type="button"
            onClick={() => setDependents(dependents + 1)}
            aria-label="Tăng người phụ thuộc"
            className="w-9 h-9 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-lg flex items-center justify-center transition-colors cursor-pointer"
          >
            +
          </button>
        </div>
      </div>

      {/* Region Selection */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-sm font-medium text-slate-700">Vùng lương tối thiểu</span>
          <span className="text-[11px] text-slate-400">Trần BHTN: {formatCurrency(bhtnCap)}</span>
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {(['I', 'II', 'III', 'IV'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRegion(r)}
              className={`border rounded-lg py-2 px-1 text-center transition-all cursor-pointer ${
                region === r
                  ? 'border-blue-600 bg-blue-50 text-blue-800 shadow-xs'
                  : 'border-slate-200 hover:border-slate-300 text-slate-700'
              }`}
            >
              <div className="text-xs font-bold">Vùng {r}</div>
              <div className="text-[10px] text-slate-500 mt-0.5 tabular-nums">
                {(activePolicy.minWageMap[r] / 1_000_000).toFixed(2).replace('.', ',')}tr
              </div>
            </button>
          ))}
        </div>
        <p className="text-[11px] text-slate-400 mt-1.5">{REGION_CITY_HINTS[region]}</p>
      </div>

      {/* Insurance Base */}
      <div className="border-t border-slate-100 pt-4">
        <div className="flex items-center justify-between mb-2">
          <label className="text-sm font-medium text-slate-700 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-slate-500" />
            Lương đóng bảo hiểm
          </label>
          <span className="text-[11px] text-slate-500 font-medium">
            Trần BHXH: {formatCurrency(socialHealthCap)}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 mb-2.5">
          <button
            type="button"
            onClick={() => setAutoInsurance(true)}
            className={`text-xs py-2 px-3 rounded-lg border font-medium transition-colors cursor-pointer ${
              autoInsurance
                ? 'border-blue-600 bg-blue-50 text-blue-800'
                : 'border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            Theo lương chính thức
          </button>
          <button
            type="button"
            onClick={() => setAutoInsurance(false)}
            className={`text-xs py-2 px-3 rounded-lg border font-medium transition-colors cursor-pointer ${
              !autoInsurance
                ? 'border-blue-600 bg-blue-50 text-blue-800'
                : 'border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            Mức khác
          </button>
        </div>

        {!autoInsurance ? (
          <div className="relative">
            <input
              type="text"
              inputMode="numeric"
              value={insuranceStr}
              onChange={handleInsuranceChange}
              className="w-full pl-3.5 pr-12 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm font-semibold text-slate-800 tabular-nums"
              placeholder={`Tối thiểu ${formatCurrency(activePolicy.minWageMap[region])} hoặc 0`}
            />
            <span className="absolute right-3.5 top-2.5 text-slate-400 text-xs">VNĐ</span>
          </div>
        ) : (
          <p className="text-[11px] text-slate-400">
            Đóng 10,5% (BHXH 8%, BHYT 1,5% tối đa trên {formatCurrency(socialHealthCap)}; BHTN 1% tối đa trên{' '}
            {formatCurrency(bhtnCap)}).
            {effectiveMode === 'grossToNet' && amount > 0 && (
              <> Mức tính BHXH hiện tại: <strong>{formatCurrency(insurancePreviewBase)}</strong>.</>
            )}
          </p>
        )}
      </div>

      {/* Annual-only section: months worked, bonuses, casual income */}
      {period === 'year' && (
        <div className="border-t border-slate-100 pt-4 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5 flex items-center gap-1.5">
              <CalendarDays className="w-4 h-4 text-slate-500" />
              Số tháng làm việc trong năm
            </label>
            <select
              value={monthsWorked}
              onChange={(e) => onChangeMonthsWorked(parseInt(e.target.value, 10) || 1)}
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm font-medium text-slate-800 bg-white"
            >
              {MONTH_OPTIONS.map((m) => (
                <option key={m} value={m}>
                  {m} tháng {m === 12 ? '(Cả năm)' : '(Không đủ năm — vẫn giảm trừ đủ 12 tháng)'}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-slate-700 flex items-center gap-1.5">
                <Gift className="w-4 h-4 text-slate-500" />
                Thưởng Tết / Lương tháng 13
              </label>
              <button
                type="button"
                onClick={handleAddBonus}
                className="text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Thêm thưởng
              </button>
            </div>

            {bonuses.length === 0 ? (
              <button
                type="button"
                onClick={handleAddBonus}
                className="w-full py-2 border border-dashed border-slate-300 text-slate-500 rounded-lg text-xs font-medium hover:bg-slate-50 hover:border-blue-300 hover:text-blue-600 transition-colors cursor-pointer"
              >
                + Thêm thưởng Tết, lương tháng 13 để mô phỏng hoàn thuế
              </button>
            ) : (
              <div className="space-y-2.5">
                {bonuses.map((bonus: BonusEntry) => (
                  <div
                    key={bonus.id}
                    className="border border-slate-200 rounded-lg p-2.5 space-y-2 bg-slate-50"
                  >
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={bonus.label}
                        onChange={(e) => updateBonus(bonus.id, { label: e.target.value })}
                        className="flex-1 min-w-0 px-2.5 py-1.5 border border-slate-300 rounded-md text-xs text-slate-800 bg-white"
                        placeholder="Thưởng Tết"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveBonus(bonus.id)}
                        aria-label="Xoá khoản thưởng"
                        className="w-7 h-7 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        inputMode="numeric"
                        value={formatAmountValue(bonus.amount)}
                        onChange={(e) => {
                          const cleaned = e.target.value.replace(/[^0-9]/g, '');
                          updateBonus(bonus.id, {
                            amount: cleaned === '' ? 0 : parseInt(cleaned, 10) || 0,
                          });
                        }}
                        className="flex-1 min-w-0 px-2.5 py-1.5 border border-slate-300 rounded-md text-xs font-semibold text-slate-800 bg-white tabular-nums"
                        placeholder="Số tiền thưởng (VNĐ)"
                      />
                      <select
                        value={bonus.month}
                        onChange={(e) => updateBonus(bonus.id, { month: parseInt(e.target.value, 10) || 1 })}
                        className="px-2 py-1.5 border border-slate-300 rounded-md text-xs text-slate-800 bg-white"
                      >
                        {MONTH_OPTIONS.map((m) => (
                          <option key={m} value={m}>
                            T{m}
                          </option>
                        ))}
                      </select>
                    </div>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={bonus.subjectToInsurance}
                        onChange={(e) => updateBonus(bonus.id, { subjectToInsurance: e.target.checked })}
                        className="w-3.5 h-3.5 text-blue-600 border-slate-300 rounded"
                      />
                      <span className="text-[11px] text-slate-600">Có tính đóng BHXH</span>
                    </label>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Casual income (10% withholding) */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5 flex items-center gap-1.5">
              <Briefcase className="w-4 h-4 text-slate-500" />
              Thu nhập vãng lai cả năm (đã trừ 10%)
            </label>
            <div className="relative">
              <input
                type="text"
                inputMode="numeric"
                value={casualIncomeStr}
                onChange={handleAmountChange(setCasualIncomeStr)}
                className="w-full pl-3.5 pr-12 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm text-slate-800 tabular-nums"
                placeholder="0"
              />
              <span className="absolute right-3.5 top-2 text-slate-400 text-xs">VNĐ</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              Ngưỡng khấu trừ 10%: từ {formatCurrency(CASUAL_INCOME_WITHHOLDING_THRESHOLD)}/lần (Điều 50 NĐ 253).
              Bình quân ≤ {formatCurrency(CASUAL_INCOME_NO_FINALIZATION_THRESHOLD)}/tháng có thể không cần gộp quyết toán (Điều 51).
            </p>
          </div>

          <div className="text-xs font-semibold text-blue-800 bg-blue-50 border border-blue-100 rounded-lg px-3 py-2 flex justify-between">
            <span>Tổng thu nhập cả năm:</span>
            <span className="tabular-nums">{formatCurrency(yearTotalIncome)}</span>
          </div>
        </div>
      )}

      {/* Accordion 1: Exemptions & New Deductions (NĐ 253/2026) */}
      <div className="border-t border-slate-100 pt-3">
        <button
          type="button"
          onClick={() => setShowExtras(!showExtras)}
          className="w-full flex items-center justify-between py-1.5 text-left cursor-pointer group"
        >
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-slate-800 group-hover:text-blue-700 transition-colors">
              Miễn thuế &amp; Giảm trừ bổ sung
            </span>
            {activeExtrasCount > 0 && (
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                {activeExtrasCount} mục
              </span>
            )}
          </div>
          {showExtras ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {!showExtras && (
          <p className="text-[11px] text-slate-400 mt-0.5">
            Ăn ca (1,2tr), OT miễn 100%, BH nhân thọ/hưu trí (3tr/th), Y tế &amp; Giáo dục (47tr/năm)
          </p>
        )}

        {showExtras && (
          <div className="mt-3 space-y-3.5 bg-slate-50/80 border border-slate-200/80 rounded-xl p-3.5">
            <div>
              <label className="text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                <Utensils className="w-3.5 h-3.5 text-slate-500" />
                Tiền ăn giữa ca / ăn trưa (VNĐ/tháng)
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={mealStr}
                onChange={handleAmountChange(setMealStr)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-sm text-slate-800 tabular-nums"
                placeholder="0"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Miễn tối đa {formatCurrency(MEAL_ALLOWANCE_CAP_NEW)}/tháng (điểm g khoản 2 Điều 8 NĐ 253/2026)
              </p>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                <Moon className="w-3.5 h-3.5 text-slate-500" />
                Lương làm thêm giờ / ca đêm (VNĐ/tháng)
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={overtimeStr}
                onChange={handleAmountChange(setOvertimeStr)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-sm text-slate-800 tabular-nums"
                placeholder="0"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Miễn <strong>toàn bộ</strong> trong giới hạn giờ làm thêm theo BLLĐ (Điều 26 NĐ 253/2026); phần vượt giới hạn chịu thuế.
              </p>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                <PiggyBank className="w-3.5 h-3.5 text-emerald-600" />
                Quỹ hưu trí tự nguyện / BH nhân thọ (VNĐ/tháng)
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700">Mới</span>
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={pensionStr}
                onChange={handleAmountChange(setPensionStr)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-sm text-slate-800 tabular-nums"
                placeholder="0"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Trừ tối đa <strong>{formatCurrency(VOLUNTARY_PENSION_CAP_NEW)}/tháng</strong> (điểm a khoản 2 Điều 46 NĐ 253/2026; tăng từ 1tr/tháng).
              </p>
            </div>

            <div className="border-t border-slate-200 pt-3 space-y-3">
              <div className="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200/70 rounded-lg px-2.5 py-1.5">
                Y tế &amp; Giáo dục chỉ trừ khi <strong>tự quyết toán năm</strong> (Khoản 3 Điều 51 NĐ 253/2026). Ở kỳ tháng, máy tính ước tính chia 12.
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                  <HeartPulse className="w-3.5 h-3.5 text-rose-500" />
                  Chi phí y tế trong nước (VNĐ/năm)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={medicalStr}
                  onChange={handleAmountChange(setMedicalStr)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-sm text-slate-800 tabular-nums"
                  placeholder="0"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Tối đa {formatCurrency(MEDICAL_DEDUCTION_CAP_YEAR)}/năm (danh mục BHYT, có hóa đơn &amp; bảng kê)
                </p>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                  <GraduationCap className="w-3.5 h-3.5 text-blue-500" />
                  Chi phí giáo dục - đào tạo (VNĐ/năm)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={educationStr}
                  onChange={handleAmountChange(setEducationStr)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-sm text-slate-800 tabular-nums"
                  placeholder="0"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Tối đa {formatCurrency(EDUCATION_DEDUCTION_CAP_YEAR)}/năm (học phí trong nước, có hóa đơn hợp pháp)
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Accordion 2: Advanced Policy Period & Employer BHTNLĐ Rate */}
      <div className="border-t border-slate-100 pt-3">
        <button
          type="button"
          onClick={() => setShowPolicySettings(!showPolicySettings)}
          className="w-full flex items-center justify-between py-1 text-left cursor-pointer group"
        >
          <span className="text-xs font-semibold text-slate-600 group-hover:text-blue-700 flex items-center gap-1.5">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Kỳ thông số BH &amp; Tỷ lệ NSDLĐ
          </span>
          {showPolicySettings ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {showPolicySettings && (
          <div className="mt-2.5 space-y-3 bg-slate-50 border border-slate-200 rounded-xl p-3">
            {period === 'month' && (
              <div>
                <p className="text-[11px] font-semibold text-slate-600 mb-1.5">
                  Mốc lương tối thiểu vùng &amp; Mức tham chiếu BHXH
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {POLICY_PERIOD_ORDER.map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => onChangePolicyPeriod(key)}
                      className={`text-xs py-1.5 px-2 rounded-md border font-medium transition-colors cursor-pointer ${
                        policyPeriod === key
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {POLICY_PERIODS[key].shortLabel}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-slate-500 mt-1.5">{activePolicy.note}</p>
              </div>
            )}

            <div>
              <p className="text-[11px] font-semibold text-slate-600 mb-1.5">
                Quỹ BHTNLĐ–BNN phía doanh nghiệp (NĐ 424/2026)
              </p>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'standard05', label: '0,5% (T1/27)' },
                    { id: 'reduced03', label: '0,3% (từ 1/2/27)' },
                    { id: 'exempt00', label: '0% (DN mới)' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeEmployerAccidentRateMode(opt.id)}
                    className={`text-[11px] py-1.5 px-1.5 rounded-md border font-medium transition-colors cursor-pointer ${
                      employerAccidentRateMode === opt.id
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Từ 01/02/2027 đến 31/12/2027, NĐ 424/2026/NĐ-CP giảm mặc định từ 0,5% xuống 0,3% (tổng NSDLĐ: 21,3%).
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Quick Profile Presets */}
      <div className="border-t border-slate-100 pt-3 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>Hồ sơ mẫu nhanh</span>
          </div>
          {onNavigateToProfiles && (
            <button
              type="button"
              onClick={onNavigateToProfiles}
              className="text-[11px] font-semibold text-blue-600 hover:text-blue-800 hover:underline cursor-pointer"
            >
              Xem tất cả 20 hồ sơ →
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'profile-200m-single', label: '200M/năm' },
            { id: 'profile-500m-engineer', label: '500M (1 con)' },
            { id: 'profile-1b-lead', label: '1 Tỷ (2 con)' },
            { id: 'profile-voluntary-pension', label: 'BH hưu trí 3M' },
            { id: 'profile-vozer-350m', label: '🥔 Vozer 350M' },
            { id: 'profile-nguoi-anh-96-20k-usd', label: '🚀 20k$' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                const p = DEMO_PROFILES.find((x) => x.id === item.id);
                if (p) applyProfile(p);
              }}
              className="text-[11px] bg-slate-50 hover:bg-blue-50 hover:border-blue-200 text-slate-700 font-medium px-2 py-1 rounded-md border border-slate-200 transition-colors cursor-pointer"
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
