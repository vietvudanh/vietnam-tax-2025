import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { InputForm, CalculatorFormValues } from './components/InputForm';
import { SalaryOverview } from './components/SalaryOverview';
import { DemoProfiles } from './components/DemoProfiles';
import { AnnualSummary } from './components/AnnualSummary';
import { MonthlyBreakdownTable } from './components/MonthlyBreakdownTable';
import { OfferComparison } from './components/OfferComparison';
import { LatePaymentCalculator } from './components/LatePaymentCalculator';
import { TaxMethodologyAndGuides, AppTabId } from './components/TaxMethodologyAndGuides';
import { FeedbackModal, FeedbackBanner } from './components/FeedbackModal';
import { DemoProfile } from './data/demoProfiles';
import { FEEDBACK_EMAIL, FeedbackCategory, FeedbackContextSnapshot } from './utils/feedbackMail';
import {
  calculateUnifiedMonthly,
  calculateAnnualLawComparison,
  formatCurrency,
  POLICY_PERIODS,
  getDefaultPolicyPeriod,
  getDefaultEmployerAccidentRateMode,
} from './utils/taxCalculator';
import {
  ComparisonResult,
  EMPTY_EXTRA_INCOME,
  PolicyPeriod,
  TaxPeriod,
  AnnualTaxYear,
  BonusEntry,
  AnnualComparisonResult,
  NetGrossMode,
  Region,
  EmployerAccidentRateMode,
} from './types';
import {
  TrendingUp,
  Github,
  ExternalLink,
  Calculator,
  CalendarRange,
  HandCoins,
  Users,
  BookOpen,
  Scale,
  Mail,
  MessageSquarePlus,
} from 'lucide-react';

/** Hai tab đầu dùng chung một khối nhập liệu, chỉ khác kỳ tính thuế của phần kết quả. */
const CALCULATOR_TABS: AppTabId[] = ['calculator', 'annual'];

const TAB_LABELS: Record<AppTabId, string> = {
  calculator: 'Tính lương & Thuế',
  annual: 'Quyết toán năm',
  offer: 'So sánh Offer',
  profiles: 'Hồ sơ mẫu',
  latePayment: 'Tính chậm nộp',
  guides: 'Luật & Phân tích',
};

const BLOG_URL = 'https://vietvudanh.substack.com/p/minh-a-tao-trang-tinh-thue-tncn-2026';
const BLOG_LINK_TEXT = 'Mình đã tạo page này thế nào?';
const GA_EVENT_CATEGORY = 'blog_link';
const STORAGE_KEY = 'vn_tax_calc_v2027';

declare global {
  interface Window {
    gtag?: (
      command: 'event' | 'config' | 'js',
      targetIdOrEventName: string,
      params?: Record<string, string | number | boolean>
    ) => void;
    dataLayer?: unknown[];
  }
}

interface PersistedInput {
  mode?: NetGrossMode;
  amount?: number;
  dependents?: number;
  region?: Region;
  insurance?: number | null;
  mealAllowance?: number;
  overtimePay?: number;
  voluntaryPension?: number;
  medicalExpensesYear?: number;
  educationExpensesYear?: number;
}

const VALID_REGIONS: Region[] = ['I', 'II', 'III', 'IV'];

function readInitialInput(): PersistedInput {
  if (typeof window === 'undefined') return {};
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.has('amount') || params.has('gross') || params.has('net')) {
      const modeParam = params.get('mode');
      const mode: NetGrossMode =
        modeParam === 'netToGross' || params.has('net') ? 'netToGross' : 'grossToNet';
      const amountRaw = params.get('amount') ?? params.get('gross') ?? params.get('net');
      const amount = amountRaw ? Math.max(0, parseInt(amountRaw, 10) || 0) : 30_000_000;
      const depRaw = params.get('dep');
      const dependents = depRaw ? Math.max(0, parseInt(depRaw, 10) || 0) : 0;
      const regionRaw = params.get('region') as Region | null;
      const region: Region = regionRaw && VALID_REGIONS.includes(regionRaw) ? regionRaw : 'I';
      const insRaw = params.get('ins');
      const insurance = insRaw !== null && insRaw !== '' ? Math.max(0, parseInt(insRaw, 10) || 0) : null;
      const mealAllowance = Math.max(0, parseInt(params.get('meal') ?? '0', 10) || 0);
      const overtimePay = Math.max(0, parseInt(params.get('ot') ?? '0', 10) || 0);
      const voluntaryPension = Math.max(0, parseInt(params.get('pension') ?? '0', 10) || 0);
      const medicalExpensesYear = Math.max(0, parseInt(params.get('med') ?? '0', 10) || 0);
      const educationExpensesYear = Math.max(0, parseInt(params.get('edu') ?? '0', 10) || 0);
      return {
        mode,
        amount,
        dependents,
        region,
        insurance,
        mealAllowance,
        overtimePay,
        voluntaryPension,
        medicalExpensesYear,
        educationExpensesYear,
      };
    }

    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedInput;
      if (typeof parsed.amount === 'number' && parsed.amount >= 0) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage/URL parsing errors
  }
  return {};
}

const App: React.FC = () => {
  const initialInput = useMemo(() => readInitialInput(), []);

  const [result, setResult] = useState<ComparisonResult | null>(null);
  const [annualResult, setAnnualResult] = useState<AnnualComparisonResult | null>(null);
  const [lastFormValues, setLastFormValues] = useState<CalculatorFormValues | null>(null);

  const [policyPeriod, setPolicyPeriod] = useState<PolicyPeriod>(() => getDefaultPolicyPeriod());
  const [employerAccidentRateMode, setEmployerAccidentRateMode] = useState<EmployerAccidentRateMode>(
    () => getDefaultEmployerAccidentRateMode()
  );
  // Tắt mặc định so sánh luật cũ (Option A: Current-Law First, opt-in legacy comparison)
  const [showLegacyComparison, setShowLegacyComparison] = useState<boolean>(false);

  const [activeTab, setActiveTab] = useState<AppTabId>('calculator');
  const period: TaxPeriod = activeTab === 'annual' ? 'year' : 'month';
  const isCalculatorTab = CALCULATOR_TABS.includes(activeTab);

  const [annualTaxYear, setAnnualTaxYear] = useState<AnnualTaxYear>(2026);
  const [monthsWorked, setMonthsWorked] = useState<number>(12);
  const [bonuses, setBonuses] = useState<BonusEntry[]>([]);
  const [appliedProfile, setAppliedProfile] = useState<DemoProfile | null>(null);
  const [shareCopied, setShareCopied] = useState<boolean>(false);

  const activePolicy = POLICY_PERIODS[policyPeriod];

  const scrollToTop = useCallback(() => {
    try {
      window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    } catch {
      window.scrollTo(0, 0);
    }
  }, []);

  useEffect(() => {
    scrollToTop();
  }, [activeTab, scrollToTop]);

  const handleApplyProfile = useCallback(
    (profile: DemoProfile, targetPeriod: TaxPeriod) => {
      setAppliedProfile(profile);
      setActiveTab(targetPeriod === 'year' ? 'annual' : 'calculator');
      scrollToTop();
    },
    [scrollToTop]
  );

  // Memoize callback to avoid infinite loops in InputForm useEffect
  const handleCalculate = useCallback(
    (values: CalculatorFormValues) => {
      setLastFormValues(values);

      const minWage = activePolicy.minWageMap[values.region];
      const calcResult = calculateUnifiedMonthly(
        values.amount,
        values.mode,
        values.dependents,
        values.region,
        values.insurance,
        minWage,
        values.extra,
        activePolicy.baseSalary
      );
      setResult(calcResult);

      // Quyết toán năm luôn chạy trên lương Gross tương đương
      const annualMonthlyGross =
        values.mode === 'netToGross' ? calcResult.newReg.grossIncome : values.amount;

      setAnnualResult(
        calculateAnnualLawComparison({
          monthlyGross: annualMonthlyGross,
          monthsWorked,
          bonuses,
          dependents: values.dependents,
          region: values.region,
          customInsuranceSalary: values.insurance,
          extra: values.extra,
          taxYear: annualTaxYear,
          casualIncomeYear: values.casualIncomeYear,
        })
      );

      // Lưu cấu hình gần nhất vào localStorage
      try {
        window.localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            mode: values.mode,
            amount: values.amount,
            dependents: values.dependents,
            region: values.region,
            insurance: values.insurance,
            mealAllowance: values.extra.mealAllowance,
            overtimePay: values.extra.overtimePay,
            voluntaryPension: values.extra.voluntaryPension ?? 0,
            medicalExpensesYear: values.extra.medicalExpensesYear,
            educationExpensesYear: values.extra.educationExpensesYear,
          } satisfies PersistedInput)
        );
      } catch {
        // Ignore storage quota errors
      }
    },
    [activePolicy, monthsWorked, bonuses, annualTaxYear]
  );

  const handleCopyShareLink = useCallback(async () => {
    if (!lastFormValues || typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    url.search = '';
    url.searchParams.set('mode', lastFormValues.mode);
    url.searchParams.set('amount', String(Math.round(lastFormValues.amount)));
    if (lastFormValues.dependents > 0) url.searchParams.set('dep', String(lastFormValues.dependents));
    if (lastFormValues.region !== 'I') url.searchParams.set('region', lastFormValues.region);
    if (lastFormValues.insurance !== null) url.searchParams.set('ins', String(Math.round(lastFormValues.insurance)));
    if (lastFormValues.extra.mealAllowance > 0) url.searchParams.set('meal', String(Math.round(lastFormValues.extra.mealAllowance)));
    if (lastFormValues.extra.overtimePay > 0) url.searchParams.set('ot', String(Math.round(lastFormValues.extra.overtimePay)));
    if ((lastFormValues.extra.voluntaryPension ?? 0) > 0) {
      url.searchParams.set('pension', String(Math.round(lastFormValues.extra.voluntaryPension ?? 0)));
    }
    if (lastFormValues.extra.medicalExpensesYear > 0) {
      url.searchParams.set('med', String(Math.round(lastFormValues.extra.medicalExpensesYear)));
    }
    if (lastFormValues.extra.educationExpensesYear > 0) {
      url.searchParams.set('edu', String(Math.round(lastFormValues.extra.educationExpensesYear)));
    }
    try {
      await navigator.clipboard.writeText(url.toString());
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2000);
    } catch {
      // Clipboard blocked
    }
  }, [lastFormValues]);

  const [feedbackOpen, setFeedbackOpen] = useState<boolean>(false);
  const [feedbackInitialCategory, setFeedbackInitialCategory] = useState<FeedbackCategory>('general');

  const trackEvent = (eventName: string, category: string = GA_EVENT_CATEGORY, label: string = BLOG_LINK_TEXT) => {
    if (typeof window !== 'undefined' && window.gtag) {
      window.gtag('event', eventName, {
        event_category: category,
        event_label: label,
      });
    }
  };

  const handleOpenFeedback = useCallback((category: FeedbackCategory = 'general', source: string = 'button') => {
    setFeedbackInitialCategory(category);
    setFeedbackOpen(true);
    trackEvent('feedback_open', 'feedback', `${source}:${category}`);
  }, []);

  const feedbackContextSnapshot = useMemo<FeedbackContextSnapshot>(
    () => ({
      activeTabLabel: TAB_LABELS[activeTab],
      policyPeriod,
      mode: lastFormValues?.mode,
      amount: lastFormValues?.amount,
      dependents: lastFormValues?.dependents,
      region: lastFormValues?.region,
      result,
      pageUrl: typeof window !== 'undefined' ? window.location.href : undefined,
    }),
    [activeTab, policyPeriod, lastFormValues, result]
  );

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 py-3.5 sm:px-6 lg:px-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-blue-600 p-2 rounded-xl shadow-xs">
              <TrendingUp className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">
                  Tính Lương &amp; Thuế TNCN 2027
                </h1>
                <span className="hidden sm:inline-block text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Cập nhật 01/01/2027
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Luật Thuế TNCN 109/2025 · NĐ 253/2026 · NĐ 161/2026 · NĐ 399/2026 · NĐ 424/2026
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => handleOpenFeedback('general', 'header')}
              className="w-full sm:w-auto justify-center flex items-center gap-2 text-xs sm:text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 transition-colors px-4 py-2 rounded-xl shadow-sm shadow-blue-600/20 cursor-pointer"
            >
              <MessageSquarePlus className="w-4 h-4 shrink-0" />
              <span>Góp ý / Báo lỗi</span>
            </button>

            <a
              href={BLOG_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent('top_banner_blog_click')}
              className="w-full sm:w-auto justify-center flex items-center gap-2 text-xs sm:text-sm font-medium text-blue-700 hover:text-blue-900 transition-colors bg-blue-50 hover:bg-blue-100 px-3.5 py-2 rounded-xl border border-blue-100"
            >
              <span>{BLOG_LINK_TEXT}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </header>

      {/* Navigation Tabs (6 focused tabs, zero overlap) */}
      <nav className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 overflow-x-auto">
          <div className="flex gap-1 min-w-max">
            {(
              [
                { id: 'calculator' as const, label: 'Tính lương & Thuế', icon: Calculator },
                { id: 'annual' as const, label: 'Quyết toán năm', icon: CalendarRange },
                { id: 'offer' as const, label: 'So sánh Offer', icon: Scale, badge: 'Mới' },
                { id: 'profiles' as const, label: 'Hồ sơ mẫu', icon: Users },
                { id: 'latePayment' as const, label: 'Tính chậm nộp', icon: HandCoins },
                { id: 'guides' as const, label: 'Luật & Phân tích', icon: BookOpen },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    scrollToTop();
                  }}
                  className={`shrink-0 whitespace-nowrap flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
                    isActive
                      ? 'border-blue-600 text-blue-700'
                      : 'border-transparent text-slate-500 hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                  {'badge' in item && item.badge && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      <main className="max-w-7xl w-full mx-auto px-4 py-6 sm:py-8 sm:px-6 lg:px-8 flex-1">
        {activeTab === 'offer' && (
          <OfferComparison
            policyPeriod={policyPeriod}
            employerAccidentRateMode={employerAccidentRateMode}
            onLoadOfferToCalculator={handleApplyProfile}
          />
        )}

        {activeTab === 'profiles' && (
          <DemoProfiles
            onApplyProfile={handleApplyProfile}
            regionalMinWageMap={activePolicy.minWageMap}
            baseSalary={activePolicy.baseSalary}
          />
        )}

        {activeTab === 'latePayment' && <LatePaymentCalculator />}

        {activeTab === 'guides' && (
          <TaxMethodologyAndGuides
            onNavigateToTab={(tab) => {
              setActiveTab(tab);
              scrollToTop();
            }}
            onQuickLoadSalary={(gross, dependents, targetPeriod = 'month') => {
              setAppliedProfile({
                id: `custom-${gross}-${dependents}-${Date.now()}`,
                title: `Lương ${formatCurrency(gross)} (${dependents} NPT)`,
                role: 'Ví dụ minh họa chuẩn 2027',
                avatarEmoji: '📊',
                badgeLabel: `${(gross / 1_000_000).toFixed(0)}M / Tháng`,
                badgeVariant: 'blue',
                description: `Ví dụ minh họa lương Gross ${formatCurrency(gross)}/tháng với ${dependents} người phụ thuộc.`,
                tier: '300m_600m',
                monthlyGross: gross,
                annualGross: gross * 12,
                monthsWorked: 12,
                dependents,
                region: 'I',
                customInsuranceSalary: null,
                extra: EMPTY_EXTRA_INCOME,
                bonuses: [],
                highlights: [],
                suggestedPeriod: targetPeriod,
              });
              setActiveTab(targetPeriod === 'year' ? 'annual' : 'calculator');
              scrollToTop();
            }}
          />
        )}

        {/*
          Tab "Tính lương & Thuế" và "Quyết toán năm" dùng CHUNG khối này để InputForm giữ nguyên
          trạng thái khi chuyển qua lại.
        */}
        <div className={`grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start ${isCalculatorTab ? '' : 'hidden'}`}>
          {/* Left Column: Sticky Clean InputForm */}
          <div className="lg:col-span-4 lg:sticky lg:top-20">
            <InputForm
              onCalculate={handleCalculate}
              policyPeriod={policyPeriod}
              onChangePolicyPeriod={setPolicyPeriod}
              employerAccidentRateMode={employerAccidentRateMode}
              onChangeEmployerAccidentRateMode={setEmployerAccidentRateMode}
              period={period}
              annualTaxYear={annualTaxYear}
              onChangeAnnualTaxYear={setAnnualTaxYear}
              monthsWorked={monthsWorked}
              bonuses={bonuses}
              onChangeMonthsWorked={setMonthsWorked}
              onChangeBonuses={setBonuses}
              appliedProfile={appliedProfile}
              initialValues={initialInput}
              onNavigateToProfiles={() => {
                setActiveTab('profiles');
                scrollToTop();
              }}
            />
          </div>

          {/* Right Column: Current-Law First Results */}
          <div className="lg:col-span-8 space-y-6">
            {period === 'month' && result && lastFormValues && (
              <SalaryOverview
                result={result}
                mode={lastFormValues.mode}
                region={lastFormValues.region}
                policyPeriod={policyPeriod}
                employerAccidentRateMode={employerAccidentRateMode}
                showLegacyComparison={showLegacyComparison}
                onToggleLegacyComparison={() => setShowLegacyComparison((v) => !v)}
                onNavigateToAnnual={() => {
                  setActiveTab('annual');
                  scrollToTop();
                }}
                onCopyShareLink={handleCopyShareLink}
                shareCopied={shareCopied}
              />
            )}

            {period === 'year' && annualResult && (
              <>
                <AnnualSummary
                  data={annualResult}
                  taxYear={annualTaxYear}
                  showLegacyComparison={showLegacyComparison}
                  onToggleLegacyComparison={() => setShowLegacyComparison((v) => !v)}
                />
                <MonthlyBreakdownTable
                  data={annualResult.newReg}
                  label={
                    annualTaxYear === 2026
                      ? 'Năm 2026 (Chuyển tiếp H1/H2)'
                      : 'Năm 2027 (Luật hiện hành)'
                  }
                />
              </>
            )}

            {((period === 'month' && !result) || (period === 'year' && !annualResult)) && (
              <div className="h-48 flex items-center justify-center text-slate-400 bg-white rounded-2xl border border-slate-200">
                Nhập thông tin lương để xem kết quả...
              </div>
            )}
          </div>
        </div>
        {/* Prominent Feedback Callout Banner across all tabs */}
        <FeedbackBanner onOpenFeedback={(cat) => handleOpenFeedback(cat ?? 'general', 'banner')} />
      </main>

      <footer className="bg-white border-t border-slate-200 mt-10 pb-16 sm:pb-6">
        <div className="max-w-7xl mx-auto px-4 py-6 sm:px-6 lg:px-8 space-y-3">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-500">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-3 gap-y-1">
              <span>
                Made by{' '}
                <a
                  className="text-slate-700 font-medium hover:underline"
                  href="https://github.com/vietvudanh"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  vietvudanh
                </a>
              </span>
              <span className="text-slate-300">•</span>
              <span className="text-xs text-slate-500">
                Rà soát pháp lý:{' '}
                <time dateTime="2027-01-01" className="font-semibold text-slate-700">
                  01/01/2027
                </time>{' '}
                (Luật 109/2025, NĐ 253/2026, NĐ 161/2026, NĐ 399/2026, NĐ 424/2026)
              </span>
            </div>
            <div className="flex items-center justify-center flex-wrap gap-3">
              <button
                type="button"
                onClick={() => handleOpenFeedback('general', 'footer')}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-blue-600 hover:text-blue-800 hover:underline transition-colors cursor-pointer"
              >
                <Mail className="w-4 h-4" />
                <span>Góp ý ({FEEDBACK_EMAIL})</span>
              </button>
              <span className="text-slate-300">•</span>
              <a
                href="/vietnam-tax-2025/llms.txt"
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-slate-500 hover:text-blue-600 hover:underline transition-colors"
              >
                llms.txt
              </a>
              <span className="text-slate-300">•</span>
              <a
                href={BLOG_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEvent('footer_blog_click')}
                className="flex items-center gap-1 text-slate-600 hover:text-blue-600 hover:underline transition-colors"
              >
                <span>{BLOG_LINK_TEXT}</span>
                <ExternalLink className="w-4 h-4" />
              </a>
              <a
                className="flex items-center gap-2 text-slate-600 hover:text-slate-800"
                href="https://github.com/vietvudanh/vietnam-tax-2025"
                target="_blank"
                rel="noopener noreferrer"
              >
                <Github className="w-5 h-5" />
                <span className="hidden sm:inline">vietvudanh/vietnam-tax-2025</span>
              </a>
            </div>
          </div>
          <p className="text-xs text-slate-400 text-center sm:text-left">
            Công cụ cung cấp kết quả ước lượng dựa trên văn bản pháp luật Việt Nam hiện hành năm 2027, phục vụ mục đích tham khảo và không thay thế tư vấn thuế chuyên nghiệp.
          </p>
        </div>
      </footer>

      {/* Persistent Floating Action Button (FAB) for obvious feedback access */}
      <button
        type="button"
        onClick={() => handleOpenFeedback('general', 'fab')}
        aria-label="Mở form gửi góp ý cho tác giả"
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 px-4 py-3 rounded-full bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-bold text-sm shadow-xl shadow-blue-700/30 ring-4 ring-white transition-all hover:scale-105 cursor-pointer"
      >
        <span className="relative flex h-2.5 w-2.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-300 opacity-75" />
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-400" />
        </span>
        <MessageSquarePlus className="w-4 h-4 shrink-0" />
        <span>Góp ý</span>
      </button>

      {/* Feedback Modal */}
      <FeedbackModal
        isOpen={feedbackOpen}
        initialCategory={feedbackInitialCategory}
        onClose={() => setFeedbackOpen(false)}
        contextSnapshot={feedbackContextSnapshot}
        onTrackEvent={(eventName, label) => trackEvent(eventName, 'feedback', label ?? '')}
      />
    </div>
  );
};

export default App;
