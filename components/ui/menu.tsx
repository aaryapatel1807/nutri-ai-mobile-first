'use client'
// 1. Import Dependencies
import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, type Variants } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils'; // Make sure you have this utility function

// 2. Define Prop Types
interface NavItem {
  icon: React.ReactNode;
  label: string;
  href: string;
  isSeparator?: boolean; // Optional separator for grouping items
  isActive?: boolean; // Optional active-route highlight (added for nav use)
}

interface UserProfile {
  name: string;
  email: string;
  avatarUrl: string;
}

interface UserProfileSidebarProps {
  // Null until the real user loads — the header renders a skeleton, never
  // a placeholder identity ('Athlete' / 'U').
  user: UserProfile | null;
  navItems: NavItem[];
  logoutItem: {
    icon: React.ReactNode;
    label: string;
    onClick: () => void;
  };
  className?: string;
}

// 3. Define Animation Variants
const sidebarVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
    },
  },
};

// Entrance stagger is opacity-only: the old `x: -20` slide moved every
// nav link 20px horizontally after first paint, so a click aimed from an
// earlier paint could land on padding instead of the link (the Help page's
// Dashboard link looked dead). Links must be where they appear from the
// first frame.
const itemVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      type: 'spring',
      stiffness: 100,
      damping: 15,
    },
  },
};

// Nav items use a motion wrapper for the entrance stagger + a plain Next.js
// Link inside for client-side navigation (motion(Link) breaks framer-motion v10's
// DOM component typings, so the animation lives on the wrapper instead).

// 4. Create the Component
export const UserProfileSidebar = React.forwardRef<HTMLDivElement, UserProfileSidebarProps>(
  ({ user, navItems, logoutItem, className }, ref) => {
    const router = useRouter();
    return (
      <motion.aside
        ref={ref}
        className={cn(
          'flex h-full w-full max-w-xs flex-col rounded-xl border bg-card p-4 text-card-foreground shadow-sm',
          className
        )}
        initial="hidden"
        animate="visible"
        variants={sidebarVariants}
        aria-label="User Profile Menu"
      >
        {/* User Info Header — skeleton while the real user loads, never a
            placeholder name/avatar. */}
        {user ? (
        <motion.div variants={itemVariants} className="flex items-center space-x-4 p-2">
          <img
            src={user.avatarUrl}
            alt={`${user.name}'s avatar`}
            className="h-12 w-12 rounded-full object-cover"
          />
          <div className="flex flex-col truncate">
            <span className="font-semibold text-lg">{user.name}</span>
            <span className="text-sm text-muted-foreground truncate">{user.email}</span>
          </div>
        </motion.div>
        ) : (
        <motion.div variants={itemVariants} className="flex items-center space-x-4 p-2" aria-hidden="true">
          <div className="h-12 w-12 rounded-full" style={{ background: 'var(--track)' }} />
          <div className="flex flex-col gap-2 flex-1">
            <div style={{ height: '18px', width: '60%', borderRadius: '6px', background: 'var(--track)' }} />
            <div style={{ height: '12px', width: '80%', borderRadius: '6px', background: 'var(--track)' }} />
          </div>
        </motion.div>
        )}

        <motion.div variants={itemVariants} className="my-4 border-t border-border" />

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1" role="navigation">
          {navItems.map((item, index) => (
            <React.Fragment key={index}>
              {item.isSeparator && <motion.div variants={itemVariants} className="h-6" />}
              <motion.div variants={itemVariants}>
                <Link
                  href={item.href}
                  // Belt-and-braces for the dead-link report: a plain
                  // left-click also drives the router explicitly, so
                  // navigation cannot be swallowed by an animation or
                  // overlay. Modifier clicks / middle-click keep the
                  // browser's default (new tab, etc.).
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                    router.push(item.href);
                  }}
                  className={cn(
                    'group flex min-h-[44px] items-center rounded-md px-3 py-3 text-sm font-medium transition-colors',
                    item.isActive
                      ? 'bg-[rgba(21, 178, 207,0.12)] text-[var(--accent)]'
                      : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                  )}
                >
                  <span className="mr-3 h-5 w-5">{item.icon}</span>
                  <span>{item.label}</span>
                  <ChevronRight className="ml-auto h-4 w-4 opacity-0 transition-opacity group-hover:opacity-100" />
                </Link>
              </motion.div>
            </React.Fragment>
          ))}
        </nav>

        {/* Logout Button */}
        <motion.div variants={itemVariants} className="mt-4">
          <button
            onClick={logoutItem.onClick}
            className="group flex min-h-[44px] w-full items-center rounded-md px-3 py-3 text-sm font-medium text-destructive transition-colors hover:bg-destructive/10"
          >
            <span className="mr-3 h-5 w-5">{logoutItem.icon}</span>
            <span>{logoutItem.label}</span>
          </button>
        </motion.div>
      </motion.aside>
    );
  }
);

UserProfileSidebar.displayName = 'UserProfileSidebar';
