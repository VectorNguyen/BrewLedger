import { Camera, LayoutDashboard, NotebookPen, Package, Wallet, type LucideIcon } from "lucide-react";
import { NavLink } from "react-router";

type Tab = { to: string; label: string; icon: LucideIcon; end?: boolean };

const TABS: Tab[] = [
  { to: "/tong-quan", label: "Tổng quan", icon: LayoutDashboard },
  { to: "/tien", label: "Tiền", icon: Wallet },
  { to: "/kho", label: "Kho", icon: Package },
  { to: "/nhap", label: "Nhập hàng", icon: Camera },
  { to: "/no", label: "Sổ nợ", icon: NotebookPen },
];

/** Bottom navigation. `badge` = number of red items, shown on the Kho tab. */
export function TabBar({ badge }: { badge?: number }) {
  return (
    <nav
      aria-label="Chức năng chính"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-card pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto grid max-w-[480px] grid-cols-5">
        {TABS.map(({ to, label, icon: Icon, end }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={end}
              className="group flex h-16 flex-col items-center justify-center gap-0.5 whitespace-nowrap text-[13px] leading-5 font-medium text-muted-foreground aria-[current=page]:font-semibold aria-[current=page]:text-foreground"
            >
              <span className="relative grid h-8 w-12 place-items-center rounded-full transition-colors duration-150 group-aria-[current=page]:bg-coal group-aria-[current=page]:text-gold-soft">
                <Icon size={22} aria-hidden />
                {to === "/kho" && badge ? (
                  <span
                    className="absolute -right-1 -top-1 min-w-5 rounded-full bg-danger px-1 text-center text-[12px] leading-5 font-bold text-on-primary tabular"
                    aria-label={`${badge} món sắp hết`}
                  >
                    {badge > 99 ? "99+" : badge}
                  </span>
                ) : null}
              </span>
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
