import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Mail,
  Send,
  Copy,
  Check,
  Bug,
  Scale,
  Sparkles,
  MessageSquare,
  Star,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
} from 'lucide-react';
import {
  FEEDBACK_CATEGORIES,
  FEEDBACK_EMAIL,
  FeedbackCategory,
  FeedbackContextSnapshot,
  buildFeedbackEmail,
  formatContextBlock,
  getFeedbackCategoryMeta,
} from '../utils/feedbackMail';

interface FeedbackModalProps {
  isOpen: boolean;
  initialCategory?: FeedbackCategory;
  onClose: () => void;
  contextSnapshot: FeedbackContextSnapshot;
  onTrackEvent?: (eventName: string, label?: string) => void;
}

const CATEGORY_ICONS: Record<FeedbackCategory, React.FC<{ className?: string }>> = {
  bug: Bug,
  law_update: Scale,
  feature: Sparkles,
  general: MessageSquare,
};

const RATING_LABELS: Record<number, string> = {
  1: 'Cần cải thiện nhiều',
  2: 'Chưa hài lòng',
  3: 'Bình thường',
  4: 'Hữu ích',
  5: 'Rất hữu ích!',
};

export const FeedbackModal: React.FC<FeedbackModalProps> = ({
  isOpen,
  initialCategory = 'general',
  onClose,
  contextSnapshot,
  onTrackEvent,
}) => {
  const [category, setCategory] = useState<FeedbackCategory>(initialCategory);
  const [subject, setSubject] = useState<string>('');
  const [message, setMessage] = useState<string>('');
  const [senderName, setSenderName] = useState<string>('');
  const [senderContact, setSenderContact] = useState<string>('');
  const [rating, setRating] = useState<number | null>(null);
  const [includeContext, setIncludeContext] = useState<boolean>(true);
  const [showPreview, setShowPreview] = useState<boolean>(false);

  const [validationError, setValidationError] = useState<string>('');
  const [sentNotice, setSentNotice] = useState<'gmail' | 'mailto' | null>(null);
  const [emailCopied, setEmailCopied] = useState<boolean>(false);
  const [contentCopied, setContentCopied] = useState<boolean>(false);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Sync category whenever modal opens with a preset category
  useEffect(() => {
    if (isOpen) {
      setCategory(initialCategory);
      setValidationError('');
      setSentNotice(null);
    }
  }, [isOpen, initialCategory]);

  // Lock body scroll and listen for Escape while open
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const activeCategoryMeta = getFeedbackCategoryMeta(category);

  const builtEmail = useMemo(
    () =>
      buildFeedbackEmail({
        category,
        subject,
        message: message || '(Chưa nhập nội dung)',
        senderName,
        senderContact,
        rating,
        includeContext,
        context: contextSnapshot,
      }),
    [category, subject, message, senderName, senderContact, rating, includeContext, contextSnapshot]
  );

  const contextPreviewText = useMemo(
    () => formatContextBlock(contextSnapshot),
    [contextSnapshot]
  );

  if (!isOpen) return null;

  const validateBeforeSend = (): boolean => {
    if (message.trim().length < 5) {
      setValidationError('Vui lòng nhập nội dung góp ý (tối thiểu 5 ký tự) trước khi gửi.');
      textareaRef.current?.focus();
      return false;
    }
    setValidationError('');
    return true;
  };

  const handleSendViaGmail = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateBeforeSend()) return;

    const emailData = buildFeedbackEmail({
      category,
      subject,
      message,
      senderName,
      senderContact,
      rating,
      includeContext,
      context: contextSnapshot,
    });
    window.open(emailData.gmailUrl, '_blank', 'noopener,noreferrer');
    setSentNotice('gmail');
    onTrackEvent?.('feedback_send_gmail', category);
  };

  const handleSendViaMailto = () => {
    if (!validateBeforeSend()) return;

    const emailData = buildFeedbackEmail({
      category,
      subject,
      message,
      senderName,
      senderContact,
      rating,
      includeContext,
      context: contextSnapshot,
    });
    window.location.href = emailData.mailtoUrl;
    setSentNotice('mailto');
    onTrackEvent?.('feedback_send_mailto', category);
  };

  const handleCopyEmailAddress = async () => {
    try {
      await navigator.clipboard.writeText(FEEDBACK_EMAIL);
      setEmailCopied(true);
      setTimeout(() => setEmailCopied(false), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  const handleCopyFullContent = async () => {
    if (!validateBeforeSend()) return;
    const emailData = buildFeedbackEmail({
      category,
      subject,
      message,
      senderName,
      senderContact,
      rating,
      includeContext,
      context: contextSnapshot,
    });
    try {
      await navigator.clipboard.writeText(emailData.plainTextForCopy);
      setContentCopied(true);
      onTrackEvent?.('feedback_copy_content', category);
      setTimeout(() => setContentCopied(false), 2500);
    } catch {
      // Clipboard blocked
    }
  };

  const handleReset = () => {
    setSubject('');
    setMessage('');
    setRating(null);
    setValidationError('');
    setSentNotice(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="feedback-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white w-full max-w-xl max-h-[92vh] rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-4 text-white flex items-start justify-between gap-3 shrink-0">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="bg-white/20 p-1.5 rounded-lg">
                <Mail className="w-5 h-5 text-white" />
              </div>
              <h2 id="feedback-modal-title" className="text-lg font-extrabold tracking-tight">
                Gửi góp ý &amp; Báo lỗi
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-blue-100">
              <span>Gửi email trực tiếp tới:</span>
              <span className="inline-flex items-center gap-1.5 bg-white/15 px-2.5 py-0.5 rounded-full font-semibold text-white">
                {FEEDBACK_EMAIL}
                <button
                  type="button"
                  onClick={handleCopyEmailAddress}
                  title="Sao chép địa chỉ email"
                  className="hover:text-amber-200 transition-colors cursor-pointer"
                >
                  {emailCopied ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại góp ý"
            className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSendViaGmail} className="p-5 space-y-4 overflow-y-auto flex-1">
          {/* Confirmation Notice after clicking Send */}
          {sentNotice && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-sm text-emerald-900 flex items-start gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div className="space-y-1 flex-1">
                <p className="font-semibold">
                  {sentNotice === 'gmail'
                    ? 'Đã mở Gmail với nội dung điền sẵn!'
                    : 'Đã mở ứng dụng Mail mặc định!'}
                </p>
                <p className="text-xs text-emerald-800">
                  {sentNotice === 'gmail'
                    ? `Vui lòng kiểm tra tab Gmail vừa mở và nhấn nút Gửi (Send) để chuyển mail tới ${FEEDBACK_EMAIL}.`
                    : `Nếu ứng dụng Mail không tự bật, bạn có thể chọn "Mở Gmail để gửi" hoặc "Sao chép nội dung" bên dưới.`}
                </p>
                <button
                  type="button"
                  onClick={handleReset}
                  className="text-xs font-semibold text-emerald-700 hover:text-emerald-900 underline cursor-pointer"
                >
                  Viết góp ý khác
                </button>
              </div>
            </div>
          )}

          {/* Category Selector */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-2">
              Loại góp ý
            </label>
            <div className="grid grid-cols-2 gap-2">
              {FEEDBACK_CATEGORIES.map((item) => {
                const Icon = CATEGORY_ICONS[item.id];
                const isSelected = category === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCategory(item.id)}
                    className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-left text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-blue-50 border-blue-500 text-blue-800 ring-2 ring-blue-100'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isSelected ? 'text-blue-600' : 'text-slate-400'
                      }`}
                    />
                    <span className="truncate">{item.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quick Star Rating */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5">
            <span className="text-xs font-semibold text-slate-600">
              Đánh giá công cụ (không bắt buộc):
            </span>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => {
                const active = rating !== null && star <= rating;
                return (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(rating === star ? null : star)}
                    aria-label={`Đánh giá ${star} sao`}
                    className="p-0.5 transition-transform hover:scale-110 cursor-pointer"
                  >
                    <Star
                      className={`w-5 h-5 ${
                        active
                          ? 'fill-amber-400 text-amber-500'
                          : 'text-slate-300 hover:text-amber-400'
                      }`}
                    />
                  </button>
                );
              })}
              {rating && (
                <span className="ml-1.5 text-xs font-semibold text-amber-700">
                  {RATING_LABELS[rating]}
                </span>
              )}
            </div>
          </div>

          {/* Subject */}
          <div>
            <label
              htmlFor="feedback-subject"
              className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-1.5"
            >
              Tiêu đề ngắn <span className="font-normal normal-case text-slate-400">(không bắt buộc)</span>
            </label>
            <input
              id="feedback-subject"
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder={`Ví dụ: ${
                category === 'bug'
                  ? 'Sai số thuế ở mức lương 50tr có 1 NPT'
                  : category === 'law_update'
                    ? 'Cập nhật thông tư hướng dẫn mới...'
                    : category === 'feature'
                      ? 'Thêm tính năng xuất PDF bảng lương'
                      : 'Cảm ơn tác giả / góp ý giao diện'
              }`}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-slate-900 placeholder:text-slate-400"
            />
          </div>

          {/* Message */}
          <div>
            <label
              htmlFor="feedback-message"
              className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-1.5"
            >
              Nội dung góp ý <span className="text-rose-500">*</span>
            </label>
            <textarea
              ref={textareaRef}
              id="feedback-message"
              rows={4}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                if (validationError && e.target.value.trim().length >= 5) {
                  setValidationError('');
                }
              }}
              placeholder={activeCategoryMeta.placeholder}
              className={`w-full px-3.5 py-2.5 text-sm rounded-xl border focus:outline-none focus:ring-2 text-slate-900 placeholder:text-slate-400 resize-y ${
                validationError
                  ? 'border-rose-400 focus:ring-rose-200 focus:border-rose-500'
                  : 'border-slate-300 focus:ring-blue-500 focus:border-blue-500'
              }`}
            />
            {validationError && (
              <p className="mt-1.5 text-xs text-rose-600 font-medium flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                {validationError}
              </p>
            )}
          </div>

          {/* Optional Sender Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="feedback-name"
                className="block text-xs font-semibold text-slate-600 mb-1"
              >
                Tên của bạn <span className="font-normal text-slate-400">(tùy chọn)</span>
              </label>
              <input
                id="feedback-name"
                type="text"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder="Nguyễn Văn A"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-slate-900 placeholder:text-slate-400"
              />
            </div>
            <div>
              <label
                htmlFor="feedback-contact"
                className="block text-xs font-semibold text-slate-600 mb-1"
              >
                Email / Liên hệ phản hồi <span className="font-normal text-slate-400">(tùy chọn)</span>
              </label>
              <input
                id="feedback-contact"
                type="text"
                value={senderContact}
                onChange={(e) => setSenderContact(e.target.value)}
                placeholder="ban@email.com"
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-slate-900 placeholder:text-slate-400"
              />
            </div>
          </div>

          {/* Attach Current Context Checkbox */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={includeContext}
                onChange={(e) => setIncludeContext(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
              />
              <div className="text-xs">
                <span className="font-semibold text-slate-800">
                  Tự động đính kèm thông số đang tính
                </span>
                <p className="text-slate-500">
                  Giúp tác giả tái hiện đúng trường hợp tính thuế của bạn nhanh hơn.
                </p>
              </div>
            </label>
            {includeContext && (
              <pre className="text-[11px] leading-relaxed text-slate-600 bg-white border border-slate-200 rounded-lg p-2.5 whitespace-pre-wrap font-mono overflow-x-auto">
                {contextPreviewText}
              </pre>
            )}
          </div>

          {/* Collapsible Email Preview */}
          <div>
            <button
              type="button"
              onClick={() => setShowPreview((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-blue-600 transition-colors cursor-pointer"
            >
              {showPreview ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              <span>{showPreview ? 'Ẩn xem trước email' : 'Xem trước nội dung email sẽ gửi'}</span>
            </button>
            {showPreview && (
              <div className="mt-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs space-y-1.5">
                <p className="text-slate-600">
                  <span className="font-bold text-slate-700">Tới:</span> {builtEmail.to}
                </p>
                <p className="text-slate-600">
                  <span className="font-bold text-slate-700">Tiêu đề:</span> {builtEmail.subject}
                </p>
                <pre className="mt-1.5 pt-2 border-t border-slate-200 whitespace-pre-wrap font-sans text-slate-700 leading-relaxed">
                  {builtEmail.body}
                </pre>
              </div>
            )}
          </div>

          {/* Primary & Secondary Action Buttons */}
          <div className="pt-2 border-t border-slate-200 space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-bold text-sm shadow-sm transition-colors cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>Mở Gmail để gửi</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-80" />
              </button>

              <button
                type="button"
                onClick={handleSendViaMailto}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 active:bg-slate-950 text-white font-bold text-sm shadow-sm transition-colors cursor-pointer"
              >
                <Mail className="w-4 h-4" />
                <span>Mở ứng dụng Mail</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleCopyFullContent}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-blue-700 px-2.5 py-1.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                {contentCopied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-700">Đã sao chép toàn bộ nội dung!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Sao chép nội dung để tự gửi mail</span>
                  </>
                )}
              </button>

              <span className="text-[11px] text-slate-400">
                Gửi trực tiếp từ email của bạn, không lưu dữ liệu lên máy chủ.
              </span>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

interface FeedbackBannerProps {
  onOpenFeedback: (category?: FeedbackCategory) => void;
}

export const FeedbackBanner: React.FC<FeedbackBannerProps> = ({ onOpenFeedback }) => {
  return (
    <section
      aria-label="Góp ý và báo lỗi"
      className="mt-8 rounded-2xl bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-700 p-5 sm:p-6 text-white shadow-lg shadow-blue-900/10 border border-blue-500/30"
    >
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider bg-white/15 px-3 py-1 rounded-full text-blue-50">
            <Mail className="w-3.5 h-3.5" />
            <span>Góp ý trực tiếp tới {FEEDBACK_EMAIL}</span>
          </div>
          <h2 className="text-lg sm:text-xl font-extrabold tracking-tight">
            Phát hiện sai số tính thuế, văn bản luật mới hay muốn thêm tính năng?
          </h2>
          <p className="text-xs sm:text-sm text-blue-100 leading-relaxed">
            Mọi góp ý đều được đọc trực tiếp bởi tác giả để cập nhật công cụ chuẩn xác hơn.
            Chọn nhanh chủ đề hoặc bấm nút bên cạnh để mở form gửi email điền sẵn thông số.
          </p>

          <div className="flex flex-wrap gap-2 pt-1">
            {FEEDBACK_CATEGORIES.map((item) => {
              const Icon = CATEGORY_ICONS[item.id];
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onOpenFeedback(item.id)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 border border-white/25 text-white transition-colors cursor-pointer"
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="shrink-0">
          <button
            type="button"
            onClick={() => onOpenFeedback('general')}
            className="w-full lg:w-auto inline-flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-xl bg-white hover:bg-blue-50 text-blue-700 font-extrabold text-sm shadow-md transition-all hover:-translate-y-0.5 cursor-pointer"
          >
            <Mail className="w-4 h-4" />
            <span>Gửi góp ý ngay</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
};
