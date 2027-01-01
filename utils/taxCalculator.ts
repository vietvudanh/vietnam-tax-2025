import {
  TaxConfig,
  TaxResult,
  ComparisonResult,
  Region,
  BASE_SALARY_2024,
  BASE_SALARY_2026_H2,
  BASE_SALARY_CURRENT,
  InsuranceBreakdown,
  EmployerCostBreakdown,
  EmployerAccidentRateMode,
  EMPLOYER_BHTNLD_RATE_STANDARD,
  EMPLOYER_BHTNLD_RATE_2027,
  REGIONAL_MIN_WAGE_CURRENT,
  REGIONAL_MIN_WAGE_2026,
  REGIONAL_MIN_WAGE_2027,
  ExtraIncomeInput,
  EMPTY_EXTRA_INCOME,
  MEAL_ALLOWANCE_CAP_OLD,
  MEAL_ALLOWANCE_CAP_NEW,
  VOLUNTARY_PENSION_CAP_OLD,
  VOLUNTARY_PENSION_CAP_NEW,
  MEDICAL_DEDUCTION_CAP_YEAR,
  EDUCATION_DEDUCTION_CAP_YEAR,
  PeriodSpec,
  MONTHLY_PERIOD,
  MONTHS_PER_YEAR,
  AnnualInput,
  AnnualTaxResult,
  AnnualComparisonResult,
  MonthlyLine,
  NetGrossMode,
  NetGrossComparisonResult,
  PolicyPeriod,
} from '../types.ts';

export const OLD_CONFIG: TaxConfig = {
  name: 'Quy định cũ (Trước 2026)',
  effectiveDate: 'Trước 2026 (Luật 04/2007/QH12 & NQ 954/2020)',
  mealAllowanceCap: MEAL_ALLOWANCE_CAP_OLD,
  exemptOvertime: false,
  voluntaryPensionCap: VOLUNTARY_PENSION_CAP_OLD,
  medicalDeductionCapYear: 0,
  educationDeductionCapYear: 0,
  personalDeduction: 11_000_000,
  dependentDeduction: 4_400_000,
  brackets: [
    { min: 0, max: 5, rate: 5 },
    { min: 5, max: 10, rate: 10 },
    { min: 10, max: 18, rate: 15 },
    { min: 18, max: 32, rate: 20 },
    { min: 32, max: 52, rate: 25 },
    { min: 52, max: 80, rate: 30 },
    { min: 80, max: null, rate: 35 },
  ],
};

export const NEW_CONFIG: TaxConfig = {
  name: 'Quy định hiện hành (Luật 109/2025/QH15 & NĐ 253/2026/NĐ-CP)',
  effectiveDate: 'Kỳ thuế 2026 – 2027',
  mealAllowanceCap: MEAL_ALLOWANCE_CAP_NEW,
  exemptOvertime: true,
  voluntaryPensionCap: VOLUNTARY_PENSION_CAP_NEW,
  medicalDeductionCapYear: MEDICAL_DEDUCTION_CAP_YEAR,
  educationDeductionCapYear: EDUCATION_DEDUCTION_CAP_YEAR,
  personalDeduction: 15_500_000,
  dependentDeduction: 6_200_000,
  brackets: [
    { min: 0, max: 10, rate: 5, desc: 'Nới rộng từ 5 triệu' },
    { min: 10, max: 30, rate: 10, desc: 'Giảm thuế suất từ 15% xuống 10%' },
    { min: 30, max: 60, rate: 20, desc: 'Giảm thuế suất từ 25% xuống 20%' },
    { min: 60, max: 100, rate: 30, desc: 'Ngưỡng mới, giữ nguyên 30%' },
    { min: 100, max: null, rate: 35, desc: 'Tăng ngưỡng chịu thuế cao nhất' },
  ],
};

export interface PolicyPeriodSpec {
  id: PolicyPeriod;
  label: string;
  shortLabel: string;
  baseSalary: number;
  minWageMap: Record<Region, number>;
  note: string;
}

export const POLICY_PERIODS: Record<PolicyPeriod, PolicyPeriodSpec> = {
  legacy: {
    id: 'legacy',
    label: 'Trước 2026 (NĐ 74/2024)',
    shortLabel: 'Trước 2026',
    baseSalary: BASE_SALARY_2024,
    minWageMap: REGIONAL_MIN_WAGE_CURRENT,
    note: 'LTV trước 01/01/2026 & mức tham chiếu 2.340.000 ₫ (trần BHXH/BHYT 46,8 triệu ₫)',
  },
  h1_2026: {
    id: 'h1_2026',
    label: '6T đầu 2026 (01/01–30/06/2026)',
    shortLabel: 'H1 2026',
    baseSalary: BASE_SALARY_2024,
    minWageMap: REGIONAL_MIN_WAGE_2026,
    note: 'LTV 2026 (NĐ 293/2025) & mức tham chiếu 2.340.000 ₫ (trần BHXH/BHYT 46,8 triệu ₫)',
  },
  h2_2026: {
    id: 'h2_2026',
    label: '6T cuối 2026 (01/07–31/12/2026)',
    shortLabel: 'H2 2026',
    baseSalary: BASE_SALARY_2026_H2,
    minWageMap: REGIONAL_MIN_WAGE_2026,
    note: 'LTV 2026 (NĐ 293/2025) & mức tham chiếu 2.530.000 ₫ theo NĐ 161/2026 (trần BHXH/BHYT 50,6 triệu ₫)',
  },
  year_2027: {
    id: 'year_2027',
    label: 'Năm 2027 (Hiện hành)',
    shortLabel: '2027',
    baseSalary: BASE_SALARY_2026_H2,
    minWageMap: REGIONAL_MIN_WAGE_2027,
    note: 'LTV 2027 (NĐ 399/2026) & mức tham chiếu 2.530.000 ₫ theo NĐ 161/2026 (trần BHXH/BHYT 50,6 triệu ₫)',
  },
};

export const getDefaultPolicyPeriod = (today: Date = new Date()): PolicyPeriod => {
  if (today >= new Date(2027, 0, 1)) return 'year_2027';
  if (today >= new Date(2026, 6, 1)) return 'h2_2026';
  if (today >= new Date(2026, 0, 1)) return 'h1_2026';
  return 'legacy';
};

export const getEmployerAccidentRate = (mode: EmployerAccidentRateMode): number => {
  if (mode === 'reduced03') return EMPLOYER_BHTNLD_RATE_2027;
  if (mode === 'exempt00') return 0;
  return EMPLOYER_BHTNLD_RATE_STANDARD;
};

export const getDefaultEmployerAccidentRateMode = (
  today: Date = new Date()
): EmployerAccidentRateMode => {
  // Nghị định 424/2026/NĐ-CP giảm mặc định từ 0,5% xuống 0,3% từ 01/02/2027 đến 31/12/2027
  if (today >= new Date(2027, 1, 1) && today <= new Date(2027, 11, 31)) {
    return 'reduced03';
  }
  return 'standard05';
};

// Tỷ lệ đóng bảo hiểm phần người lao động. Đây là NGUỒN DUY NHẤT - phép tính bên dưới
// đọc trực tiếp từ đây thay vì lặp lại số, tránh sửa một nơi mà nơi kia vẫn số cũ.
export const INSURANCE_RATES = {
  bhxh: 0.08,
  bhyt: 0.015,
  bhtn: 0.01,
  total: 0.105,
};

// Tỷ lệ đóng bảo hiểm phần người sử dụng lao động (chuẩn; BHTNLĐ-BNN có thể giảm 0,3% theo NĐ 424/2026)
export const EMPLOYER_RATES = {
  bhxh: 0.17, // 17% (Hưu trí tử tuất 14% + Ốm đau thai sản 3%)
  bhyt: 0.03, // 3%
  bhtn: 0.01, // 1% (áp trần 20 × lương tối thiểu vùng!)
  bhtnld_bnn: EMPLOYER_BHTNLD_RATE_STANDARD, // 0.5% chuẩn (0.3% từ 01/02/2027 theo NĐ 424/2026)
};

export const calculateInsurance = (
  insuranceSalary: number,
  region: Region,
  regionalMinWage?: number,
  baseSalary: number = BASE_SALARY_CURRENT
): InsuranceBreakdown => {
  // Trần đóng BHXH/BHYT: 20 × mức tham chiếu. Từ 01/07/2026 (NĐ 161/2026): 20 × 2.530.000 = 50.600.000 ₫.
  const socialHealthCap = 20 * baseSalary;

  const minWage = regionalMinWage ?? REGIONAL_MIN_WAGE_CURRENT[region];
  // Trần đóng BHTN: 20 × lương tối thiểu vùng (Luật Việc làm 2025 & NĐ 399/2026).
  const unemploymentCap = 20 * minWage;

  const socialHealthBase = Math.min(Math.max(0, insuranceSalary), socialHealthCap);
  const unemploymentBase = Math.min(Math.max(0, insuranceSalary), unemploymentCap);

  const social = socialHealthBase * INSURANCE_RATES.bhxh;
  const health = socialHealthBase * INSURANCE_RATES.bhyt;
  const unemployment = unemploymentBase * INSURANCE_RATES.bhtn;

  return {
    social,
    health,
    unemployment,
    total: social + health + unemployment,
    socialHealthBase,
    unemploymentBase,
  };
};

/**
 * Tính chi phí người sử dụng lao động (CTC) chính xác theo từng quỹ:
 * - BHXH (17%), BHYT (3%), BHTNLĐ-BNN (0,5% / 0,3% / 0%): tính trên `socialHealthBase` (trần 20 × mức tham chiếu)
 * - BHTN (1%): tính trên `unemploymentBase` (trần 20 × lương tối thiểu vùng)
 */
export const calculateEmployerCost = (
  grossIncome: number,
  insuranceDetails: InsuranceBreakdown,
  accidentRateMode: EmployerAccidentRateMode = 'standard05'
): EmployerCostBreakdown => {
  const bhtnldRate = getEmployerAccidentRate(accidentRateMode);
  const bhxh = insuranceDetails.socialHealthBase * EMPLOYER_RATES.bhxh;
  const bhyt = insuranceDetails.socialHealthBase * EMPLOYER_RATES.bhyt;
  const bhtnld_bnn = insuranceDetails.socialHealthBase * bhtnldRate;
  const bhtn = insuranceDetails.unemploymentBase * EMPLOYER_RATES.bhtn;
  const totalEmployerInsurance = bhxh + bhyt + bhtn + bhtnld_bnn;

  return {
    grossIncome,
    bhxh,
    bhyt,
    bhtn,
    bhtnld_bnn,
    bhtnldRate,
    socialHealthBase: insuranceDetails.socialHealthBase,
    unemploymentBase: insuranceDetails.unemploymentBase,
    totalEmployerInsurance,
    totalCostToCompany: grossIncome + totalEmployerInsurance,
  };
};

/**
 * Quy đổi một `TaxConfig` theo THÁNG sang kỳ tính thuế bất kỳ.
 *
 * Hàm lũy tiến từng phần là tuyến tính theo phép co giãn:
 *   f(n·B)(n·x) = Σ (min(n·x, n·max) − n·min)⁺ · rate = n · f(B)(x)
 *
 * Lưu ý: `medicalDeductionCapYear` / `educationDeductionCapYear` vốn đã là trần NĂM
 * nên KHÔNG nhân ở đây - chúng được chia tỷ lệ riêng bằng `capRatio`.
 */
const scaleConfigToPeriod = (config: TaxConfig, period: PeriodSpec): TaxConfig => {
  if (period.deductionMonths === 1 && period.incomeMonths === 1) return config;
  return {
    ...config,
    personalDeduction: config.personalDeduction * period.deductionMonths,
    dependentDeduction: config.dependentDeduction * period.deductionMonths,
    mealAllowanceCap: config.mealAllowanceCap * period.incomeMonths,
    voluntaryPensionCap: config.voluntaryPensionCap * period.incomeMonths,
    brackets: config.brackets.map((b) => ({
      ...b,
      min: b.min * period.deductionMonths,
      max: b.max === null ? null : b.max * period.deductionMonths,
    })),
  };
};

export const calculateTaxForConfig = (
  gross: number,
  dependents: number,
  insuranceDetails: InsuranceBreakdown,
  config: TaxConfig,
  extra: ExtraIncomeInput = EMPTY_EXTRA_INCOME,
  period: PeriodSpec = MONTHLY_PERIOD,
  exemptMealOverride?: number
): TaxResult => {
  const scaled = scaleConfigToPeriod(config, period);

  const incomeBeforeTax = gross - insuranceDetails.total;

  // Thu nhập miễn thuế nằm trong lương gross:
  // - Tiền ăn giữa ca chỉ được miễn trong hạn mức, phần vượt vẫn chịu thuế
  // - Tiền làm thêm giờ / làm ban đêm hợp lệ trong giới hạn BLLĐ được miễn toàn bộ theo Điều 26 NĐ 253/2026
  const exemptMeal =
    exemptMealOverride !== undefined
      ? exemptMealOverride
      : Math.min(extra.mealAllowance * period.incomeMonths, scaled.mealAllowanceCap);
  const exemptOvertime = scaled.exemptOvertime ? extra.overtimePay * period.incomeMonths : 0;
  const exemptIncome = Math.min(Math.max(0, incomeBeforeTax), exemptMeal + exemptOvertime);

  const totalDependentDeduction = dependents * scaled.dependentDeduction;

  // Giảm trừ đóng quỹ hưu trí bổ sung, BH hưu trí tự nguyện, BH nhân thọ (điểm a khoản 2 Điều 46 NĐ 253/2026)
  const voluntaryPensionInput = extra.voluntaryPension ?? 0;
  const voluntaryPensionDeduction = Math.min(
    voluntaryPensionInput * period.incomeMonths,
    scaled.voluntaryPensionCap
  );

  // Trần chi phí y tế / giáo dục là theo NĂM. Kỳ tháng chỉ được ước tính 1/12,
  // kỳ năm được hưởng trọn (capRatio = 12/12 = 1).
  const capRatio = period.deductionMonths / MONTHS_PER_YEAR;
  const medicalDeduction = Math.min(extra.medicalExpensesYear, scaled.medicalDeductionCapYear) * capRatio;
  const educationDeduction = Math.min(extra.educationExpensesYear, scaled.educationDeductionCapYear) * capRatio;
  const specialDeduction = medicalDeduction + educationDeduction;

  const totalDeductions =
    scaled.personalDeduction +
    totalDependentDeduction +
    voluntaryPensionDeduction +
    specialDeduction;

  const taxableIncome = Math.max(0, incomeBeforeTax - exemptIncome - totalDeductions);
  const taxableMillion = taxableIncome / 1_000_000;

  let totalTaxMillion = 0;
  const breakdown: TaxResult['bracketsBreakdown'] = [];
  let marginalTaxRate = 0;
  let nextBracketGap: number | null = null;

  for (let i = 0; i < scaled.brackets.length; i++) {
    const bracket = scaled.brackets[i];
    const lowerBound = bracket.min;
    const upperBound = bracket.max;

    let amountInLevel = 0;

    if (upperBound === null) {
      amountInLevel = Math.max(0, taxableMillion - lowerBound);
    } else if (taxableMillion > lowerBound) {
      amountInLevel = Math.min(taxableMillion, upperBound) - lowerBound;
    }

    if (amountInLevel > 0) {
      const taxForLevel = amountInLevel * (bracket.rate / 100);
      totalTaxMillion += taxForLevel;
      marginalTaxRate = bracket.rate;
      nextBracketGap = upperBound === null ? null : Math.max(0, upperBound * 1_000_000 - taxableIncome);
      breakdown.push({
        level: i + 1,
        amountInBracket: amountInLevel * 1_000_000,
        rate: bracket.rate,
        tax: taxForLevel * 1_000_000,
      });
    }
  }

  const taxAmount = totalTaxMillion * 1_000_000;
  const effectiveTaxRate = gross > 0 ? taxAmount / gross : 0;

  return {
    grossIncome: gross,
    insurance: insuranceDetails.total,
    insuranceBase: insuranceDetails.socialHealthBase,
    insuranceBreakdown: {
      bhxh: insuranceDetails.social,
      bhyt: insuranceDetails.health,
      bhtn: insuranceDetails.unemployment,
    },
    insuranceDetails,
    incomeBeforeTax,
    exemptIncome,
    exemptIncomeBreakdown: {
      meal: exemptMeal,
      overtime: exemptOvertime,
    },
    personalDeduction: scaled.personalDeduction,
    dependentDeduction: totalDependentDeduction,
    voluntaryPensionDeduction,
    specialDeduction,
    specialDeductionBreakdown: {
      medical: medicalDeduction,
      education: educationDeduction,
    },
    taxableIncome,
    taxAmount,
    netIncome: incomeBeforeTax - taxAmount,
    effectiveTaxRate,
    marginalTaxRate,
    nextBracketGap,
    bracketsBreakdown: breakdown,
  };
};

export const calculateComparison = (
  gross: number,
  dependents: number,
  region: Region,
  customInsuranceSalary: number | null, // If null, use gross
  personalDeduction: number,
  dependentDeduction: number,
  customRegionalMinWage?: number, // Optional override for min wage
  extra: ExtraIncomeInput = EMPTY_EXTRA_INCOME,
  baseSalary: number = BASE_SALARY_CURRENT
): ComparisonResult => {
  const insuranceSalary = customInsuranceSalary !== null ? customInsuranceSalary : gross;
  const insuranceDetails = calculateInsurance(insuranceSalary, region, customRegionalMinWage, baseSalary);

  const oldTaxConfig: TaxConfig = {
    ...OLD_CONFIG,
    personalDeduction,
    dependentDeduction,
  };

  const newTaxConfig: TaxConfig = {
    ...NEW_CONFIG,
    personalDeduction,
    dependentDeduction,
  };

  const oldReg = calculateTaxForConfig(gross, dependents, insuranceDetails, oldTaxConfig, extra);
  const newReg = calculateTaxForConfig(gross, dependents, insuranceDetails, newTaxConfig, extra);

  return {
    oldReg,
    newReg,
    diffTax: newReg.taxAmount - oldReg.taxAmount,
    diffNet: newReg.netIncome - oldReg.netIncome,
  };
};

/**
 * So sánh đúng chuẩn giữa Luật cũ (11tr / 4,4tr, 7 bậc, ăn ca 730k, hưu trí 1tr)
 * và Luật hiện hành (15,5tr / 6,2tr, 5 bậc, ăn ca 1,2tr, hưu trí 3tr, miễn OT, y tế/GD 47tr).
 */
export const calculateLawComparison = (
  gross: number,
  dependents: number,
  region: Region,
  customInsuranceSalary: number | null,
  customRegionalMinWage?: number,
  extra: ExtraIncomeInput = EMPTY_EXTRA_INCOME,
  baseSalary: number = BASE_SALARY_CURRENT
): ComparisonResult => {
  const insuranceSalary = customInsuranceSalary !== null ? customInsuranceSalary : gross;
  const insuranceDetails = calculateInsurance(insuranceSalary, region, customRegionalMinWage, baseSalary);

  const oldReg = calculateTaxForConfig(gross, dependents, insuranceDetails, OLD_CONFIG, extra);
  const newReg = calculateTaxForConfig(gross, dependents, insuranceDetails, NEW_CONFIG, extra);

  return {
    oldReg,
    newReg,
    diffTax: newReg.taxAmount - oldReg.taxAmount,
    diffNet: newReg.netIncome - oldReg.netIncome,
  };
};

const MAX_GROSS_SEARCH = 10_000_000_000;
const SOLVER_ITERATIONS = 80;

/**
 * Tìm mức lương Gross tối thiểu đạt Net mục tiêu cho một `TaxConfig` bất kỳ.
 */
export const solveGrossForTargetNet = (
  targetNet: number,
  config: TaxConfig,
  dependents: number,
  region: Region,
  customInsuranceSalary: number | null,
  customRegionalMinWage?: number,
  extra: ExtraIncomeInput = EMPTY_EXTRA_INCOME,
  baseSalary: number = BASE_SALARY_CURRENT
): TaxResult => {
  const evalAt = (gross: number): TaxResult => {
    const insSalary = customInsuranceSalary !== null ? customInsuranceSalary : gross;
    const ins = calculateInsurance(insSalary, region, customRegionalMinWage, baseSalary);
    return calculateTaxForConfig(gross, dependents, ins, config, extra);
  };

  if (targetNet <= 0) return evalAt(0);

  let low = 0;
  let high = Math.max(targetNet, 1_000_000);

  while (evalAt(high).netIncome < targetNet && high < MAX_GROSS_SEARCH) {
    high *= 2;
  }

  if (high >= MAX_GROSS_SEARCH && evalAt(high).netIncome < targetNet) {
    return evalAt(MAX_GROSS_SEARCH);
  }

  for (let i = 0; i < SOLVER_ITERATIONS; i++) {
    const mid = (low + high) / 2;
    if (evalAt(mid).netIncome >= targetNet) {
      high = mid;
    } else {
      low = mid;
    }
  }

  const center = Math.max(0, Math.round(high));
  const candidates = [Math.max(0, Math.floor(high)), center, Math.ceil(high)];
  for (let delta = -3; delta <= 3; delta++) {
    candidates.push(Math.max(0, center + delta));
  }
  const uniqueCandidates = Array.from(new Set(candidates));

  let bestGross = uniqueCandidates[0];
  let bestResult = evalAt(bestGross);

  for (const gross of uniqueCandidates.slice(1)) {
    const current = evalAt(gross);
    const bestReached = bestResult.netIncome >= targetNet;
    const currentReached = current.netIncome >= targetNet;

    if (currentReached && !bestReached) {
      bestGross = gross;
      bestResult = current;
      continue;
    }

    if (currentReached && bestReached) {
      if (gross < bestGross || (gross === bestGross && current.netIncome < bestResult.netIncome)) {
        bestGross = gross;
        bestResult = current;
      }
      continue;
    }

    if (
      !bestReached &&
      Math.abs(current.netIncome - targetNet) < Math.abs(bestResult.netIncome - targetNet)
    ) {
      bestGross = gross;
      bestResult = current;
    }
  }

  return bestResult;
};

/**
 * Tính thuế hợp nhất cho cả hai chiều Gross → Net và Net → Gross,
 * đồng thời cung cấp kết quả luật cũ (11tr/4,4tr) để bật khi người dùng muốn so sánh.
 */
export const calculateUnifiedMonthly = (
  amount: number,
  mode: NetGrossMode,
  dependents: number,
  region: Region,
  customInsuranceSalary: number | null,
  customRegionalMinWage?: number,
  extra: ExtraIncomeInput = EMPTY_EXTRA_INCOME,
  baseSalary: number = BASE_SALARY_CURRENT
): ComparisonResult => {
  const inputAmount = Math.max(0, amount);

  if (mode === 'grossToNet') {
    return calculateLawComparison(
      inputAmount,
      dependents,
      region,
      customInsuranceSalary,
      customRegionalMinWage,
      extra,
      baseSalary
    );
  }

  const newReg = solveGrossForTargetNet(
    inputAmount,
    NEW_CONFIG,
    dependents,
    region,
    customInsuranceSalary,
    customRegionalMinWage,
    extra,
    baseSalary
  );
  const oldReg = solveGrossForTargetNet(
    inputAmount,
    OLD_CONFIG,
    dependents,
    region,
    customInsuranceSalary,
    customRegionalMinWage,
    extra,
    baseSalary
  );

  return {
    oldReg,
    newReg,
    diffTax: newReg.taxAmount - oldReg.taxAmount,
    diffNet: newReg.netIncome - oldReg.netIncome,
  };
};

export const calculateNetGrossComparison = (
  amount: number,
  mode: NetGrossMode,
  dependents: number,
  region: Region,
  customInsuranceSalary: number | null,
  personalDeduction: number,
  dependentDeduction: number,
  customRegionalMinWage?: number,
  extra: ExtraIncomeInput = EMPTY_EXTRA_INCOME,
  baseSalary: number = BASE_SALARY_CURRENT
): NetGrossComparisonResult => {
  const inputAmount = Math.max(0, amount);

  if (mode === 'grossToNet') {
    const comparison = calculateComparison(
      inputAmount,
      dependents,
      region,
      customInsuranceSalary,
      personalDeduction,
      dependentDeduction,
      customRegionalMinWage,
      extra,
      baseSalary
    );

    return {
      mode,
      targetAmount: inputAmount,
      oldReg: {
        grossIncome: comparison.oldReg.grossIncome,
        netIncome: comparison.oldReg.netIncome,
        taxAmount: comparison.oldReg.taxAmount,
        insurance: comparison.oldReg.insurance,
      },
      newReg: {
        grossIncome: comparison.newReg.grossIncome,
        netIncome: comparison.newReg.netIncome,
        taxAmount: comparison.newReg.taxAmount,
        insurance: comparison.newReg.insurance,
      },
    };
  }

  const oldTaxConfig: TaxConfig = { ...OLD_CONFIG, personalDeduction, dependentDeduction };
  const newTaxConfig: TaxConfig = { ...NEW_CONFIG, personalDeduction, dependentDeduction };

  const oldRes = solveGrossForTargetNet(
    inputAmount,
    oldTaxConfig,
    dependents,
    region,
    customInsuranceSalary,
    customRegionalMinWage,
    extra,
    baseSalary
  );
  const newRes = solveGrossForTargetNet(
    inputAmount,
    newTaxConfig,
    dependents,
    region,
    customInsuranceSalary,
    customRegionalMinWage,
    extra,
    baseSalary
  );

  return {
    mode,
    targetAmount: inputAmount,
    oldReg: {
      grossIncome: oldRes.grossIncome,
      netIncome: oldRes.netIncome,
      taxAmount: oldRes.taxAmount,
      insurance: oldRes.insurance,
    },
    newReg: {
      grossIncome: newRes.grossIncome,
      netIncome: newRes.netIncome,
      taxAmount: newRes.taxAmount,
      insurance: newRes.insurance,
    },
  };
};

/**
 * Quyết toán thuế TNCN cả năm cho MỘT bộ quy định.
 *
 * Hỗ trợ:
 * - Chế độ đồng nhất (mặc định & năm 2027): áp 1 bộ trần bảo hiểm + tiền ăn ca cho cả 12 tháng.
 * - Chế độ chuyển tiếp năm 2026 (`taxYear === 2026`):
 *   + T1–T6/2026: trần BHXH/BHYT 46,8tr (lương cơ sở 2,34tr) & trần tiền ăn ca 730k/tháng.
 *   + T7–T12/2026: trần BHXH/BHYT 50,6tr (NĐ 161/2026) & trần tiền ăn ca 1,2tr/tháng (Điều 69 NĐ 253/2026).
 * - Thu nhập vãng lai cả năm (`casualIncomeYear`): cộng vào tổng thu nhập chịu thuế quyết toán,
 *   tính phần đã tạm khấu trừ 10% vào `totalWithheld`.
 */
export const calculateAnnual = (
  input: AnnualInput,
  config: TaxConfig,
  regionalMinWage?: number,
  baseSalary: number = BASE_SALARY_CURRENT
): AnnualTaxResult => {
  const {
    monthlyGross,
    monthsWorked,
    bonuses,
    dependents,
    region,
    customInsuranceSalary,
    extra,
    taxYear,
    casualIncomeYear = 0,
  } = input;

  const isTransitional2026 = taxYear === 2026;
  const effectiveRegionalMinWage =
    regionalMinWage ??
    (taxYear === 2027
      ? REGIONAL_MIN_WAGE_2027[region]
      : taxYear === 2026
        ? REGIONAL_MIN_WAGE_2026[region]
        : REGIONAL_MIN_WAGE_CURRENT[region]);

  // Tạm khấu trừ hằng tháng chỉ tính các khoản gắn với tháng (ăn ca, làm thêm giờ, hưu trí tự nguyện).
  // Chi phí y tế / giáo dục là khoản quyết toán cuối năm, doanh nghiệp không khấu trừ hằng tháng.
  const monthlyExtra: ExtraIncomeInput = {
    mealAllowance: extra.mealAllowance,
    overtimePay: extra.overtimePay,
    voluntaryPension: extra.voluntaryPension ?? 0,
    medicalExpensesYear: 0,
    educationExpensesYear: 0,
  };

  const months: MonthlyLine[] = [];
  let totalGross = 0;
  let totalWithheld = 0;
  let sumSocial = 0;
  let sumHealth = 0;
  let sumUnemployment = 0;
  let sumSocialHealthBase = 0;
  let sumUnemploymentBase = 0;
  let totalExemptMealTransitional = 0;

  for (let m = 1; m <= MONTHS_PER_YEAR; m++) {
    const working = m <= monthsWorked;
    const salary = working ? monthlyGross : 0;

    let bonus = 0;
    let insurableBonus = 0;
    for (const b of bonuses) {
      if (b.month !== m) continue;
      bonus += b.amount;
      if (b.subjectToInsurance) insurableBonus += b.amount;
    }

    const gross = salary + bonus;

    // Xác định trần BHXH/BHYT & trần ăn ca cho tháng m
    let monthBaseSalary = baseSalary;
    let monthConfig = config;
    let periodTag: string | undefined;

    if (isTransitional2026) {
      if (m <= 6) {
        monthBaseSalary = BASE_SALARY_2024;
        monthConfig = { ...config, mealAllowanceCap: MEAL_ALLOWANCE_CAP_OLD };
        periodTag = 'H1/2026';
      } else {
        monthBaseSalary = BASE_SALARY_2026_H2;
        monthConfig = config;
        periodTag = 'H2/2026';
      }
    } else if (taxYear === 2027) {
      monthBaseSalary = BASE_SALARY_2026_H2;
    }

    if (working && isTransitional2026) {
      totalExemptMealTransitional += Math.min(extra.mealAllowance, monthConfig.mealAllowanceCap);
    }

    const baseSalaryInput = customInsuranceSalary !== null ? customInsuranceSalary : salary;
    const insuranceSalary = (working ? baseSalaryInput : 0) + insurableBonus;
    const ins = calculateInsurance(insuranceSalary, region, effectiveRegionalMinWage, monthBaseSalary);

    const withheld = calculateTaxForConfig(
      gross,
      dependents,
      ins,
      monthConfig,
      working ? monthlyExtra : EMPTY_EXTRA_INCOME,
      MONTHLY_PERIOD
    ).taxAmount;

    months.push({
      month: m,
      salary,
      bonus,
      gross,
      insurance: ins.total,
      withheldTax: withheld,
      periodTag,
    });

    totalGross += gross;
    totalWithheld += withheld;
    sumSocial += ins.social;
    sumHealth += ins.health;
    sumUnemployment += ins.unemployment;
    sumSocialHealthBase += ins.socialHealthBase;
    sumUnemploymentBase += ins.unemploymentBase;
  }

  const annualInsurance: InsuranceBreakdown = {
    social: sumSocial,
    health: sumHealth,
    unemployment: sumUnemployment,
    total: sumSocial + sumHealth + sumUnemployment,
    socialHealthBase: sumSocialHealthBase,
    unemploymentBase: sumUnemploymentBase,
  };

  const validCasualIncome = Math.max(0, casualIncomeYear);
  const casualWithheldTax = validCasualIncome * 0.1;
  const finalGrossForTax = totalGross + validCasualIncome;
  const finalTotalWithheld = totalWithheld + casualWithheldTax;

  // Giảm trừ bản thân luôn đủ 12 tháng khi quyết toán, kể cả khi không làm việc đủ năm.
  // Trần ăn ca / làm thêm giờ / hưu trí bổ sung tính theo số tháng thực có thu nhập.
  const annual = calculateTaxForConfig(
    finalGrossForTax,
    dependents,
    annualInsurance,
    config,
    extra,
    {
      deductionMonths: MONTHS_PER_YEAR,
      incomeMonths: monthsWorked,
    },
    isTransitional2026 ? totalExemptMealTransitional : undefined
  );

  return {
    months,
    totalGross: finalGrossForTax,
    totalInsurance: annualInsurance.total,
    casualIncomeYear: validCasualIncome,
    casualWithheldTax,
    annual,
    totalWithheld: finalTotalWithheld,
    settlement: annual.taxAmount - finalTotalWithheld,
    netIncomeYear: annual.netIncome,
  };
};

/** Quyết toán năm cho cả hai bộ quy định, song song với `calculateComparison` của kỳ tháng. */
export const calculateAnnualComparison = (
  input: AnnualInput,
  personalDeduction: number,
  dependentDeduction: number,
  customRegionalMinWage?: number,
  baseSalary: number = BASE_SALARY_CURRENT
): AnnualComparisonResult => {
  const oldTaxConfig: TaxConfig = { ...OLD_CONFIG, personalDeduction, dependentDeduction };
  const newTaxConfig: TaxConfig = { ...NEW_CONFIG, personalDeduction, dependentDeduction };

  const oldReg = calculateAnnual(input, oldTaxConfig, customRegionalMinWage, baseSalary);
  const newReg = calculateAnnual(input, newTaxConfig, customRegionalMinWage, baseSalary);

  return {
    oldReg,
    newReg,
    diffTax: newReg.annual.taxAmount - oldReg.annual.taxAmount,
    diffNet: newReg.netIncomeYear - oldReg.netIncomeYear,
  };
};

/** Quyết toán năm so sánh chuẩn: Luật cũ (11tr/4,4tr) vs Luật hiện hành (15,5tr/6,2tr). */
export const calculateAnnualLawComparison = (
  input: AnnualInput,
  customRegionalMinWage?: number,
  baseSalary: number = BASE_SALARY_CURRENT
): AnnualComparisonResult => {
  const oldReg = calculateAnnual(input, OLD_CONFIG, customRegionalMinWage, baseSalary);
  const newReg = calculateAnnual(input, NEW_CONFIG, customRegionalMinWage, baseSalary);

  return {
    oldReg,
    newReg,
    diffTax: newReg.annual.taxAmount - oldReg.annual.taxAmount,
    diffNet: newReg.netIncomeYear - oldReg.netIncomeYear,
  };
};

export const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
};

export const formatPercent = (ratio: number, digits: number = 1): string => {
  return `${(ratio * 100).toFixed(digits).replace('.', ',')}%`;
};

// Compatibility & current legal exports
export const LUONG_CO_BAN = BASE_SALARY_CURRENT;
export const BHXH_MAX_CAP = 20 * BASE_SALARY_CURRENT;
export const BHXH_MAX_CAP_LEGACY = 20 * BASE_SALARY_2024;

export const REGIONAL_MIN_WAGE = REGIONAL_MIN_WAGE_2027;
export {
  REGIONAL_MIN_WAGE_CURRENT,
  REGIONAL_MIN_WAGE_2026,
  REGIONAL_MIN_WAGE_2027,
  BASE_SALARY_2024,
  BASE_SALARY_2026_H2,
  BASE_SALARY_CURRENT,
};

export const calculateBHXH = (
  gross: number,
  region: Region,
  regionalMinWage?: number,
  baseSalary: number = BASE_SALARY_CURRENT
): number => {
  return calculateInsurance(gross, region, regionalMinWage, baseSalary).total;
};
