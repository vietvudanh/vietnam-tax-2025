import React from 'react';
import { History, FileText, ExternalLink } from 'lucide-react';

type ChangeStatus = 'historical' | 'current';

interface LawChange {
  /** Ngày ban hành hoặc thông qua */
  issued: string;
  /** Thời điểm áp dụng thực tế */
  effective: string;
  document: string;
  /** Link toàn văn trên Thư Viện Pháp Luật */
  url: string;
  /** Link trên Cổng thông tin điện tử Chính phủ (vanban.chinhphu.vn) nếu có */
  govUrl?: string;
  title: string;
  status: ChangeStatus;
  highlights: string[];
  /** Mức giảm trừ gia cảnh áp dụng sau văn bản này (bản thân / người phụ thuộc) */
  deduction?: string;
  brackets?: string;
}

// Lịch sử thuế TNCN Việt Nam, xếp theo thời điểm áp dụng (mới nhất trước).
const CHANGES: LawChange[] = [
  {
    issued: '20/11/2026',
    effective: '01/01/2027',
    document: 'Luật số 33/2026/QH16',
    url: 'https://thuvienphapluat.vn/van-ban/Thue-Phi-Le-Phi/Luat-sua-doi-Luat-Thue-thu-nhap-doanh-nghiep-Luat-Thue-su-dung-dat-phi-nong-nghiep-so-33-2026-QH16-737155.aspx',
    govUrl: 'https://phapluat.gov.vn/legal-documents/e543f690-f7af-11f1-b6fe-73a6bfa0d2c2',
    title: 'Sửa đổi, bổ sung Luật Thuế TNDN, Luật Thuế SDĐPNN & Luật Thuế TNCN 109/2025',
    status: 'current',
    highlights: [
      'Nâng ngưỡng doanh thu cho phép cá nhân/hộ kinh doanh tự chọn phương pháp tính thuế TNCN từ 3 tỷ lên 10 tỷ đồng/năm',
      'Bổ sung miễn thuế TNCN với thu nhập từ kinh doanh cung cấp suất ăn cho cơ sở giáo dục, cơ sở khám chữa bệnh',
      'Không làm thay đổi biểu thuế lũy tiến 5 bậc và mức giảm trừ gia cảnh đối với tiền lương, tiền công',
    ],
  },
  {
    issued: '29/10/2026',
    effective: 'Kỳ tính thuế 2026 & 2027',
    document: 'Nghị định 398/2026/NĐ-CP (hướng dẫn NQ 43/2026/QH16)',
    url: 'https://thuvienphapluat.vn/van-ban/Thue-Phi-Le-Phi/Nghi-dinh-398-2026-ND-CP-huong-dan-Nghi-quyet-43-2026-QH16-giam-thue-thu-nhap-ca-nhan-731163.aspx',
    govUrl: 'https://xaydungchinhsach.chinhphu.vn/giam-thue-thu-nhap-ca-nhan-thue-thu-nhap-doanh-nghiep-119261101192523427.htm',
    title: 'Giảm 30% thuế TNCN năm 2026–2027 cho cá nhân kinh doanh',
    status: 'current',
    highlights: [
      'Giảm 30% số thuế TNCN phải nộp trong kỳ tính thuế năm 2026 và 2027 cho cá nhân sản xuất, kinh doanh có doanh thu năm không quá 10 tỷ đồng',
      'Lưu ý quan trọng: Chính sách giảm 30% này KHÔNG áp dụng cho thu nhập từ tiền lương, tiền công',
    ],
  },
  {
    issued: '30/6/2026',
    effective: '01/7/2026 (tiền lương áp dụng kỳ thuế 2026)',
    document: 'Nghị định 253/2026/NĐ-CP',
    url: 'https://thuvienphapluat.vn/van-ban/Thue-Phi-Le-Phi/Nghi-dinh-253-2026-ND-CP-huong-dan-Luat-Thue-thu-nhap-ca-nhan-699193.aspx',
    govUrl: 'https://vanban.chinhphu.vn/?classid=1&docid=218684&pageid=27160',
    title: 'Hướng dẫn chi tiết Luật Thuế TNCN 2025',
    status: 'current',
    highlights: [
      'Miễn thuế toàn bộ tiền lương làm thêm giờ, làm ban đêm & ngày chưa nghỉ phép trong giới hạn BLLĐ (Điều 26); phần vượt giới hạn vẫn chịu thuế',
      'Nâng trần miễn thuế tiền ăn giữa ca, ăn trưa lên 1,2 triệu đồng/người/tháng từ 01/07/2026 (điểm g khoản 2 Điều 8 & Điều 69)',
      'Nâng mức giảm trừ đóng quỹ hưu trí bổ sung, BH hưu trí tự nguyện, BH nhân thọ từ 1 triệu lên 3 triệu đồng/tháng (điểm a khoản 2 Điều 46)',
      'Bổ sung giảm trừ chi phí y tế tối đa 23 triệu/năm và giáo dục - đào tạo tối đa 24 triệu/năm (Điều 49) — bắt buộc tự quyết toán trực tiếp (Khoản 3 Điều 51)',
      'Nâng ngưỡng khấu trừ 10% thu nhập vãng lai từ 2 triệu lên 5 triệu đồng/lần (Điều 50)',
      'Thu nhập vãng lai bình quân dưới 15 triệu đồng/tháng không phải quyết toán (Điều 51)',
      'Bổ sung quy định xác định thu nhập chịu thuế với cổ phiếu thưởng / mua ưu đãi ESOP (Điều 8)',
    ],
  },
  {
    issued: '30/6/2026',
    effective: '01/7/2026',
    document: 'Thông tư 87/2026/TT-BTC',
    url: 'https://thuvienphapluat.vn/van-ban/Thue-Phi-Le-Phi/Thong-tu-87-2026-TT-BTC-huong-dan-Luat-Thue-thu-nhap-ca-nhan-Nghi-dinh-253-2026-ND-CP-713265.aspx',
    govUrl: 'https://vanban.chinhphu.vn/?docid=218772&pageid=27160',
    title: 'Ngưỡng thu nhập & hồ sơ xác định người phụ thuộc',
    status: 'current',
    highlights: [
      'Nâng mức thu nhập bình quân tháng của người phụ thuộc từ 1 triệu lên 3 triệu đồng/tháng',
      'Hướng dẫn hồ sơ chứng minh người phụ thuộc và trách nhiệm kê khai của người nộp thuế',
    ],
  },
  {
    issued: '24/4/2026',
    effective: '01/01/2026',
    document: 'Luật số 09/2026/QH16',
    url: 'https://luatvietnam.vn/thue/luat-thue-sua-doi-2026-so-09-2026-qh16-434729-d1.html',
    govUrl: 'https://phapluat.gov.vn/legal-documents/6dbee1e0-6e19-11f1-91ec-bfa56133551d',
    title: 'Sửa đổi một số điều của Luật Thuế TNCN 109/2025/QH15 & các luật thuế',
    status: 'current',
    highlights: [
      'Sửa đổi khoản 1 Điều 7 Luật Thuế TNCN 109/2025 về ngưỡng doanh thu không phải nộp thuế TNCN của cá nhân sản xuất, kinh doanh theo quy định Chính phủ',
    ],
  },
  {
    issued: '10/12/2025',
    effective: '01/7/2026 (thu nhập tiền lương áp dụng từ kỳ tính thuế 2026)',
    document: 'Luật Thuế thu nhập cá nhân 2025 (Luật 109/2025/QH15)',
    url: 'https://thuvienphapluat.vn/van-ban/Thue-Phi-Le-Phi/Luat-Thue-thu-nhap-ca-nhan-2025-so-109-2025-QH15-665870.aspx',
    govUrl: 'https://vanban.chinhphu.vn/?classid=1&docid=216495&pageid=27160&typegroupid=1',
    title: 'Luật Thuế TNCN mới thay thế Luật 2007',
    status: 'current',
    highlights: [
      'Biểu thuế lũy tiến giảm từ 7 bậc xuống 5 bậc: 5%, 10%, 20%, 30%, 35%',
      'Nâng ngưỡng chịu thuế suất 35% từ 80 triệu lên 100 triệu đồng/tháng',
      'Nâng ngưỡng tính thuế với trúng thưởng, bản quyền, nhượng quyền, thừa kế, quà tặng từ 10 lên 20 triệu đồng',
      'Bổ sung thu nhập chịu thuế mới: tài sản số, tín chỉ các-bon, biển số xe trúng đấu giá',
      'Mở rộng danh mục miễn thuế lên 24 khoản (nhân lực công nghệ cao, trái phiếu xanh, chứng chỉ quỹ mở nắm giữ trên 2 năm...)',
    ],
    brackets: '5 bậc (5% - 35%)',
  },
  {
    issued: '2025',
    effective: 'Kỳ tính thuế năm 2026',
    document: 'Nghị quyết 110/2025/UBTVQH15',
    url: 'https://thuvienphapluat.vn/van-ban/Thue-Phi-Le-Phi/Nghi-quyet-110-2025-UBTVQH15-muc-giam-tru-gia-canh-thue-thu-nhap-ca-nhan-665865.aspx',
    title: 'Nâng mức giảm trừ gia cảnh',
    status: 'current',
    highlights: [
      'Giảm trừ bản thân: 11 triệu → 15,5 triệu đồng/tháng (186 triệu đồng/năm)',
      'Giảm trừ người phụ thuộc: 4,4 triệu → 6,2 triệu đồng/tháng (74,4 triệu đồng/năm)',
    ],
    deduction: '15,5tr / 6,2tr',
  },
  {
    issued: '2/6/2020',
    effective: 'Kỳ tính thuế năm 2020',
    document: 'Nghị quyết 954/2020/UBTVQH14',
    url: 'https://thuvienphapluat.vn/van-ban/Thue-Phi-Le-Phi/Nghi-quyet-954-2020-UBTVQH14-dieu-chinh-muc-giam-tru-gia-canh-cua-thue-thu-nhap-ca-nhan-444106.aspx',
    title: 'Nâng mức giảm trừ gia cảnh',
    status: 'historical',
    highlights: [
      'Giảm trừ bản thân: 9 triệu → 11 triệu đồng/tháng',
      'Giảm trừ người phụ thuộc: 3,6 triệu → 4,4 triệu đồng/tháng',
    ],
    deduction: '11tr / 4,4tr',
  },
  {
    issued: '26/11/2014',
    effective: '1/1/2015',
    document: 'Luật 71/2014/QH13',
    url: 'https://thuvienphapluat.vn/van-ban/Thue-Phi-Le-Phi/Luat-sua-doi-cac-Luat-ve-thue-2014-259208.aspx',
    title: 'Sửa đổi, bổ sung một số điều của các luật về thuế',
    status: 'historical',
    highlights: [
      'Cá nhân kinh doanh nộp thuế theo tỷ lệ % trên doanh thu, bỏ cách tính theo thu nhập thuần',
      'Bổ sung miễn thuế với thu nhập từ tiền lương của thuyền viên Việt Nam làm cho hãng tàu nước ngoài',
    ],
  },
  {
    issued: '15/8/2013',
    effective: '1/10/2013',
    document: 'Thông tư 111/2013/TT-BTC',
    url: 'https://thuvienphapluat.vn/van-ban/Thue-Phi-Le-Phi/Thong-tu-111-2013-TT-BTC-Huong-dan-Luat-thue-thu-nhap-ca-nhan-va-Nghi-dinh-65-2013-ND-CP-205356.aspx',
    title: 'Hướng dẫn thi hành Luật Thuế TNCN 2007',
    status: 'historical',
    highlights: [
      'Hướng dẫn chi tiết cách xác định thu nhập chịu thuế, giảm trừ và khấu trừ thuế (được thay thế bởi NĐ 253/2026 & TT 87/2026)',
      'Khấu trừ 10% với thu nhập vãng lai từ 2 triệu đồng/lần (điểm i khoản 1 Điều 25)',
    ],
  },
  {
    issued: '22/11/2012',
    effective: '1/7/2013',
    document: 'Luật 26/2012/QH13',
    url: 'https://thuvienphapluat.vn/van-ban/Thue-Phi-Le-Phi/Luat-thue-thu-nhap-ca-nhan-sua-doi-2012-26-2012-QH13-152719.aspx',
    title: 'Sửa đổi, bổ sung Luật Thuế TNCN',
    status: 'historical',
    highlights: [
      'Giảm trừ bản thân: 4 triệu → 9 triệu đồng/tháng',
      'Giảm trừ người phụ thuộc: 1,6 triệu → 3,6 triệu đồng/tháng',
      'Bổ sung cơ chế điều chỉnh giảm trừ khi CPI biến động trên 20%',
    ],
    deduction: '9tr / 3,6tr',
  },
  {
    issued: '21/11/2007',
    effective: '1/1/2009',
    document: 'Luật Thuế thu nhập cá nhân 2007 (Luật 04/2007/QH12)',
    url: 'https://thuvienphapluat.vn/van-ban/Thue-Phi-Le-Phi/Luat-thue-thu-nhap-ca-nhan-2007-04-2007-QH12-59652.aspx',
    title: 'Luật Thuế TNCN đầu tiên của Việt Nam',
    status: 'historical',
    highlights: [
      'Thay thế Pháp lệnh thuế thu nhập đối với người có thu nhập cao',
      'Biểu thuế lũy tiến từng phần 7 bậc: 5%, 10%, 15%, 20%, 25%, 30%, 35%',
      'Giảm trừ bản thân 4 triệu đồng/tháng, người phụ thuộc 1,6 triệu đồng/tháng',
    ],
    deduction: '4tr / 1,6tr',
    brackets: '7 bậc (5% - 35%)',
  },
];

// Các văn bản liên quan về bảo hiểm xã hội, tiền lương tối thiểu, quản lý thuế.
const RELATED: { document: string; url: string; note: string }[] = [
  {
    document: 'Nghị định 424/2026/NĐ-CP (hiệu lực 01/02/2027 – 31/12/2027)',
    url: 'https://thuvienphapluat.vn/van-ban/Bao-hiem/Nghi-dinh-424-2026-ND-CP-muc-dong-bao-hiem-xa-hoi-bat-buoc-vao-Quy-bao-hiem-tai-nan-lao-dong-704104.aspx',
    note: 'Ban hành 27/11/2026. Giảm mức đóng của người sử dụng lao động vào Quỹ BHTNLĐ-BNN từ 0,5% xuống 0,3% (mặc định) và 0% cho doanh nghiệp thành lập mới từ hộ kinh doanh/HTX đủ điều kiện.',
  },
  {
    document: 'Nghị định 399/2026/NĐ-CP (hiệu lực 01/01/2027)',
    url: 'https://xaydungchinhsach.chinhphu.vn/tu-01-01-2027-luong-toi-thieu-vung-tang-muc-dong-bhxh-bhyt-bhtn-thay-doi-the-nao-11926122517354808.htm',
    note: 'Ban hành 02/11/2026, thay thế NĐ 293/2025/NĐ-CP. Lương tối thiểu tháng: Vùng I 5.700.000 ₫ (27.400 ₫/giờ), Vùng II 5.080.000 ₫ (24.400 ₫/giờ), Vùng III 4.450.000 ₫ (21.400 ₫/giờ), Vùng IV 4.040.000 ₫ (19.400 ₫/giờ). Trần đóng BHTN (20×) tăng lên 114 / 101,6 / 89 / 80,8 triệu ₫/tháng.',
  },
  {
    document: 'Nghị định 161/2026/NĐ-CP (hiệu lực 01/07/2026 & năm 2027)',
    url: 'https://xaydungchinhsach.chinhphu.vn/toan-van-nghi-dinh-161-2026-nd-cp-quy-dinh-muc-luong-co-so-va-che-do-tien-thuong-119260517103309025.htm',
    note: 'Ban hành 15/05/2026. Nâng mức lương cơ sở (đồng thời là mức tham chiếu đóng BHXH/BHYT theo Điều 5 NĐ 158/2025/NĐ-CP) từ 2.340.000 ₫ lên 2.530.000 ₫/tháng → trần đóng BHXH/BHYT (20×) tăng từ 46,8 triệu lên 50,6 triệu ₫/tháng.',
  },
  {
    document: 'Luật Quản lý thuế 2025 (Luật 108/2025/QH15) & NĐ 252/2026/NĐ-CP',
    url: 'https://thuvienphapluat.vn/van-ban/Thue-Phi-Le-Phi/Luat-Quan-ly-thue-2025-so-108-2025-QH15-675268.aspx',
    note: 'Hiệu lực từ 01/07/2026, thay thế Luật Quản lý thuế 38/2019/QH14. Tiếp tục giữ mức tính tiền chậm nộp tiền thuế là 0,03%/ngày.',
  },
  {
    document: 'Nghị định 293/2025/NĐ-CP (đã thay thế)',
    url: 'https://thuvienphapluat.vn/van-ban/Lao-dong-Tien-luong/Nghi-dinh-293-2025-ND-CP-quy-dinh-muc-luong-toi-thieu-lao-dong-lam-viec-theo-hop-dong-lao-dong-665866.aspx',
    note: 'Mức lương tối thiểu vùng áp dụng năm 2026 (01/01/2026 – 31/12/2026), đã được thay thế bởi NĐ 399/2026/NĐ-CP từ 01/01/2027.',
  },
];

const STATUS_LABEL: Record<ChangeStatus, { text: string; className: string }> = {
  current: { text: 'Đang áp dụng', className: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
  historical: { text: 'Đã thay thế', className: 'bg-slate-100 text-slate-500 border-slate-200' },
};

export const LawChangelog: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-6">
        <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <History className="w-6 h-6 text-blue-600" />
          Lịch sử thay đổi luật thuế TNCN &amp; BHXH (2007 – 2027)
        </h2>
        <p className="text-sm text-slate-500 mt-2">
          Toàn bộ các mốc thay đổi chính của thuế thu nhập cá nhân và bảo hiểm bắt buộc Việt Nam từ năm 2007
          đến các văn bản mới nhất hiệu lực <strong>01/01/2027</strong> và <strong>01/02/2027</strong>.
        </p>
      </div>

      <ol className="relative border-l-2 border-slate-200 ml-3 space-y-6">
        {CHANGES.map((change) => {
          const status = STATUS_LABEL[change.status];
          return (
            <li key={change.document} className="ml-6">
              <span
                className={`absolute -left-[9px] flex h-4 w-4 items-center justify-center rounded-full border-2 border-white ${
                  change.status === 'current' ? 'bg-emerald-500' : 'bg-slate-300'
                }`}
              />
              <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-5">
                <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <FileText className="w-3.5 h-3.5" />
                      <span>Ban hành {change.issued}</span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900 mt-1 flex flex-wrap items-center gap-2">
                      <a
                        href={change.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-blue-700 hover:underline inline-flex items-center gap-1.5"
                      >
                        {change.document}
                        <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                      </a>
                      {change.govUrl && (
                        <a
                          href={change.govUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-medium bg-blue-50 text-blue-700 hover:bg-blue-100 px-2 py-0.5 rounded border border-blue-200 inline-flex items-center gap-1"
                        >
                          <span>Cổng TTĐT Chính phủ</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </h3>
                    <p className="text-sm text-slate-600">{change.title}</p>
                  </div>
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${status.className}`}>
                    {status.text}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2 text-xs mb-3">
                  <span className="bg-blue-50 text-blue-700 px-2.5 py-1 rounded-full border border-blue-100">
                    Áp dụng: {change.effective}
                  </span>
                  {change.deduction && (
                    <span className="bg-green-50 text-green-700 px-2.5 py-1 rounded-full border border-green-100">
                      Giảm trừ: {change.deduction}
                    </span>
                  )}
                  {change.brackets && (
                    <span className="bg-orange-50 text-orange-700 px-2.5 py-1 rounded-full border border-orange-100">
                      Biểu thuế: {change.brackets}
                    </span>
                  )}
                </div>

                <ul className="space-y-1.5 text-sm text-slate-700">
                  {change.highlights.map((item) => (
                    <li key={item} className="flex gap-2">
                      <span className="text-slate-300 mt-0.5">•</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </li>
          );
        })}
      </ol>

      <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-6">
        <h3 className="font-bold text-slate-900 mb-1">Văn bản liên quan (BHXH, Lương tối thiểu, Quản lý thuế)</h3>
        <p className="text-sm text-slate-500 mb-4">
          Ảnh hưởng trực tiếp đến trần đóng bảo hiểm, chi phí doanh nghiệp và cách tính chậm nộp thuế.
        </p>
        <ul className="space-y-3 text-sm">
          {RELATED.map((item) => (
            <li key={item.document} className="border-l-2 border-blue-200 pl-3">
              <div className="font-semibold text-slate-800">
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-blue-700 hover:underline inline-flex items-center gap-1.5"
                >
                  {item.document}
                  <ExternalLink className="w-3 h-3 text-slate-400" />
                </a>
              </div>
              <div className="text-slate-600 text-xs sm:text-sm mt-0.5">{item.note}</div>
            </li>
          ))}
        </ul>
      </div>

      <div className="bg-amber-50 border border-amber-100 rounded-xl p-4">
        <p className="text-xs text-amber-800">
          <strong>Lưu ý:</strong> Nội dung tổng hợp mang tính tham khảo (rà soát lần cuối 01/01/2027). Vui lòng đối chiếu toàn văn trên{' '}
          <a
            href="https://vanban.chinhphu.vn/"
            target="_blank"
            rel="noopener noreferrer"
            className="underline inline-flex items-center gap-1"
          >
            Cổng TTĐT Chính phủ
            <ExternalLink className="w-3 h-3" />
          </a>{' '}
          hoặc{' '}
          <a
            href="https://thuvienphapluat.vn/"
            target="_blank"
            rel="noopener noreferrer"
            className="underline inline-flex items-center gap-1"
          >
            Thư Viện Pháp Luật
            <ExternalLink className="w-3 h-3" />
          </a>{' '}
          trước khi áp dụng.
        </p>
      </div>
    </div>
  );
};
