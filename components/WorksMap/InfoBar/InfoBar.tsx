import Image from "next/image";
import { useTranslations } from "next-intl";

import { formatDateParam } from "@/components/WorksMap/utils/mapParams";
import { CaveData } from "@/utils/database/queries/cavesQuery";
import { SubwayData } from "@/utils/database/queries/subwaysQuery";
import { WorkData } from "@/utils/database/queries/worksQuery";

import STYLES from "./InfoBar.module.scss";

type Props = {
  work: WorkData | null;
  cave?: CaveData | null;
  subway?: SubwayData | null;
  isExiting: boolean;
  animType?: "default" | "fade" | "slide-next" | "slide-prev";
  locale: string;
  colors: Record<string, string>;
  onClose: () => void;
  stackTotal?: number;
  stackIndex?: number;
  onNavigate?: (direction: 1 | -1) => void;
};

function getAnimClass(
  isExiting: boolean,
  animType: Props["animType"],
  styles: Record<string, string>,
) {
  if (animType === "fade")
    return isExiting ? styles["fade-exit"] : styles["fade-enter"];
  if (animType === "slide-next")
    return isExiting ? styles["slide-next-exit"] : styles["slide-next-enter"];
  if (animType === "slide-prev")
    return isExiting ? styles["slide-prev-exit"] : styles["slide-prev-enter"];
  return isExiting ? styles.exit : styles.enter;
}

function formatCoordinates(
  latitude: number | string,
  longitude: number | string,
) {
  return `${Number(latitude).toFixed(6)}, ${Number(longitude).toFixed(6)}`;
}

export function InfoBar({
  work,
  cave,
  subway,
  isExiting,
  animType = "default",
  locale,
  colors,
  onClose,
  stackTotal,
  stackIndex,
  onNavigate,
}: Props) {
  const t = useTranslations("maps");
  const copyCoordinatesLabel =
    locale === "en" ? "Copy to clipboard" : "Copier dans le presse-papiers";

  const handleCopy = (coordinates: string) => {
    navigator.clipboard
      .writeText(coordinates)
      .then(() => {
        alert(
          locale === "en"
            ? "Coordinates have been copied to clipboard"
            : "Les coordonnees ont ete copiees dans le presse-papiers",
        );
      })
      .catch((err) => {
        alert(
          locale === "en"
            ? "Failed to copy to clipboard. Please try selecting and copying the text manually."
            : "Echec de la copie dans le presse-papiers. Veuillez essayer de selectionner et de copier le texte manuellement.",
        );
        if (process.env.NODE_ENV === "development") {
          console.error("Failed to copy: ", err);
        }
      });
  };

  if (subway) {
    const name =
      locale === "fr" ? subway.subway_name_fr : subway.subway_name_en;
    const typeLabel =
      locale === "fr" ? subway.subway_type_fr : subway.subway_type_en;
    const note =
      locale === "fr" ? subway.subway_note_fr : subway.subway_note_en;
    const dateStart = subway.subway_date_start;
    const dateEnd = subway.subway_date_end;
    const coordinates = formatCoordinates(
      subway.subway_latitude,
      subway.subway_longitude,
    );
    const hasTwoDates = dateStart && dateEnd && dateEnd !== dateStart;
    const [displayStart, displayEnd] =
      hasTwoDates && dateEnd < dateStart
        ? [dateEnd, dateStart]
        : [dateStart ?? "", dateEnd ?? dateStart ?? ""];
    return (
      <div
        className={`${STYLES["info-bar"]} ${getAnimClass(isExiting, animType, STYLES)}`}
      >
        <div className={STYLES["info-bar-fields"]}>
          <div className={STYLES["info-bar-header"]}>
            <span className={STYLES["info-bar-name"]}>{name}</span>
            <span className={STYLES["info-bar-type-label"]}>{typeLabel}</span>
            {note && <span className={STYLES["info-bar-note"]}>{note}</span>}
          </div>
          <div className={STYLES["info-bar-details"]}>
            {dateStart && (
              <div className={STYLES["info-bar-row"]}>
                <div className={STYLES["info-bar-field"]}>
                  <span className={STYLES["info-bar-label"]}>
                    {hasTwoDates ? t("start") : t("date")}
                  </span>
                  <span className={STYLES["info-bar-value"]}>
                    {formatDateParam(displayStart, locale)}
                  </span>
                </div>
                {hasTwoDates && (
                  <div className={STYLES["info-bar-field"]}>
                    <span className={STYLES["info-bar-label"]}>{t("end")}</span>
                    <span className={STYLES["info-bar-value"]}>
                      {formatDateParam(displayEnd, locale)}
                    </span>
                  </div>
                )}
              </div>
            )}
            <div className={STYLES["info-bar-field"]}>
              <span className={STYLES["info-bar-label"]}>
                {t("coordinates")}
              </span>
              <span className={STYLES["info-bar-value-group"]}>
                <span className={STYLES["info-bar-value"]}>{coordinates}</span>
                <button
                  type="button"
                  className={STYLES["copy-paste"]}
                  aria-label={copyCoordinatesLabel}
                  onClick={() => handleCopy(coordinates)}
                >
                  <Image
                    src="/copy.png"
                    alt={copyCoordinatesLabel}
                    width={384}
                    height={516}
                    placeholder="empty"
                  />
                </button>
              </span>
            </div>
          </div>
        </div>
        <div className={STYLES["info-bar-actions"]}>
          <button onClick={onClose} aria-label={t("closePanel")}>
            ×
          </button>
        </div>
      </div>
    );
  }

  if (cave) {
    const name = locale === "fr" ? cave.cave_name_fr : cave.cave_name_en;
    const typeLabel = locale === "fr" ? cave.cave_type_fr : cave.cave_type_en;
    const coordinates = formatCoordinates(
      cave.cave_latitude,
      cave.cave_longitude,
    );
    return (
      <div
        className={`${STYLES["info-bar"]} ${getAnimClass(isExiting, animType, STYLES)}`}
      >
        <div className={STYLES["info-bar-fields"]}>
          <div className={STYLES["info-bar-header"]}>
            <span className={STYLES["info-bar-name"]}>{name}</span>
            <span className={STYLES["info-bar-type-label"]}>{typeLabel}</span>
          </div>
          <div className={STYLES["info-bar-details"]}>
            <div className={STYLES["info-bar-field"]}>
              <span className={STYLES["info-bar-label"]}>
                {t("coordinates")}
              </span>
              <span className={STYLES["info-bar-value-group"]}>
                <span className={STYLES["info-bar-value"]}>{coordinates}</span>
                <button
                  type="button"
                  className={STYLES["copy-paste"]}
                  aria-label={copyCoordinatesLabel}
                  onClick={() => handleCopy(coordinates)}
                >
                  <Image
                    src="/copy.png"
                    alt={copyCoordinatesLabel}
                    width={384}
                    height={516}
                    placeholder="empty"
                  />
                </button>
              </span>
            </div>
          </div>
        </div>
        <div className={STYLES["info-bar-actions"]}>
          <button onClick={onClose} aria-label={t("closePanel")}>
            ×
          </button>
        </div>
      </div>
    );
  }

  if (!work) return null;

  const type = locale === "fr" ? work.work_type_fr : work.work_type_en;
  const category1 =
    locale === "fr" ? work.work_category_1_fr : work.work_category_1_en;
  const category2 =
    locale === "fr" ? work.work_category_2_fr : work.work_category_2_en;
  const categories = [category1, category2].filter(Boolean) as string[];
  const typeItems = type
    ? type
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : [];
  const labels =
    typeItems.length > 0
      ? typeItems.map((text, i) => ({
          text,
          colorKey: categories[i] ?? categories[0],
        }))
      : categories.map((cat) => ({ text: cat, colorKey: cat }));

  const dateStart = work.work_date_start;
  const dateEnd = work.work_date_end;
  const coordinates = formatCoordinates(
    work.work_latitude,
    work.work_longitude,
  );
  // End date may be before start due to data entry errors — always display in chronological order
  const hasTwoDates = dateStart && dateEnd && dateEnd !== dateStart;
  const [displayStart, displayEnd] =
    hasTwoDates && dateEnd < dateStart
      ? [dateEnd, dateStart]
      : [dateStart ?? "", dateEnd ?? dateStart ?? ""];

  return (
    <div
      className={`${STYLES["info-bar"]} ${getAnimClass(isExiting, animType, STYLES)}`}
    >
      <div className={STYLES["info-bar-fields"]}>
        <div className={STYLES["info-bar-header"]}>
          <span className={STYLES["info-bar-name"]}>
            {locale === "fr" && work.work_name_fr
              ? work.work_name_fr
              : work.work_name}
          </span>
          {labels.length > 0 && (
            <div className={STYLES["info-bar-tags"]}>
              {labels.map((label) => (
                <span
                  key={label.text}
                  className={STYLES["info-bar-tag"]}
                  style={{
                    backgroundColor: colors[label.colorKey],
                    borderColor: colors[label.colorKey],
                  }}
                >
                  {label.text}
                </span>
              ))}
            </div>
          )}
          {(locale === "fr" ? work.work_note_fr : work.work_note_en) && (
            <span className={STYLES["info-bar-note"]}>
              {locale === "fr" ? work.work_note_fr : work.work_note_en}
            </span>
          )}
        </div>
        <div className={STYLES["info-bar-details"]}>
          {dateStart && (
            <div className={STYLES["info-bar-row"]}>
              <div className={STYLES["info-bar-field"]}>
                <span className={STYLES["info-bar-label"]}>
                  {hasTwoDates ? t("start") : t("date")}
                </span>
                <span className={STYLES["info-bar-value"]}>
                  {formatDateParam(displayStart, locale)}
                </span>
              </div>
              {hasTwoDates && (
                <div className={STYLES["info-bar-field"]}>
                  <span className={STYLES["info-bar-label"]}>{t("end")}</span>
                  <span className={STYLES["info-bar-value"]}>
                    {formatDateParam(displayEnd, locale)}
                  </span>
                </div>
              )}
            </div>
          )}
          <div className={STYLES["info-bar-field"]}>
            <span className={STYLES["info-bar-label"]}>{t("coordinates")}</span>
            <span className={STYLES["info-bar-value-group"]}>
              <span className={STYLES["info-bar-value"]}>{coordinates}</span>
              <button
                type="button"
                className={STYLES["copy-paste"]}
                aria-label={copyCoordinatesLabel}
                onClick={() => handleCopy(coordinates)}
              >
                <Image
                  src="/copy.png"
                  alt={copyCoordinatesLabel}
                  width={384}
                  height={516}
                  placeholder="empty"
                />
              </button>
            </span>
          </div>
        </div>
      </div>
      <div className={STYLES["info-bar-actions"]}>
        <button onClick={onClose} aria-label={t("closePanel")}>
          ×
        </button>
        {stackTotal && stackTotal > 1 && (
          <div className={STYLES["info-bar-nav"]}>
            <span>
              <strong>{(stackIndex ?? 0) + 1}</strong>
              &nbsp;/&nbsp;
              {stackTotal}
            </span>
            <button onClick={() => onNavigate?.(1)} aria-label={t("nextItem")}>
              &rarr;
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
