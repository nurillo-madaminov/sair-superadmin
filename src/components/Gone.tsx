"use client";

import { useI18n } from "@/features/Locale";
import { Button, Card } from "./ui";

/** What was open left this list while someone was looking: nothing else takes its place by itself. */
export function Gone({ onNext }: { onNext: () => void }) {
  const { t } = useI18n();
  return (
    <Card className="p-6">
      <p role="status" className="mb-4 font-bold">{t("live.gone")}</p>
      <Button onClick={onNext}>{t("live.next")}</Button>
    </Card>
  );
}
