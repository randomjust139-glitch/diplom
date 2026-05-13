import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** Раньше этой даты в демо-данных нет — достаточно для кнопки «весь период». */
export const DATA_RANGE_EARLIEST = "2018-01-01";

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

type Props = {
  from: string;
  to: string;
  onFromChange: (v: string) => void;
  onToChange: (v: string) => void;
  onApply: () => void;
  showFullPeriod?: boolean;
  /** Если задано, кнопка «За весь период» вызывает его (например, сразу загрузить отчёты). Иначе — только меняются даты. */
  onFullPeriodClick?: () => void;
};

export function DateRangeToolbar({
  from,
  to,
  onFromChange,
  onToChange,
  onApply,
  showFullPeriod = true,
  onFullPeriodClick,
}: Props) {
  function applyDefaultFullRange() {
    onFromChange(DATA_RANGE_EARLIEST);
    onToChange(todayISO());
  }

  return (
    <div className="w-full max-w-2xl space-y-3 rounded-lg border bg-card p-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="min-w-0 space-y-1.5">
          <Label htmlFor="dr-from" className="text-sm">
            Начало периода
          </Label>
          <Input
            id="dr-from"
            type="date"
            value={from}
            onChange={(e) => onFromChange(e.target.value)}
            className="w-full min-h-10 min-w-0 font-mono text-sm"
          />
        </div>
        <div className="min-w-0 space-y-1.5">
          <Label htmlFor="dr-to" className="text-sm">
            Конец периода
          </Label>
          <Input
            id="dr-to"
            type="date"
            value={to}
            onChange={(e) => onToChange(e.target.value)}
            className="w-full min-h-10 min-w-0 font-mono text-sm"
          />
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={() => void onApply()}>
          Обновить
        </Button>
        {showFullPeriod ? (
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              if (onFullPeriodClick) {
                onFullPeriodClick();
              } else {
                applyDefaultFullRange();
              }
            }}
          >
            За весь период
          </Button>
        ) : null}
      </div>
    </div>
  );
}
