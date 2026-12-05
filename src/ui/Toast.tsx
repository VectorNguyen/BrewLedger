import { CheckCircle2 } from "lucide-react";
import { useEffect, useState } from "react";

/** Short confirmation above the tab bar; disappears after 3 s. */
export function Toast({ message }: { message: string }) {
  const [shown, setShown] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setShown(false), 3000);
    return () => clearTimeout(t);
  }, []);
  if (!shown) return null;
  return (
    <div
      role="status"
      className="fixed inset-x-0 bottom-[calc(9.5rem+env(safe-area-inset-bottom))] z-40 mx-auto flex w-fit max-w-[440px] items-center gap-2 rounded-full bg-foreground px-4 py-2.5 text-body text-background shadow-card"
    >
      <CheckCircle2 size={20} className="text-success" aria-hidden />
      {message}
    </div>
  );
}
