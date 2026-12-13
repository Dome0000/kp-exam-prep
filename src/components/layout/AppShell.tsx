import { useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  BookOpen,
  ClipboardCheck,
  GraduationCap,
  Home,
  Moon,
  PenTool,
  RotateCcw,
  Settings,
  Sun,
  Type,
} from 'lucide-react';
import { useAppStore, type FontSizePreference } from '@/store/useAppStore';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { ProfileSummaryBadge } from '@/components/profile/ProfileSummaryBadge';

const desktopNavItems = [
  { to: '/dashboard', label: 'หน้าหลัก', icon: Home },
  { to: '/learn', label: 'บทเรียน', icon: BookOpen },
  { to: '/practice', label: 'ฝึกทำโจทย์', icon: PenTool },
  { to: '/mock', label: 'จำลองสอบ', icon: ClipboardCheck },
  { to: '/review', label: 'ทบทวน', icon: RotateCcw },
  { to: '/settings', label: 'ตั้งค่า', icon: Settings },
];

const mobileNavItems = [
  { to: '/dashboard', label: 'หน้าหลัก', icon: Home },
  { to: '/learn', label: 'บทเรียน', icon: BookOpen },
  { to: '/practice', label: 'ฝึกโจทย์', icon: PenTool },
  { to: '/mock', label: 'จำลองสอบ', icon: ClipboardCheck },
  { to: '/review', label: 'ทบทวน', icon: RotateCcw },
];

const nextFontSize: Record<FontSizePreference, FontSizePreference> = {
  normal: 'large',
  large: 'xlarge',
  xlarge: 'normal',
};

const fontSizeLabel: Record<FontSizePreference, string> = {
  normal: 'ปกติ',
  large: 'ใหญ่',
  xlarge: 'ใหญ่มาก',
};

export function AppShell() {
  const location = useLocation();
  const theme = useAppStore((s) => s.theme);
  const setTheme = useAppStore((s) => s.setTheme);
  const fontSize = useAppStore((s) => s.fontSize);
  const setFontSize = useAppStore((s) => s.setFontSize);

  // Distraction-free focus mode during live mock exam sessions
  const isFocusMode = location.pathname.startsWith('/mock/run/');

  useEffect(() => {
    const root = document.documentElement;
    const prefersDark =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches;
    const isDark = theme === 'dark' || (theme === 'system' && prefersDark);
    root.classList.toggle('dark', isDark);
  }, [theme]);

  useEffect(() => {
    document.documentElement.dataset.fontSize = fontSize;
  }, [fontSize]);

  const isDarkActive = theme === 'dark';

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        ข้ามไปยังเนื้อหาหลัก
      </a>

      {!isFocusMode && (
        <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur">
          <div className="container flex h-16 items-center justify-between gap-3">
            <Link to="/dashboard" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
                <GraduationCap className="h-5 w-5 text-accent" aria-hidden="true" />
              </div>
              <div className="leading-tight">
                <div className="text-base font-bold tracking-tight text-foreground">
                  พร้อมสอบ ก.พ.
                </div>
                <div className="hidden text-[11px] text-muted-foreground sm:block">
                  ระบบติวและ Mock Exam สอบ ก.พ.
                </div>
              </div>
            </Link>

            <nav aria-label="เมนูหลัก" className="hidden items-center gap-1 lg:flex">
              {desktopNavItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      cn(
                        'inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-primary text-primary-foreground'
                          : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
                      )
                    }
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>

            <div className="flex items-center gap-1.5">
              <ProfileSummaryBadge className="hidden sm:inline-flex" />

              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setFontSize(nextFontSize[fontSize])}
                aria-label={`ปรับขนาดตัวอักษร ปัจจุบัน${fontSizeLabel[fontSize]}`}
                title={`ขนาดตัวอักษร: ${fontSizeLabel[fontSize]}`}
                className="gap-1.5"
              >
                <Type className="h-4 w-4" aria-hidden="true" />
                <span className="text-xs">{fontSizeLabel[fontSize]}</span>
              </Button>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setTheme(isDarkActive ? 'light' : 'dark')}
                aria-label={isDarkActive ? 'เปลี่ยนเป็นโหมดสว่าง' : 'เปลี่ยนเป็นโหมดมืด'}
                title={isDarkActive ? 'โหมดสว่าง' : 'โหมดมืด'}
              >
                {isDarkActive ? (
                  <Sun className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Moon className="h-4 w-4" aria-hidden="true" />
                )}
              </Button>

              <Button asChild variant="ghost" size="icon" className="lg:hidden">
                <Link to="/settings" aria-label="การตั้งค่า">
                  <Settings className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </div>
        </header>
      )}

      <main
        id="main-content"
        className={cn(
          'container flex-1 py-6',
          isFocusMode ? 'pb-10' : 'pb-24 lg:pb-10',
        )}
      >
        <Outlet />
      </main>

      {!isFocusMode && (
        <nav
          aria-label="เมนูนำทางด้านล่าง"
          className="fixed bottom-0 left-0 right-0 z-40 border-t border-border bg-card/95 backdrop-blur lg:hidden"
        >
          <div className="grid grid-cols-5">
            {mobileNavItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    cn(
                      'flex min-h-[58px] flex-col items-center justify-center gap-1 px-1 py-2 text-[11px] font-medium transition-colors',
                      isActive ? 'text-primary' : 'text-muted-foreground',
                    )
                  }
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
