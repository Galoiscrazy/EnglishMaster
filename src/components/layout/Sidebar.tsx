'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard,
  ClipboardCheck,
  BookOpen,
  Globe2,
  MessageCircle,
  BarChart3,
  Compass,
} from 'lucide-react';

const navItems = [
  {
    href: '/',
    icon: LayoutDashboard,
    label: '仪表盘',
    labelEn: 'Dashboard',
  },
  {
    href: '/assessment',
    icon: ClipboardCheck,
    label: '水平测评',
    labelEn: 'Assessment',
  },
  {
    href: '/learn',
    icon: BookOpen,
    label: '每日学习',
    labelEn: 'Learn',
  },
  {
    href: '/learn/culture',
    icon: Globe2,
    label: '文化浸润',
    labelEn: 'Culture',
  },
  {
    href: '/chat',
    icon: MessageCircle,
    label: 'AI 对话',
    labelEn: 'Chat',
  },
  {
    href: '/explore',
    icon: Compass,
    label: '探索',
    labelEn: 'Explore',
  },
  {
    href: '/progress',
    icon: BarChart3,
    label: '进度追踪',
    labelEn: 'Progress',
  },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed left-0 top-0 z-40 h-screen w-64 border-r bg-card">
      <div className="flex h-16 items-center border-b px-6">
        <Link href="/" className="flex items-center gap-2">
          <span className="text-2xl">🎓</span>
          <div>
            <h1 className="text-lg font-bold text-primary">EnglishMaster</h1>
            <p className="text-[10px] text-muted-foreground">英语学习与文化浸润</p>
          </div>
        </Link>
      </div>
      <nav className="space-y-1 p-4">
        {navItems.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== '/' && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
              )}
            >
              <item.icon className="h-5 w-5" />
              <div>
                <span>{item.label}</span>
                <span className="ml-2 text-[10px] text-muted-foreground">
                  {item.labelEn}
                </span>
              </div>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
