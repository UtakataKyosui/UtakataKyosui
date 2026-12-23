// /edit の本体 (ブラウザで動く)。左に編集フォーム、右にプレビュー。
// セクションの追加は ./sections.ts の EDITOR_SECTIONS へ。
import { Alert, Badge, Button, Card, Tabs, ToggleGroup } from "@utakata-ui/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { CardConfig } from "../config/schema";
import { BUILTIN_CARDS, LIMITS, defaultCardConfig, validateCardConfig } from "../config/schema";
import { BUILTIN_CARD_LABELS } from "../home/gallery";
import { CARD_TEMPLATES, addCustomCard } from "./custom";
import type { EditorCard } from "./sections";
import { sectionsFor } from "./sections";
import { errorsUnder, groupErrors, isDirty, draftAfterSave } from "./state";

export type EditorProps = {
  login: string;
  csrfToken: string;
  initialConfig: CardConfig;
  /** 今のデータにある言語名 (表示項目セクションの除外候補)。 */
  languageNames?: ReadonlyArray<string>;
};

const PREVIEW_DEBOUNCE_MS = 350;

type Notice = { kind: "ok" | "error"; text: string } | null;

function sameCard(a: EditorCard, b: EditorCard): boolean {
  return a.kind === "builtin"
    ? b.kind === "builtin" && a.name === b.name
    : b.kind === "custom" && a.slug === b.slug;
}

export type PreviewScheme = "dark" | "light";

function usePreview(
  card: EditorCard,
  draft: CardConfig,
  valid: boolean,
  csrfToken: string,
  scheme: PreviewScheme,
) {
  const [url, setUrl] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");

  useEffect(() => {
    if (!valid) {
      return undefined;
    }
    const name = card.kind === "builtin" ? card.name : card.slug;
    const ctrl = new AbortController();
    const run = async () => {
      setState("loading");
      try {
        const res = await fetch(`/api/preview/${encodeURIComponent(name)}?scheme=${scheme}`, {
          method: "POST",
          headers: { "content-type": "application/json", "x-csrf-token": csrfToken },
          body: JSON.stringify(draft),
          signal: ctrl.signal,
        });
        if (res.status === 401) {
          location.assign("/auth/login?next=/edit");
          return;
        }
        if (!res.ok) {
          setState("error");
          return;
        }
        const blob = await res.blob();
        const next = URL.createObjectURL(blob);
        setUrl((prev) => {
          if (prev) {
            URL.revokeObjectURL(prev);
          }
          return next;
        });
        setState("idle");
      } catch {
        if (!ctrl.signal.aborted) {
          setState("error");
        }
      }
    };
    const timer = setTimeout(() => void run(), PREVIEW_DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [card, draft, valid, csrfToken, scheme]);

  return { url, state };
}

export default function EditorApp({
  login,
  csrfToken,
  initialConfig,
  languageNames = [],
}: EditorProps) {
  const [saved, setSaved] = useState<CardConfig>(initialConfig);
  const [draft, setDraft] = useState<CardConfig>(initialConfig);
  const [card, setCard] = useState<EditorCard>({ kind: "builtin", name: "card" });
  const [serverErrors, setServerErrors] = useState<Array<string> | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  const validation = useMemo(() => validateCardConfig(draft), [draft]);
  const errors = useMemo(
    () => groupErrors(serverErrors ?? (validation.ok ? [] : validation.errors)),
    [serverErrors, validation],
  );
  const dirty = isDirty(saved, draft);
  const [scheme, setScheme] = useState<PreviewScheme>("dark");
  const preview = usePreview(card, draft, validation.ok, csrfToken, scheme);
  const sections = sectionsFor(card);

  const change = useCallback((next: CardConfig) => {
    setDraft(next);
    setServerErrors(null);
    setNotice(null);
  }, []);

  useEffect(() => {
    if (!dirty) {
      return undefined;
    }
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [dirty]);

  const save = async (config: CardConfig) => {
    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch("/api/config", {
        method: "PUT",
        headers: { "content-type": "application/json", "x-csrf-token": csrfToken },
        body: JSON.stringify(config),
      });
      if (res.status === 401) {
        location.assign("/auth/login?next=/edit");
        return;
      }
      const body = await res.json<{ config?: CardConfig; errors?: Array<string> }>();
      if (res.ok && body.config) {
        const savedConfig = body.config;
        setSaved(savedConfig);
        setDraft((current) => draftAfterSave(current, config, savedConfig));
        setServerErrors(null);
        setNotice({
          kind: "ok",
          text: "保存しました。/cards のカードにはすぐ反映されます。README の表示は GitHub の画像キャッシュのため最大 30 分ほど遅れます。",
        });
      } else {
        setServerErrors(body.errors ?? [`HTTP ${res.status}`]);
        setNotice({ kind: "error", text: "保存できませんでした。エラーを確認してください。" });
      }
    } catch (error) {
      setNotice({ kind: "error", text: `保存できませんでした: ${String(error)}` });
    } finally {
      setSaving(false);
    }
  };

  const resetToDefaults = () => {
    if (!confirm("すべての設定を既定値に戻して保存します。よろしいですか？")) {
      return;
    }
    const d = defaultCardConfig();
    change(d);
    void save(d);
  };

  const discard = () => {
    change(saved);
  };

  const cards: Array<{ card: EditorCard; label: string; sub: string }> = [
    ...BUILTIN_CARDS.map((name) => ({
      card: { kind: "builtin", name } as EditorCard,
      label: BUILTIN_CARD_LABELS[name],
      sub: `${name}.svg`,
    })),
    ...draft.customCards.map((c) => ({
      card: { kind: "custom", slug: c.slug } as EditorCard,
      label: c.title || c.slug,
      sub: `カスタム: ${c.slug}`,
    })),
  ];

  return (
    <div className="editor">
      <header className="editor-header">
        <div className="editor-title">
          <h1>カード編集</h1>
          {dirty ? (
            <Badge variant="solid" data-testid="dirty">
              未保存の変更
            </Badge>
          ) : (
            <Badge variant="outline">保存済み</Badge>
          )}
        </div>
        <div className="editor-header-actions">
          <a href="/xmas">クリスマスカードを管理</a>
          <a href="/nenga">年賀状を管理</a>
          <span className="editor-login">@{login}</span>
          <form method="post" action="/auth/logout">
            <input type="hidden" name="csrf" value={csrfToken} />
            <Button type="submit" size="sm" variant="ghost">
              ログアウト
            </Button>
          </form>
        </div>
      </header>

      <div className="editor-layout">
        <section className="editor-form" aria-label="編集">
          <Card.Root>
            <Card.Header>
              <Card.Title level="2">カード</Card.Title>
            </Card.Header>
            <Card.Content>
              <ul className="editor-cards">
                {cards.map((c) => {
                  const active = sameCard(c.card, card);
                  return (
                    <li key={c.sub}>
                      <Button
                        size="sm"
                        variant={active ? "solid" : "outline"}
                        aria-pressed={active}
                        onClick={() => setCard(c.card)}
                      >
                        {c.label}
                        <span className="editor-card-sub">{c.sub}</span>
                      </Button>
                    </li>
                  );
                })}
              </ul>
              <div className="editor-add-card">
                {CARD_TEMPLATES.map((t) => (
                  <Button
                    key={t.id}
                    size="sm"
                    variant="outline"
                    disabled={draft.customCards.length >= LIMITS.customCards}
                    onClick={() => {
                      const added = addCustomCard(draft, t.id);
                      if (added) {
                        change(added.config);
                        setCard({ kind: "custom", slug: added.slug });
                      }
                    }}
                  >
                    {t.label}
                  </Button>
                ))}
                <span className="editor-counter">
                  カスタム {draft.customCards.length}/{LIMITS.customCards}
                </span>
              </div>
            </Card.Content>
          </Card.Root>

          <Card.Root>
            <Card.Content>
              <Tabs.Root key={card.kind} defaultValue={sections[0]?.id}>
                <Tabs.List>
                  {sections.map((s) => {
                    const n = s.errorPaths?.flatMap((p) => errorsUnder(errors, p)).length ?? 0;
                    return (
                      <Tabs.Tab key={s.id} value={s.id}>
                        {s.label}
                        {n > 0 ? (
                          <Badge variant="destructive" className="editor-tab-badge">
                            {n}
                          </Badge>
                        ) : null}
                      </Tabs.Tab>
                    );
                  })}
                </Tabs.List>
                {sections.map((s) => (
                  <Tabs.Panel key={s.id} value={s.id}>
                    <s.Component
                      config={draft}
                      onChange={change}
                      errors={errors}
                      card={card}
                      languageNames={languageNames}
                      login={login}
                      selectCard={setCard}
                    />
                  </Tabs.Panel>
                ))}
              </Tabs.Root>
            </Card.Content>
            <Card.Footer className="editor-actions">
              <Button
                onClick={() => void save(draft)}
                disabled={!dirty || saving || !validation.ok}
              >
                {saving ? "保存中…" : "保存"}
              </Button>
              <Button variant="outline" onClick={discard} disabled={!dirty || saving}>
                変更を破棄
              </Button>
              <Button variant="destructive" onClick={resetToDefaults} disabled={saving}>
                既定値に戻す
              </Button>
            </Card.Footer>
          </Card.Root>
          <Alert.Feedback
            className="editor-notice"
            message={notice?.text}
            variant={notice?.kind === "error" ? "destructive" : "default"}
          />
        </section>

        <aside className="editor-preview" aria-label="プレビュー">
          <Card.Root>
            <Card.Header>
              <Card.Title level="2">プレビュー</Card.Title>
              <Card.Description>
                保存前の設定で描いています
                {preview.state === "loading" ? "（更新中…）" : ""}
              </Card.Description>
            </Card.Header>
            <Card.Content>
              <ToggleGroup.Root
                aria-label="プレビューの配色"
                className="editor-segmented editor-preview-scheme"
                value={[scheme]}
                onValueChange={(v: Array<string>) => {
                  if (v[0] === "dark" || v[0] === "light") {
                    setScheme(v[0]);
                  }
                }}
              >
                <ToggleGroup.Item value="dark" variant="outline" size="sm">
                  ダーク
                </ToggleGroup.Item>
                <ToggleGroup.Item value="light" variant="outline" size="sm">
                  ライト
                </ToggleGroup.Item>
              </ToggleGroup.Root>
              <div
                className="editor-preview-frame"
                data-scheme={scheme}
                aria-busy={preview.state === "loading"}
              >
                {!validation.ok ? (
                  <p className="editor-muted">エラーを直すとプレビューが更新されます。</p>
                ) : preview.state === "error" ? (
                  <p className="editor-muted">プレビューを取得できませんでした。</p>
                ) : preview.url ? (
                  <img
                    src={preview.url}
                    alt={`${card.kind === "builtin" ? card.name : card.slug} カードのプレビュー`}
                  />
                ) : (
                  <p className="editor-muted">読み込み中…</p>
                )}
              </div>
            </Card.Content>
            <Card.Footer>
              <Alert.Root>
                <Alert.Title>README への反映について</Alert.Title>
                <Alert.Description>
                  保存した設定は /cards のカードにすぐ使われます。README の画像は GitHub
                  の画像プロキシ (camo) やブラウザが Cache-Control (30 分)
                  に従って保持するため、表示が変わるまで最大 30
                  分ほどかかります。すぐ反映したいときは README の画像 URL に ?v=2
                  のような値を付けて変えてください。
                </Alert.Description>
              </Alert.Root>
            </Card.Footer>
          </Card.Root>
        </aside>
      </div>
    </div>
  );
}
