import { NavLink, Outlet } from "react-router-dom";

export type SectionTab = { to: string; label: string; end?: boolean };

type Props = {
  title: string;
  description?: string;
  tabs: SectionTab[];
};

export function SectionLayout({ title, description, tabs }: Props) {
  const tabClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex shrink-0 items-center rounded-md border px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? "border-primary bg-primary text-primary-foreground"
        : "border-transparent bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground"
    }`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{title}</h1>
        {description ? <p className="mt-1 text-sm text-muted-foreground">{description}</p> : null}
      </div>
      <div className="flex flex-wrap gap-2 border-b border-border pb-3">
        {tabs.map((t) => (
          <NavLink key={t.to} to={t.to} end={t.end} className={tabClass}>
            {t.label}
          </NavLink>
        ))}
      </div>
      <Outlet />
    </div>
  );
}
