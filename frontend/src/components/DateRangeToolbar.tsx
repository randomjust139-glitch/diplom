import { useMemo, useState } from "react";
import { format, parse } from "date-fns";
import { ru } from "date-fns/locale";
import type { DateRange } from "react-day-picker";
import { ru as ruPickerLocale } from "react-day-picker/locale";
import { CalendarIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

/** Раньше этой даты в демо-данных нет — достаточно для кнопки «весь период». */
export const DATA_RANGE_EARLIEST = "2018-01-01";

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function parseLocalYmd(ymd: string): Date | undefined {
  if (!ymd) return undefined;
  const d = parse(ymd, "yyyy-MM-dd", new Date());
  return Number.isNaN(d.getTime()) ? undefined : d;
}

function toYmd(d: Date): string {
  return format(d, "yyyy-MM-dd");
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
  const [open, setOpen] = useState(false);

  const selected: DateRange | undefined = useMemo(() => {
    const fromD = parseLocalYmd(from);
    const toD = parseLocalYmd(to);
    if (!fromD || !toD) return undefined;
    return { from: fromD, to: toD };
  }, [from, to]);

  function applyDefaultFullRange() {
    onFromChange(DATA_RANGE_EARLIEST);
    onToChange(todayISO());
  }

  const labelFrom = parseLocalYmd(from);
  const labelTo = parseLocalYmd(to);
  const rangeLabel =
    labelFrom && labelTo
      ? `${format(labelFrom, "d MMM yyyy", { locale: ru })} — ${format(labelTo, "d MMM yyyy", { locale: ru })}`
      : "Выберите период";

  return (
    <div className="w-full max-w-2xl space-y-3 rounded-lg border bg-card p-4">
      <div className="space-y-1.5">
        <div className="text-sm font-medium text-foreground">Период</div>
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="outline"
              className="w-full justify-start text-left font-normal min-h-10"
            >
              <CalendarIcon className="mr-2 h-4 w-4 shrink-0 opacity-70" />
              <span className="truncate">{rangeLabel}</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="range"
              locale={ruPickerLocale}
              defaultMonth={selected?.from ?? labelFrom ?? new Date()}
              selected={selected}
              onSelect={(range) => {
                if (!range?.from) return;
                onFromChange(toYmd(range.from));
                onToChange(toYmd(range.to ?? range.from));
              }}
              numberOfMonths={1}
            />
          </PopoverContent>
        </Popover>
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
