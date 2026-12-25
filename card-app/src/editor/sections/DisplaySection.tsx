// #25 カードの表示項目を選ぶセクション。選んでいるカードに関係する設定だけを出す。
// - 統計: 出す項目 (チェック) と並び順 (上へ / 下へ)。最低 1 項目
// - 言語: 表示する数 (1〜9) と、除外する言語 (今のデータの言語から選ぶ / 名前を入力)
// - ストリーク: 総コントリビューションの列を出すか
// - 観測記録: ストリークと言語の設定を共有する (両方のフォームを出す)
import { Badge, Button, Checkbox, Field, Input, Slider, Switch } from "@utakata-ui/react";
import { useId, useState } from "react";
import type { CardConfig, StatKey } from "../../config/schema";
import { LIMITS, STAT_KEYS } from "../../config/schema";
import { FieldErrorList, LiveMessage, ReorderControls } from "../fields";
import type { EditorCard, EditorSection, SectionProps } from "../sections";
import { charCount, errorsAt, moveItem, removeAt } from "../state";

export const STAT_LABELS: Record<StatKey, string> = {
  stars: "Total Stars (スター合計)",
  commits: "Commits (コミット)",
  prs: "Pull Requests",
  issues: "Issues",
  contributedTo: "Contributed to (貢献したリポジトリ・過去 1 年)",
};

type Display = CardConfig["display"];

function patchDisplay<K extends keyof Display>(
  config: CardConfig,
  key: K,
  patch: Partial<Display[K]>,
): CardConfig {
  return {
    ...config,
    display: { ...config.display, [key]: { ...config.display[key], ...patch } },
  };
}

/** 統計の項目をオン / オフする。オンにした項目は末尾に足す。最後の 1 つは外せない。 */
export function toggleStat(
  items: ReadonlyArray<StatKey>,
  key: StatKey,
  on: boolean,
): Array<StatKey> {
  if (on) {
    return items.includes(key) ? [...items] : [...items, key];
  }
  return items.length <= 1 ? [...items] : items.filter((k) => k !== key);
}

/** 除外に足せない理由 (空文字は「何も言わずに押せない」)。足せるなら null。 */
export function excludeAddProblem(exclude: ReadonlyArray<string>, value: string): string | null {
  const v = value.trim();
  if (v === "") {
    return "";
  }
  if (exclude.length >= LIMITS.exclude) {
    return `除外できるのは ${LIMITS.exclude} 個までです`;
  }
  if (charCount(v) > LIMITS.excludeItem) {
    return `${LIMITS.excludeItem} 文字以内にしてください`;
  }
  if (exclude.some((e) => e.toLowerCase() === v.toLowerCase())) {
    return `「${v}」はもう除外しています`;
  }
  return null;
}

function StatsFields({ config, onChange, errors }: SectionProps) {
  const items = config.display.stats.items;
  const [live, setLive] = useState("");
  const rest = STAT_KEYS.filter((k) => !items.includes(k));
  const set = (next: Array<StatKey>) => onChange(patchDisplay(config, "stats", { items: next }));
  const path = "$.display.stats.items";
  return (
    <fieldset className="editor-group">
      <legend>統計カードの項目</legend>
      <p className="editor-hint">
        チェックした項目を上から順に表示します (最低 1 項目)。右の円 (総コントリビューション)
        は常に出ます。
      </p>
      <Field.Root invalid={errorsAt(errors, path).length > 0}>
        <FieldErrorList errors={errorsAt(errors, path)} />
      </Field.Root>
      <ul className="editor-list editor-checklist">
        {items.map((k, i) => (
          <li key={k} className="editor-row editor-check-row">
            <label className="editor-check">
              <Checkbox.Root
                checked
                disabled={items.length <= 1}
                onCheckedChange={(on) => set(toggleStat(items, k, on))}
              >
                <Checkbox.Indicator />
              </Checkbox.Root>
              <span>{STAT_LABELS[k]}</span>
            </label>
            <ReorderControls
              index={i}
              length={items.length}
              itemLabel={`項目「${STAT_LABELS[k]}」`}
              onMove={(d) => {
                set(moveItem(items, i, d));
                setLive(`「${STAT_LABELS[k]}」を ${i + d + 1} 番目に移動しました`);
              }}
            />
          </li>
        ))}
        {rest.map((k) => (
          <li key={k} className="editor-row editor-check-row editor-check-off">
            <label className="editor-check">
              <Checkbox.Root
                checked={false}
                onCheckedChange={(on) => set(toggleStat(items, k, on))}
              >
                <Checkbox.Indicator />
              </Checkbox.Root>
              <span>{STAT_LABELS[k]}</span>
            </label>
          </li>
        ))}
      </ul>
      {items.length <= 1 ? <p className="editor-hint">最後の 1 項目は外せません。</p> : null}
      <LiveMessage message={live} />
    </fieldset>
  );
}

function LanguagesFields({ config, onChange, errors, languageNames = [] }: SectionProps) {
  const { maxItems, exclude } = config.display.languages;
  const [draft, setDraft] = useState("");
  const [live, setLive] = useState("");
  const listId = useId();
  const sliderLabel = useId();
  const set = (patch: Partial<Display["languages"]>) =>
    onChange(patchDisplay(config, "languages", patch));
  const lower = new Set(exclude.map((e) => e.toLowerCase()));
  const suggestions = languageNames.filter((n) => !lower.has(n.toLowerCase()));
  const problem = excludeAddProblem(exclude, draft);
  const add = (name: string) => {
    if (excludeAddProblem(exclude, name) !== null) {
      return;
    }
    set({ exclude: [...exclude, name.trim()] });
    setLive(`「${name.trim()}」を除外しました`);
  };
  return (
    <fieldset className="editor-group">
      <legend>言語カードの項目</legend>
      <div className="editor-field">
        <div className="editor-field-head">
          <span className="editor-field-label" id={sliderLabel}>
            表示する言語の数
          </span>
          <span className="editor-counter">{maxItems} 件</span>
        </div>
        <Slider.Root
          aria-labelledby={sliderLabel}
          min={1}
          max={LIMITS.languagesMax}
          step={1}
          value={maxItems}
          onValueChange={(v: number | ReadonlyArray<number>) => {
            const n = typeof v === "number" ? v : v[0];
            if (typeof n === "number") {
              set({ maxItems: n });
            }
          }}
        >
          <Slider.Control>
            <Slider.Track>
              <Slider.Indicator />
              <Slider.Thumb aria-label="表示する言語の数" />
            </Slider.Track>
          </Slider.Control>
        </Slider.Root>
        <p className="editor-hint">
          多い順に表示し、入りきらない言語は「Other」にまとめます (割合の合計は 100%)。
        </p>
        <FieldErrorList errors={errorsAt(errors, "$.display.languages.maxItems")} />
      </div>

      <div className="editor-field">
        <div className="editor-field-head">
          <span className="editor-field-label">除外する言語</span>
          <span className="editor-counter">
            {exclude.length}/{LIMITS.exclude}
          </span>
        </div>
        <p className="editor-hint">
          除外した言語は無かったものとして、残りの言語で割合を計算し直します
          (大文字・小文字は区別しません)。
        </p>
        <FieldErrorList errors={errorsAt(errors, "$.display.languages.exclude")} />
        {exclude.length === 0 ? (
          <p className="editor-hint">まだありません。</p>
        ) : (
          <ul className="editor-chips" aria-label="除外している言語">
            {exclude.map((name, i) => (
              <li key={name}>
                <Badge variant="subtle" className="editor-chip">
                  {name}
                  <button
                    type="button"
                    className="editor-chip-x"
                    aria-label={`「${name}」の除外をやめる`}
                    onClick={() => {
                      set({ exclude: removeAt(exclude, i) });
                      setLive(`「${name}」の除外をやめました`);
                    }}
                  >
                    ✕
                  </button>
                </Badge>
                <FieldErrorList errors={errorsAt(errors, `$.display.languages.exclude[${i}]`)} />
              </li>
            ))}
          </ul>
        )}
        {suggestions.length > 0 ? (
          <div className="editor-suggest">
            <span className="editor-hint">今のデータの言語から選ぶ:</span>
            {suggestions.map((n) => (
              <Button
                key={n}
                size="sm"
                variant="outline"
                aria-label={`「${n}」を除外する`}
                disabled={exclude.length >= LIMITS.exclude}
                onClick={() => add(n)}
              >
                + {n}
              </Button>
            ))}
          </div>
        ) : null}
        <Field.Root className="editor-field" invalid={problem !== null && problem !== ""}>
          <Field.Label className="editor-sr-only">除外する言語の名前</Field.Label>
          <div className="editor-exclude-add">
            <Input
              value={draft}
              list={listId}
              placeholder="例: Jupyter Notebook"
              spellCheck={false}
              onChange={(e) => setDraft(e.currentTarget.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && problem === null) {
                  e.preventDefault();
                  add(draft);
                  setDraft("");
                }
              }}
            />
            <Button
              variant="outline"
              disabled={problem !== null}
              onClick={() => {
                add(draft);
                setDraft("");
              }}
            >
              除外に追加
            </Button>
          </div>
          {problem ? <Field.Error match>{problem}</Field.Error> : null}
        </Field.Root>
        <datalist id={listId}>
          {suggestions.map((n) => (
            <option key={n} value={n} />
          ))}
        </datalist>
      </div>
      <LiveMessage message={live} />
    </fieldset>
  );
}

function StreakFields({ config, onChange }: SectionProps) {
  const on = config.display.streak.showTotal;
  return (
    <fieldset className="editor-group">
      <legend>ストリークカードの項目</legend>
      <Field.Root className="editor-switch-field">
        <Field.Label className="editor-switch-label">
          <Switch.Root
            checked={on}
            onCheckedChange={(v) => onChange(patchDisplay(config, "streak", { showTotal: v }))}
          >
            <Switch.Thumb />
          </Switch.Root>
          総コントリビューション (全期間) を表示する
        </Field.Label>
        <Field.Description>
          オフにすると「現在のストリーク」と「最長ストリーク」の 2 列になります。
        </Field.Description>
      </Field.Root>
    </fieldset>
  );
}

function DisplayEditor(props: SectionProps) {
  if (props.card.kind !== "builtin") {
    return null;
  }
  switch (props.card.name) {
    case "stats":
      return <StatsFields {...props} />;
    case "languages":
      return <LanguagesFields {...props} />;
    case "streak":
      return <StreakFields {...props} />;
    case "observation":
      return (
        <>
          <p className="editor-hint">
            観測記録カードは、ストリークカードと言語カードの設定をそのまま使います。ここで変えると、その
            2 枚も変わります。言語は 6 件までです。
          </p>
          <StreakFields {...props} />
          <LanguagesFields {...props} />
        </>
      );
    default:
      return null;
  }
}

const DISPLAY_CARDS = new Set(["stats", "languages", "streak", "observation"]);

export const displaySection: EditorSection = {
  id: "display",
  label: "表示項目",
  errorPaths: ["$.display"],
  appliesTo: (card: EditorCard) => card.kind === "builtin" && DISPLAY_CARDS.has(card.name),
  Component: DisplayEditor,
};
