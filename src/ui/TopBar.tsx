import { ChevronLeft, Settings } from "lucide-react";
import { Link, useNavigate } from "react-router";

type Props = { title: string; showBack?: boolean; showSettings?: boolean };

export function TopBar({ title, showBack = false, showSettings = !showBack }: Props) {
  const navigate = useNavigate();
  return (
    <header className="sticky top-0 z-10 flex h-14 items-center gap-1 bg-background/95 px-2 pt-[env(safe-area-inset-top)] backdrop-blur">
      {showBack && (
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="Quay lại"
          className="grid size-11 place-items-center rounded-control text-foreground active:bg-primary-soft"
        >
          <ChevronLeft size={24} aria-hidden />
        </button>
      )}
      <h1 className={`flex-1 truncate text-title font-bold ${showBack ? "" : "pl-2"}`}>{title}</h1>
      {showSettings && (
        <Link
          to="/cai-dat"
          aria-label="Cài đặt"
          className="grid size-11 place-items-center rounded-control text-muted-foreground active:bg-primary-soft"
        >
          <Settings size={24} aria-hidden />
        </Link>
      )}
    </header>
  );
}
