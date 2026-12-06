import { ChevronLeft, Settings } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router";

type Props = {
  title: string;
  /** Sub-screen: back goes one step back (to the cart when opened from a link). */
  showBack?: boolean;
  showSettings?: boolean;
  /** v1.9 (spec 8.10): where "back" goes on a screen opened straight from the cart. Default: the cart. */
  backTo?: string;
};

/**
 * Header of every full screen. Since v1.9 there is no tab bar, so every screen has a way back:
 * sub-screens step back in history, the others go to `backTo` (the 3D cart by default).
 */
export function TopBar({ title, showBack = false, showSettings = !showBack, backTo = "/" }: Props) {
  const navigate = useNavigate();
  // Opened directly (no history in this app): stepping back would leave the app, so go to the cart.
  const canStepBack = useLocation().key !== "default";
  const btn = "grid size-11 place-items-center rounded-control text-foreground active:bg-primary-soft";
  return (
    <header className="sticky top-0 z-10 flex h-14 items-center gap-1 bg-background/95 px-2 pt-[env(safe-area-inset-top)] backdrop-blur">
      {showBack && canStepBack ? (
        <button type="button" onClick={() => navigate(-1)} aria-label="Quay lại" className={btn}>
          <ChevronLeft size={24} aria-hidden />
        </button>
      ) : (
        <Link to={showBack ? "/" : backTo} aria-label={backTo === "/" || showBack ? "Về xe" : "Quay lại"} className={btn}>
          <ChevronLeft size={24} aria-hidden />
        </Link>
      )}
      <h1 className="flex-1 truncate text-title font-bold">{title}</h1>
      {showSettings && (
        <Link to="/cai-dat" aria-label="Cài đặt" className="grid size-11 place-items-center rounded-control text-muted-foreground active:bg-primary-soft">
          <Settings size={24} aria-hidden />
        </Link>
      )}
    </header>
  );
}
