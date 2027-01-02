import { ComparisonResult, NetGrossMode, PolicyPeriod, Region } from '../types';
import { formatCurrency, POLICY_PERIODS } from './taxCalculator';

export const FEEDBACK_EMAIL = 'vietvudanh@gmail.com';

export type FeedbackCategory = 'bug' | 'law_update' | 'feature' | 'general';

export interface FeedbackCategoryMeta {
  id: FeedbackCategory;
  label: string;
  shortLabel: string;
  subjectTag: string;
  placeholder: string;
}

export const FEEDBACK_CATEGORIES: FeedbackCategoryMeta[] = [
  {
    id: 'bug',
    label: 'Báo lỗi tính toán / Giao diện',
    shortLabel: 'Báo lỗi',
    subjectTag: 'Báo lỗi',
    placeholder:
      'Mô tả chi tiết lỗi bạn gặp phải (ví dụ: mức lương, số người phụ thuộc, số thuế kỳ vọng và số hiển thị)...',
  },
  {
    id: 'law_update',
    label: 'Cập nhật luật / Nghị định mới',
    shortLabel: 'Cập nhật luật',
    subjectTag: 'Cập nhật luật',
    placeholder:
      'Chia sẻ số hiệu văn bản, thông tư hoặc quy định mới cần bổ sung/điều chỉnh...',
  },
  {
    id: 'feature',
    label: 'Đề xuất tính năng mới',
    shortLabel: 'Đề xuất tính năng',
    subjectTag: 'Đề xuất tính năng',
    placeholder:
      'Bạn muốn công cụ có thêm tính năng hoặc tình huống tính thuế nào?',
  },
  {
    id: 'general',
    label: 'Góp ý chung / Khen ngợi',
    shortLabel: 'Góp ý chung',
    subjectTag: 'Góp ý',
    placeholder:
      'Chia sẻ trải nghiệm sử dụng hoặc bất kỳ góp ý nào dành cho tác giả...',
  },
];

export interface FeedbackContextSnapshot {
  activeTabLabel: string;
  policyPeriod: PolicyPeriod;
  mode?: NetGrossMode;
  amount?: number;
  dependents?: number;
  region?: Region;
  result?: ComparisonResult | null;
  pageUrl?: string;
}

export interface FeedbackFormPayload {
  category: FeedbackCategory;
  subject: string;
  message: string;
  senderName?: string;
  senderContact?: string;
  rating?: number | null;
  includeContext: boolean;
  context?: FeedbackContextSnapshot;
}

export interface BuiltFeedbackEmail {
  to: string;
  subject: string;
  body: string;
  mailtoUrl: string;
  gmailUrl: string;
  plainTextForCopy: string;
}

export function getFeedbackCategoryMeta(category: FeedbackCategory): FeedbackCategoryMeta {
  return FEEDBACK_CATEGORIES.find((c) => c.id === category) ?? FEEDBACK_CATEGORIES[3];
}

export function formatContextBlock(context: FeedbackContextSnapshot): string {
  const lines: string[] = [];
  const policy = POLICY_PERIODS[context.policyPeriod];
  lines.push(`- Tab đang xem: ${context.activeTabLabel}`);
  lines.push(`- Kỳ áp dụng: ${policy.label} (Lương cơ sở/tham chiếu: ${formatCurrency(policy.baseSalary)})`);

  if (typeof context.amount === 'number' && context.mode) {
    const modeLabel = context.mode === 'grossToNet' ? 'Gross -> Net' : 'Net -> Gross';
    lines.push(`- Chế độ: ${modeLabel} | Số tiền nhập: ${formatCurrency(context.amount)}`);
  }
  if (typeof context.dependents === 'number' && context.region) {
    lines.push(`- Vùng lương: Vùng ${context.region} | Người phụ thuộc: ${context.dependents}`);
  }
  if (context.result) {
    const cur = context.result.newReg;
    lines.push(
      `- Kết quả hiện hành: Gross ${formatCurrency(cur.grossIncome)} | BH ${formatCurrency(cur.insurance)} | Thuế TNCN ${formatCurrency(cur.taxAmount)} | Net ${formatCurrency(cur.netIncome)}`
    );
  }
  if (context.pageUrl) {
    lines.push(`- Trang: ${context.pageUrl}`);
  }

  return lines.join('\n');
}

export function buildMailtoUrl(to: string, subject: string, body: string): string {
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function buildGmailComposeUrl(to: string, subject: string, body: string): string {
  const params = new URLSearchParams({
    view: 'cm',
    fs: '1',
    to,
    su: subject,
    body,
  });
  return `https://mail.google.com/mail/?${params.toString()}`;
}

export function buildFeedbackEmail(payload: FeedbackFormPayload): BuiltFeedbackEmail {
  const meta = getFeedbackCategoryMeta(payload.category);
  const trimmedSubject = payload.subject.trim();
  const subject = trimmedSubject
    ? `[Thuế TNCN 2027 - ${meta.subjectTag}] ${trimmedSubject}`
    : `[Thuế TNCN 2027 - ${meta.subjectTag}] Góp ý từ người dùng`;

  const sections: string[] = [];

  sections.push(`Loại góp ý: ${meta.label}`);

  if (payload.rating && payload.rating >= 1 && payload.rating <= 5) {
    sections.push(`Đánh giá: ${'★'.repeat(payload.rating)}${'☆'.repeat(5 - payload.rating)} (${payload.rating}/5)`);
  }

  const trimmedName = payload.senderName?.trim();
  const trimmedContact = payload.senderContact?.trim();
  if (trimmedName || trimmedContact) {
    const senderParts: string[] = [];
    if (trimmedName) senderParts.push(trimmedName);
    if (trimmedContact) senderParts.push(trimmedContact);
    sections.push(`Người gửi: ${senderParts.join(' — ')}`);
  }

  sections.push('');
  sections.push('Nội dung góp ý:');
  sections.push(payload.message.trim());

  if (payload.includeContext && payload.context) {
    sections.push('');
    sections.push('--- Thông số đang tính (tự động đính kèm) ---');
    sections.push(formatContextBlock(payload.context));
  }

  const body = sections.join('\n');
  const mailtoUrl = buildMailtoUrl(FEEDBACK_EMAIL, subject, body);
  const gmailUrl = buildGmailComposeUrl(FEEDBACK_EMAIL, subject, body);
  const plainTextForCopy = `Người nhận: ${FEEDBACK_EMAIL}\nTiêu đề: ${subject}\n\n${body}`;

  return {
    to: FEEDBACK_EMAIL,
    subject,
    body,
    mailtoUrl,
    gmailUrl,
    plainTextForCopy,
  };
}
