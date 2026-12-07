import type { Locale } from '../types/legal';
import { BuildingIcon, LockIcon, VeritasCrestIcon } from './Icons';

const HCMC_CHAMBERS_ADDRESS =
  'Level 28, Deutsches Haus, 33 Le Duan, District 1, Ho Chi Minh City';

interface FooterProps {
  locale: Locale;
}

export function Footer({ locale }: FooterProps) {
  return (
    <footer className="no-print border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="md:col-span-5">
            <div className="flex items-center gap-2.5">
              <VeritasCrestIcon className="h-9 w-9 text-[#b88940]" />
              <div>
                <div className="font-editorial text-xl font-bold tracking-[0.16em] text-[var(--ink-primary)]">
                  VERITAS
                </div>
                <div className="text-[10px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
                  Corporate Law &amp; Contract Studio
                </div>
              </div>
            </div>
            <p className="mt-4 max-w-md text-xs leading-relaxed text-[var(--ink-secondary)]">
              {locale === 'vi'
                ? 'Hãng luật doanh nghiệp chuyên sâu về M&A, công nghệ, sở hữu trí tuệ, thuế xuyên biên giới và trọng tài thương mại VIAC/SIAC. Mọi mẫu hợp đồng tạo từ Contract Studio chỉ phục vụ soạn thảo khởi đầu và cần luật sư thành viên ký xác nhận trước khi giao kết.'
                : 'Boutique corporate law chambers advising boards, founders, and cross-border investors across M&A, technology IP, Decree 13 data privacy, and VIAC/SIAC arbitration. Drafts generated in Contract Studio serve preliminary redline preparation prior to partner sign-off.'}
            </p>
            <div className="mt-4 inline-flex items-center gap-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[11px] text-[var(--ink-muted)]">
              <LockIcon className="h-3.5 w-3.5 text-[#15803d]" />
              <span>
                {locale === 'vi'
                  ? '100% Xử lý cục bộ · Không truyền dữ liệu hợp đồng ra máy chủ ngoài'
                  : '100% Local Browser Processing · Zero External Contract Data Telemetry'}
              </span>
            </div>
          </div>

          <div className="md:col-span-4">
            <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#b88940]">
              <BuildingIcon className="h-3.5 w-3.5" />
              <span>{locale === 'vi' ? 'Văn Phòng Đại Diện' : 'Chambers & Desks'}</span>
            </h3>
            <ul className="mt-3 space-y-2.5 text-xs text-[var(--ink-secondary)]">
              <li>
                <div className="font-semibold text-[var(--ink-primary)]">
                  {locale === 'vi' ? 'Trụ Sở TP. Hồ Chí Minh' : 'Ho Chi Minh City Chambers'}
                </div>
                <div>{HCMC_CHAMBERS_ADDRESS}</div>
              </li>
              <li>
                <div className="font-semibold text-[var(--ink-primary)]">
                  {locale === 'vi' ? 'Bàn Đại Diện Singapore' : 'Singapore Representative Desk'}
                </div>
                <div>Level 39, Marina Bay Financial Centre Tower 2, Singapore 018983</div>
              </li>
              <li className="font-mono-legal text-[11px] text-[var(--ink-muted)]">
                counsel@veritas-chambers.vn · +84 28 3829 8840
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#b88940]">
              {locale === 'vi' ? 'Điều Hướng Nhanh' : 'Studio Navigation'}
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-[var(--ink-secondary)]">
              <li>
                <a href="#contract-studio" className="hover:text-[#b88940]">
                  {locale === 'vi' ? 'Trình Soạn Thảo Hợp Đồng Song Ngữ' : 'Bilingual Contract Studio'}
                </a>
              </li>
              <li>
                <a href="#redline-studio" className="hover:text-[#b88940]">
                  {locale === 'vi' ? 'Đối Chiếu Redline & Nghị Định 13' : 'Contract Redline Diff & Decree 13'}
                </a>
              </li>
              <li>
                <a href="#cap-table-studio" className="hover:text-[#b88940]">
                  {locale === 'vi'
                    ? 'Mô Phỏng Cap-Table M&A & Thác Thanh Khoản'
                    : 'M&A Cap-Table & Liquidation Waterfall'}
                </a>
              </li>
              <li>
                <a href="#practice-retainer" className="hover:text-[#b88940]">
                  {locale === 'vi' ? 'Dự Toán Phí & Gói Pháp Chế' : 'Corporate Retainer Estimator'}
                </a>
              </li>
              <li>
                <a href="#partners" className="hover:text-[#b88940]">
                  {locale === 'vi' ? 'Danh Bạ Luật Sư Thành Viên' : 'Senior Partner Directory'}
                </a>
              </li>
              <li>
                <a href="#consultation" className="hover:text-[#b88940]">
                  {locale === 'vi' ? 'Khóa Lịch Tư Vấn Bảo Mật & VietQR' : 'Confidential Slot Locker & VietQR'}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-[var(--border-subtle)] pt-6 text-[11px] text-[var(--ink-muted)] sm:flex-row sm:items-center">
          <div>
            &copy; 2026 Veritas Corporate Law &amp; Contract Studio.{' '}
            {locale === 'vi' ? 'Bảo lưu mọi quyền pháp lý.' : 'All rights reserved.'}
          </div>
          <div className="font-mono-legal">
            Engineered by{' '}
            <a
              href="https://github.com/tvt987"
              target="_blank"
              rel="noreferrer"
              className="text-[#b88940] hover:underline"
            >
              TVT Studio (Truong Van Tinh)
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
