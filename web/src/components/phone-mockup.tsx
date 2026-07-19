import { Baby, Moon, Sparkles } from "lucide-react";

const bars = [40, 70, 55, 90, 60, 75, 50];

export function PhoneMockup() {
  return (
    <div className="flex justify-center">
      {/* Wrapper sized to the phone so floating badges anchor to it, not the column */}
      <div className="relative w-[300px] max-w-[82vw]">
        {/* Floating badges */}
        <div className="absolute -left-4 top-[8%] z-10 flex items-center gap-3 rounded-2xl border border-border bg-surface px-4 py-3 text-sm font-semibold shadow-md sm:-left-10 lg:-left-6">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-brand-gradient text-white">
            <Sparkles size={16} />
          </span>
          Milestone unlocked
        </div>
        <div className="absolute -right-4 bottom-[12%] z-10 hidden items-center gap-3 rounded-2xl border border-border bg-surface px-4 py-3 text-sm font-semibold shadow-md sm:flex sm:-right-10 lg:-right-6">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-brand-gradient text-white">
            <Baby size={16} />
          </span>
          Vaccine on track
        </div>

        {/* Phone */}
        <div
          className="relative aspect-[300/610] w-full animate-float overflow-hidden rounded-[44px] border-[10px] border-surface-inverse bg-surface p-4 shadow-[0_20px_48px_rgba(226,69,95,0.16)]"
          role="img"
          aria-label="FeedWink app showing today's feeds, sleep and next milestone"
        >
        <span className="absolute left-1/2 top-3.5 z-20 h-5 w-28 -translate-x-1/2 rounded-full bg-surface-inverse" />
        <div className="flex h-full flex-col gap-3 pt-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold text-muted">Good morning</div>
              <div className="text-lg font-bold">Baby Amelia · 4 mo</div>
            </div>
            <span className="h-9 w-9 rounded-full bg-brand-gradient" />
          </div>

          {/* Hero card */}
          <div className="rounded-2xl bg-brand-gradient p-3 text-white">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold opacity-90">Feeds today</span>
              <span className="text-xs opacity-90">On schedule</span>
            </div>
            <div className="mt-1 text-2xl font-extrabold tracking-tight">
              6 <span className="text-sm font-semibold">feeds · 820ml</span>
            </div>
            <div className="mt-2 flex h-14 items-end gap-1.5">
              {bars.map((h, i) => (
                <span
                  key={i}
                  style={{ height: `${h}%` }}
                  className={`flex-1 rounded-t-md ${i === 3 ? "bg-white" : "bg-white/45"}`}
                />
              ))}
            </div>
          </div>

          {/* List card */}
          <div className="rounded-2xl bg-surface-muted p-2">
            <ListItem icon={<Baby size={18} />} title="Next feed" sub="in 1h 20m · ~140ml" />
            <ListItem icon={<Moon size={18} />} title="Sleep" sub="3h 40m napped today" />
            <ListItem icon={<Sparkles size={18} />} title="Milestone" sub="First giggle · today 🎉" />
          </div>
        </div>
        </div>
      </div>
    </div>
  );
}

function ListItem({
  icon,
  title,
  sub,
}: {
  icon: React.ReactNode;
  title: string;
  sub: string;
}) {
  return (
    <div className="flex items-center gap-3 p-2">
      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface text-primary">
        {icon}
      </span>
      <div className="grid">
        <span className="text-sm font-semibold">{title}</span>
        <span className="text-xs text-muted">{sub}</span>
      </div>
    </div>
  );
}
