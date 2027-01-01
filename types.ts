export interface TaxBracket {
  min: number; // Million VND
  max: number | null; // Null means infinity
  rate: number; // Percentage (0-100)
  desc?: string;
}

export interface TaxConfig {
  name: string;
  effectiveDate: string;
  deductionEffectiveDate?: string; // Optional separate date for deduction changes
  personalDeduction: number; // VND
  dependentDeduction: number; // VND
  brackets: TaxBracket[];
  // Trần miễn thuế tiền ăn giữa ca / ăn trưa (VNĐ/người/tháng)
  mealAllowanceCap: number;
  // Miễn thuế toàn bộ tiền lương làm thêm giờ, làm ban đêm hợp lệ (Điều 26 NĐ 253/2026/NĐ-CP)
  exemptOvertime: boolean;
  // Trần giảm trừ quỹ hưu trí bổ sung, BH hưu trí tự nguyện, BH nhân thọ (VNĐ/người/tháng)
  // Điểm a khoản 2 Điều 46 NĐ 253/2026/NĐ-CP: 3tr/tháng (luật cũ 1tr/tháng)
  voluntaryPensionCap: number;
  // Trần giảm trừ chi phí y tế (VNĐ/năm) - khoản 2 Điều 49 NĐ 253/2026/NĐ-CP
  medicalDeductionCapYear: number;
  // Trần giảm trừ chi phí giáo dục - đào tạo (VNĐ/năm) - khoản 2 Điều 49 NĐ 253/2026/NĐ-CP
  educationDeductionCapYear: number;
}

/** Các khoản thu nhập miễn thuế & giảm trừ bổ sung theo Nghị định 253/2026/NĐ-CP */
export interface ExtraIncomeInput {
  mealAllowance: number; // Tiền ăn giữa ca, ăn trưa (VNĐ/tháng), nằm trong lương gross
  overtimePay: number; // Tiền lương làm thêm giờ, làm ban đêm trong giới hạn BLLĐ (VNĐ/tháng), nằm trong lương gross
  /** Đóng quỹ hưu trí bổ sung, BH hưu trí tự nguyện, BH nhân thọ đủ điều kiện (VNĐ/tháng) - Điều 46 NĐ 253/2026 */
  voluntaryPension?: number;
  medicalExpensesYear: number; // Chi phí khám chữa bệnh trong nước thuộc danh mục BHYT (VNĐ/năm)
  educationExpensesYear: number; // Chi phí giáo dục - đào tạo trong nước (VNĐ/năm)
}

export const EMPTY_EXTRA_INCOME: ExtraIncomeInput = {
  mealAllowance: 0,
  overtimePay: 0,
  voluntaryPension: 0,
  medicalExpensesYear: 0,
  educationExpensesYear: 0,
};

/** Trần miễn thuế tiền ăn giữa ca từ 01/7/2026 (điểm g khoản 2 Điều 8 NĐ 253/2026/NĐ-CP) */
export const MEAL_ALLOWANCE_CAP_NEW = 1_200_000;
/** Trần miễn thuế tiền ăn giữa ca trước 01/7/2026 (Thông tư 26/2016/TT-BLĐTBXH) */
export const MEAL_ALLOWANCE_CAP_OLD = 730_000;
/** Trần giảm trừ quỹ hưu trí bổ sung, BH hưu trí tự nguyện, BH nhân thọ từ kỳ thuế 2026 (điểm a khoản 2 Điều 46 NĐ 253/2026/NĐ-CP) */
export const VOLUNTARY_PENSION_CAP_NEW = 3_000_000;
/** Trần giảm trừ quỹ hưu trí tự nguyện trước 2026 (điểm đ khoản 1 Điều 9 TT 111/2013/TT-BTC) */
export const VOLUNTARY_PENSION_CAP_OLD = 1_000_000;
/** Trần giảm trừ chi phí y tế (VNĐ/năm) từ kỳ thuế 2026 (khoản 2 Điều 49 NĐ 253/2026/NĐ-CP) */
export const MEDICAL_DEDUCTION_CAP_YEAR = 23_000_000;
/** Trần giảm trừ chi phí giáo dục - đào tạo (VNĐ/năm) từ kỳ thuế 2026 (khoản 2 Điều 49 NĐ 253/2026/NĐ-CP) */
export const EDUCATION_DEDUCTION_CAP_YEAR = 24_000_000;
/** Mức thu nhập bình quân tháng tối đa để được tính là người phụ thuộc (TT 87/2026/TT-BTC) */
export const DEPENDENT_INCOME_THRESHOLD = 3_000_000;
/** Ngưỡng khấu trừ 10% thu nhập vãng lai từ 01/7/2026 (Điều 50 NĐ 253/2026/NĐ-CP) */
export const CASUAL_INCOME_WITHHOLDING_THRESHOLD = 5_000_000;
/** Thu nhập vãng lai bình quân tháng không phải quyết toán (Điều 51 NĐ 253/2026/NĐ-CP) */
export const CASUAL_INCOME_NO_FINALIZATION_THRESHOLD = 15_000_000;

/** Tỷ lệ đóng BHTNLĐ-BNN của NSDLĐ trước 01/02/2027 */
export const EMPLOYER_BHTNLD_RATE_STANDARD = 0.005;
/** Tỷ lệ đóng BHTNLĐ-BNN mặc định của NSDLĐ từ 01/02/2027 đến 31/12/2027 (khoản 1 Điều 3 NĐ 424/2026/NĐ-CP) */
export const EMPLOYER_BHTNLD_RATE_2027 = 0.003;

export type EmployerAccidentRateMode = 'standard05' | 'reduced03' | 'exempt00';

export interface InsuranceBreakdown {
  social: number;
  health: number;
  unemployment: number;
  total: number;
  /** Mức tiền lương làm căn cứ đóng BHXH/BHYT (đã áp trần 20 × mức tham chiếu) */
  socialHealthBase: number;
  /** Mức tiền lương làm căn cứ đóng BHTN (đã áp trần 20 × lương tối thiểu vùng) */
  unemploymentBase: number;
}

export interface EmployerCostBreakdown {
  grossIncome: number;
  bhxh: number;
  bhyt: number;
  bhtn: number;
  bhtnld_bnn: number;
  bhtnldRate: number;
  socialHealthBase: number;
  unemploymentBase: number;
  totalEmployerInsurance: number;
  totalCostToCompany: number;
}

/**
 * Kỳ tính thuế. Biểu thuế lũy tiến trong `TaxConfig` được lưu theo THÁNG, nên kỳ năm
 * chỉ cần nhân các mốc bậc thuế và mức giảm trừ lên - phép tính lũy tiến giữ nguyên.
 */
export interface PeriodSpec {
  /**
   * Số tháng dùng để nhân biểu thuế + giảm trừ gia cảnh.
   * Kỳ tháng = 1, kỳ năm = 12. Khi quyết toán năm, cá nhân cư trú được giảm trừ
   * đủ 12 tháng cho bản thân kể cả khi không làm việc đủ năm.
   */
  deductionMonths: number;
  /**
   * Số tháng thực tế có thu nhập. Dùng cho các khoản gắn với tháng làm việc:
   * trần tiền ăn giữa ca, tiền làm thêm giờ / ban đêm và đóng quỹ hưu trí bổ sung.
   */
  incomeMonths: number;
}

export const MONTHS_PER_YEAR = 12;

/** Kỳ tính thuế theo tháng - hành vi mặc định, giữ nguyên như trước. */
export const MONTHLY_PERIOD: PeriodSpec = { deductionMonths: 1, incomeMonths: 1 };

/** Chế độ hiển thị: tính theo tháng hay quyết toán cả năm */
export type TaxPeriod = 'month' | 'year';

/** Năm quyết toán thuế hỗ trợ trong chế độ Quyết toán năm */
export type AnnualTaxYear = 2026 | 2027;

/** Một khoản thưởng / thu nhập một lần trong năm (thưởng Tết, lương tháng 13...) */
export interface BonusEntry {
  id: string;
  label: string;
  amount: number; // VNĐ
  /** Tháng chi trả 1-12. Quyết định tháng nào bị tạm khấu trừ ở thuế suất cao. */
  month: number;
  /**
   * Thưởng một lần thường KHÔNG thuộc tiền lương tháng đóng BHXH bắt buộc
   * (Luật BHXH 2024 & NĐ 158/2025/NĐ-CP), nên mặc định là false.
   */
  subjectToInsurance: boolean;
}

/** Dữ liệu đầu vào cho quyết toán thuế TNCN cả năm */
export interface AnnualInput {
  monthlyGross: number;
  /** Số tháng làm việc trong năm, 1-12 */
  monthsWorked: number;
  bonuses: BonusEntry[];
  dependents: number;
  region: Region;
  customInsuranceSalary: number | null;
  extra: ExtraIncomeInput;
  /**
   * Nếu truyền 2026: áp dụng quy tắc chuyển tiếp H1/H2 năm 2026 (T1-T6 dùng trần BHXH 46,8tr
   * & trần ăn ca 730k; T7-T12 dùng trần BHXH 50,6tr theo NĐ 161/2026 & trần ăn ca 1,2tr theo NĐ 253/2026).
   * Nếu truyền 2027: áp dụng trọn 12 tháng theo NĐ 161/2026 (50,6tr) & NĐ 399/2026.
   * Bỏ trống: dùng mức trần đồng nhất cho 12 tháng theo tham số truyền vào.
   */
  taxYear?: AnnualTaxYear;
  /** Tổng thu nhập vãng lai cả năm đã bị tạm khấu trừ 10% tại nguồn (VNĐ/năm) */
  casualIncomeYear?: number;
}

/** Một dòng trong bảng chi tiết 12 tháng */
export interface MonthlyLine {
  month: number;
  /** Lương tháng (chưa gồm thưởng) */
  salary: number;
  bonus: number;
  /** salary + bonus */
  gross: number;
  insurance: number;
  /** Thuế TNCN tạm khấu trừ trong tháng, tính theo biểu thuế THÁNG */
  withheldTax: number;
  /** Ghi chú kỳ chuyển tiếp (ví dụ H1 vs H2 năm 2026) */
  periodTag?: string;
}

export interface AnnualTaxResult {
  months: MonthlyLine[];
  totalGross: number;
  totalInsurance: number;
  /** Thu nhập vãng lai gộp vào quyết toán năm (nếu có) */
  casualIncomeYear: number;
  /** Thuế 10% đã tạm khấu trừ từ thu nhập vãng lai */
  casualWithheldTax: number;
  /** Kết quả quyết toán cả năm (biểu thuế và giảm trừ đã nhân theo kỳ năm) */
  annual: TaxResult;
  /** Tổng thuế đã tạm khấu trừ qua 12 tháng (gồm cả 10% vãng lai nếu có) */
  totalWithheld: number;
  /**
   * annual.taxAmount − totalWithheld.
   * Âm = nộp thừa, được HOÀN THUẾ. Dương = phải NỘP THÊM.
   */
  settlement: number;
  /** Thu nhập thực nhận cả năm sau bảo hiểm và thuế quyết toán */
  netIncomeYear: number;
}

export interface AnnualComparisonResult {
  oldReg: AnnualTaxResult;
  newReg: AnnualTaxResult;
  diffTax: number; // New - Old
  diffNet: number; // New - Old
}

export type Region = 'I' | 'II' | 'III' | 'IV';

export const REGION_CITY_HINTS: Record<Region, string> = {
  I: 'Nội thành HN, TP.HCM, Hải Phòng, Bình Dương, Đồng Nai...',
  II: 'Đà Nẵng, Cần Thơ, Bắc Ninh, Thái Nguyên, Nha Trang...',
  III: 'TP thuộc tỉnh, các huyện phát triển...',
  IV: 'Các địa bàn còn lại',
};

export const REGIONAL_MIN_WAGE_CURRENT: Record<Region, number> = {
  // Mức lương tối thiểu vùng trước 01/01/2026 (NĐ 74/2024/NĐ-CP)
  I: 4_960_000,
  II: 4_410_000,
  III: 3_860_000,
  IV: 3_450_000,
};

export const REGIONAL_MIN_WAGE_2026: Record<Region, number> = {
  // Áp dụng từ 01/01/2026 đến 31/12/2026 theo Nghị định 293/2025/NĐ-CP
  I: 5_310_000,
  II: 4_730_000,
  III: 4_140_000,
  IV: 3_700_000,
};

export const REGIONAL_MIN_WAGE_2027: Record<Region, number> = {
  // Áp dụng từ 01/01/2027 theo Nghị định 399/2026/NĐ-CP (ban hành 02/11/2026),
  // thay thế Nghị định 293/2025/NĐ-CP
  I: 5_700_000,
  II: 5_080_000,
  III: 4_450_000,
  IV: 4_040_000,
};

/** Lương tối thiểu giờ từ 01/01/2027 theo Nghị định 399/2026/NĐ-CP (VNĐ/giờ) */
export const REGIONAL_MIN_WAGE_HOURLY_2027: Record<Region, number> = {
  I: 27_400,
  II: 24_400,
  III: 21_400,
  IV: 19_400,
};

/** Mức lương cơ sở từ 01/07/2024 đến 30/06/2026 (NĐ 73/2024/NĐ-CP) → trần BHXH/BHYT 46.800.000 ₫ */
export const BASE_SALARY_2024 = 2_340_000;
/** Mức lương cơ sở / mức tham chiếu từ 01/07/2026 & năm 2027 (Điều 3 NĐ 161/2026/NĐ-CP) → trần BHXH/BHYT 50.600.000 ₫ */
export const BASE_SALARY_2026_H2 = 2_530_000;
/** Mức tham chiếu hiện hành (áp dụng từ 01/07/2026 & năm 2027) */
export const BASE_SALARY_CURRENT = BASE_SALARY_2026_H2;

/** Bộ thông số lương tối thiểu vùng & mức tham chiếu BHXH theo giai đoạn hiệu lực */
export type PolicyPeriod = 'legacy' | 'h1_2026' | 'h2_2026' | 'year_2027';

/** Compatibility alias */
export type MinWageSet = PolicyPeriod;

export const REGIONS: Record<Region, { minWage: number }> = {
  I: { minWage: REGIONAL_MIN_WAGE_CURRENT.I },
  II: { minWage: REGIONAL_MIN_WAGE_CURRENT.II },
  III: { minWage: REGIONAL_MIN_WAGE_CURRENT.III },
  IV: { minWage: REGIONAL_MIN_WAGE_CURRENT.IV },
};

export interface TaxResult {
  grossIncome: number;
  insurance: number;
  insuranceBase?: number;
  insuranceBreakdown?: {
    bhxh: number;
    bhyt: number;
    bhtn: number;
  };
  insuranceDetails: InsuranceBreakdown;
  incomeBeforeTax: number;
  /** Tổng thu nhập được miễn thuế (ăn giữa ca trong hạn mức + làm thêm giờ/ban đêm) */
  exemptIncome: number;
  exemptIncomeBreakdown: {
    meal: number;
    overtime: number;
  };
  personalDeduction: number;
  dependentDeduction: number;
  /** Giảm trừ đóng quỹ hưu trí bổ sung, BH hưu trí tự nguyện, BH nhân thọ (Điều 46 NĐ 253/2026) */
  voluntaryPensionDeduction: number;
  /** Giảm trừ chi phí y tế + giáo dục, quy về kỳ tính thuế (chia 12 ở kỳ tháng) */
  specialDeduction: number;
  specialDeductionBreakdown: {
    medical: number;
    education: number;
  };
  taxableIncome: number;
  taxAmount: number;
  netIncome: number;
  /** Thuế suất thực tế = taxAmount / grossIncome (0..1) */
  effectiveTaxRate: number;
  /** Thuế suất biên cao nhất đang chạm (%, ví dụ 0, 5, 10, 20, 30, 35) */
  marginalTaxRate: number;
  /** Khoảng thu nhập tính thuế còn lại trước khi nhảy lên bậc tiếp theo (VNĐ), null nếu đã ở bậc cao nhất (35%) */
  nextBracketGap: number | null;
  bracketsBreakdown: {
    level: number;
    amountInBracket: number;
    rate: number;
    tax: number;
  }[];
}

export interface ComparisonResult {
  oldReg: TaxResult;
  newReg: TaxResult;
  diffTax: number; // New - Old (Should be negative if tax is lower)
  diffNet: number; // New - Old (Should be positive if net is higher)
}

/** Chế độ quy đổi lương giữa Gross và Net (kỳ tháng). */
export type NetGrossMode = 'grossToNet' | 'netToGross';

export interface NetGrossSideResult {
  grossIncome: number;
  netIncome: number;
  taxAmount: number;
  insurance: number;
}

/** Kết quả quy đổi Net/Gross cho cả 2 bộ quy định cũ và mới. */
export interface NetGrossComparisonResult {
  mode: NetGrossMode;
  targetAmount: number;
  oldReg: NetGrossSideResult;
  newReg: NetGrossSideResult;
}

/** Cấu hình một phương án lương (Offer) để so sánh A vs B */
export interface OfferInput {
  name: string;
  inputMode: NetGrossMode;
  monthlyAmount: number; // Gross hoặc Net theo inputMode
  monthsPaid: number; // Thường 12
  annualBonus: number; // Thưởng Tết / tháng 13 / thưởng năm (VNĐ)
  bonusSubjectToInsurance: boolean;
  region: Region;
  autoInsurance: boolean;
  customInsuranceSalary: number;
  mealAllowance: number;
  overtimePay: number;
  voluntaryPension: number;
}
