import { Hammer } from "lucide-react";
import { TopBar } from "../ui/TopBar";

/** Temporary screen body until the owning task builds it. */
export function Placeholder({ title, showBack, task }: { title: string; showBack?: boolean; task: number }) {
  return (
    <>
      <TopBar title={title} showBack={showBack} />
      <section className="px-4 pt-4" data-screen={title}>
        <div className="flex flex-col items-center gap-3 rounded-card bg-card p-8 text-center shadow-card">
          <Hammer size={32} className="text-muted-foreground" aria-hidden />
          <p className="text-body text-muted-foreground">Màn “{title}” đang được làm (Task {task}).</p>
        </div>
      </section>
    </>
  );
}
