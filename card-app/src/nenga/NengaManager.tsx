// 年賀状 (お年賀デザインのカード) の管理画面。一覧から作成・更新・削除ができる。
// 操作ごとにすぐ保存する (/api/config に設定全体を PUT)。編集中だけは「保存」を押すまで保存しない。
import { Alert, Badge, Button, Card, Field, Textarea } from "@utakata-ui/react";
import { useEffect, useMemo, useState } from "react";
import type { CardConfig, CustomCard } from "../config/schema";
import { LIMITS, validateCardConfig } from "../config/schema";
import { NENGA_SIZE, resolveNenga, reiwaLabel, zodiacOf } from "../designs/nenga";
import { readmeImgTag } from "../editor/custom";
import { FieldErrorList, TextField } from "../editor/fields";
import { NengaFields } from "../editor/NengaFields";
import { charCount, errorsAt, groupErrors, isDirty } from "../editor/state";
import { createNenga, deleteNenga, nengaCards, updateNenga } from "./ops";

export type NengaManagerProps = {
  login: string;
  csrfToken: string;
  initialConfig: CardConfig;
  /** README 用タグに入れる origin。 */
  origin?: string;
};

type Notice = { kind: "ok" | "error"; text: string } | null;

const LOGIN_URL = "/auth/login?next=/nenga";

/** 未保存の内容でカードを描いたプレビュー (/api/preview)。 */
function usePreview(config: CardConfig, slug: string, csrfToken: string, valid: boolean) {
  const [url, setUrl] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  useEffect(() => {
    if (!valid) {
      return undefined;
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      void (async () => {
        setState("loading");
        try {
          const res = await fetch(`/api/preview/${encodeURIComponent(slug)}`, {
            method: "POST",
            headers: { "content-type": "application/json", "x-csrf-token": csrfToken },
            body: JSON.stringify(config),
            signal: ctrl.signal,
          });
          if (res.status === 401) {
            location.assign(LOGIN_URL);
            return;
          }
          if (!res.ok) {
            setState("error");
            return;
          }
          const next = URL.createObjectURL(await res.blob());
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
      })();
    }, 300);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [config, slug, csrfToken, valid]);
  return { url, state };
}

/** 削除の確認 (押したボタンのすぐそばに出す)。 */
function ConfirmDelete({
  slug,
  saving,
  onConfirm,
  onCancel,
}: {
  slug: string;
  saving: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Alert.Root variant="destructive" className="nenga-confirm" role="alert">
      <Alert.Title>{slug}.svg を削除しますか？</Alert.Title>
      <Alert.Description>
        すぐ保存され、この URL は 404 になります。元に戻せません。
      </Alert.Description>
      <div className="nenga-item-actions">
        <Button size="sm" variant="destructive" onClick={onConfirm} disabled={saving}>
          削除する
        </Button>
        <Button size="sm" variant="outline" onClick={onCancel}>
          やめる
        </Button>
      </div>
    </Alert.Root>
  );
}

function NengaEditor({
  saved,
  original,
  login,
  csrfToken,
  saving,
  onSave,
  onCancel,
  onDelete,
  confirmDelete,
}: {
  saved: CardConfig;
  original: CustomCard;
  login: string;
  csrfToken: string;
  saving: boolean;
  onSave: (config: CardConfig) => Promise<Array<string> | null>;
  onCancel: () => void;
  onDelete: () => void;
  confirmDelete: React.ReactNode;
}) {
  const [card, setCard] = useState<CustomCard>(original);
  const [serverErrors, setServerErrors] = useState<Array<string> | null>(null);
  const config = useMemo(() => updateNenga(saved, original.slug, card), [saved, original, card]);
  const validation = useMemo(() => validateCardConfig(config), [config]);
  const index = config.customCards.findIndex((c) => c.slug === card.slug);
  const p = `$.customCards[${index}]`;
  const errors = groupErrors(serverErrors ?? (validation.ok ? [] : validation.errors));
  const dirty = isDirty(original, card);
  const preview = usePreview(config, card.slug, csrfToken, validation.ok);
  const set = (patch: Partial<CustomCard>) => {
    setCard((c) => ({ ...c, ...patch }));
    setServerErrors(null);
  };
  const bodyCount = charCount(card.body);

  useEffect(() => {
    if (!dirty) {
      return undefined;
    }
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [dirty]);

  return (
    <div className="nenga-edit">
      <Card.Root>
        <Card.Header>
          <Card.Title level="2">年賀状を編集</Card.Title>
          <Card.Description>/cards/{card.slug}.svg</Card.Description>
        </Card.Header>
        <Card.Content className="editor-stack">
          <fieldset className="editor-group">
            <legend>文言</legend>
            <TextField
              label="賀詞 (縦書きの見出し)"
              value={card.title}
              max={LIMITS.customTitle}
              errors={errorsAt(errors, `${p}.title`)}
              description="謹賀新年・迎春・賀正など。長いと文字を小さくして 1 列に収めます。"
              onChange={(v) => set({ title: v })}
            />
            <Field.Root
              className="editor-field"
              invalid={bodyCount > LIMITS.customBody || errorsAt(errors, `${p}.body`).length > 0}
            >
              <div className="editor-field-head">
                <Field.Label>本文</Field.Label>
                <span className="editor-counter" aria-hidden="true">
                  {bodyCount}/{LIMITS.customBody}
                </span>
              </div>
              <Textarea
                className="editor-textarea"
                rows={6}
                value={card.body}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                  set({ body: e.currentTarget.value })
                }
              />
              <Field.Description>改行はそのままカードに出ます。</Field.Description>
              <FieldErrorList errors={errorsAt(errors, `${p}.body`)} />
            </Field.Root>
          </fieldset>
          <NengaFields
            card={card}
            path={`${p}.nenga`}
            errors={errors}
            login={login}
            onChange={(nenga) => set({ nenga })}
          />
          <div className="nenga-edit-actions">
            <Button
              disabled={!dirty || !validation.ok || saving}
              onClick={() =>
                void onSave(config).then((errs) => {
                  setServerErrors(errs);
                })
              }
            >
              {saving ? "保存中…" : "保存"}
            </Button>
            <Button variant="outline" onClick={onCancel} disabled={saving}>
              {dirty ? "変更を捨てて一覧へ" : "一覧へ戻る"}
            </Button>
            <Button variant="destructive" onClick={onDelete} disabled={saving}>
              この年賀状を削除
            </Button>
          </div>
          {confirmDelete}
        </Card.Content>
      </Card.Root>
      <aside className="nenga-edit-preview" aria-label="プレビュー">
        <span className="editor-hint">
          プレビュー{dirty ? " (未保存)" : ""}
          {preview.state === "loading" ? "（更新中…）" : ""}
        </span>
        {preview.state === "error" ? (
          <p className="editor-hint">プレビューを表示できませんでした。</p>
        ) : preview.url ? (
          <img src={preview.url} width={NENGA_SIZE.width} alt="年賀状のプレビュー" />
        ) : (
          <div className="nenga-thumb-empty" style={{ width: NENGA_SIZE.width }} />
        )}
      </aside>
    </div>
  );
}

export default function NengaManager({
  login,
  csrfToken,
  initialConfig,
  origin = "",
}: NengaManagerProps) {
  const [saved, setSaved] = useState<CardConfig>(initialConfig);
  const [editing, setEditing] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  // 保存のたびに増やし、一覧の画像を読み直させる
  const [version, setVersion] = useState(0);
  const cards = nengaCards(saved);

  /** 設定全体を保存する。失敗したらエラーの一覧を返す。 */
  const persist = async (config: CardConfig, ok: string): Promise<Array<string> | null> => {
    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch("/api/config", {
        method: "PUT",
        headers: { "content-type": "application/json", "x-csrf-token": csrfToken },
        body: JSON.stringify(config),
      });
      if (res.status === 401) {
        location.assign(LOGIN_URL);
        return null;
      }
      const body = await res.json<{ config?: CardConfig; errors?: Array<string> }>();
      if (res.ok && body.config) {
        setSaved(body.config);
        setVersion((v) => v + 1);
        setNotice({ kind: "ok", text: ok });
        return null;
      }
      setNotice({ kind: "error", text: "保存できませんでした。" });
      return body.errors ?? [`HTTP ${res.status}`];
    } catch (error) {
      setNotice({ kind: "error", text: `保存できませんでした: ${String(error)}` });
      return [String(error)];
    } finally {
      setSaving(false);
    }
  };

  const create = async () => {
    const added = createNenga(saved);
    if (!added) {
      setNotice({
        kind: "error",
        text: `カードは ${LIMITS.customCards} 枚までです。古い年賀状を削除してください。`,
      });
      return;
    }
    const errs = await persist(added.config, "年賀状を作りました。");
    if (errs === null) {
      setEditing(added.slug);
    }
  };

  const remove = async (slug: string) => {
    setConfirming(null);
    const errs = await persist(
      deleteNenga(saved, slug),
      `年賀状 ${slug}.svg を削除しました。README に貼っていた場合は外してください。`,
    );
    if (errs === null && editing === slug) {
      setEditing(null);
    }
  };

  const editingCard = editing ? cards.find((c) => c.slug === editing) : undefined;

  return (
    <div className="editor nenga-manager">
      <header className="editor-header">
        <div className="editor-title">
          <h1>年賀状</h1>
          <Badge variant="outline">{cards.length} 枚</Badge>
        </div>
        <nav className="editor-header-actions">
          <a href="/edit">カード編集へ</a>
          <a href="/">カード一覧へ</a>
          <span className="editor-login">@{login}</span>
        </nav>
      </header>

      {notice ? (
        <Alert.Root variant={notice.kind === "ok" ? undefined : "destructive"} role="status">
          <Alert.Description>{notice.text}</Alert.Description>
        </Alert.Root>
      ) : null}

      {editingCard ? (
        <NengaEditor
          // 保存しても作り直さない (保存中に打った文字を残す。未保存かどうかは保存後の内容と比べる)
          key={editingCard.slug}
          saved={saved}
          original={editingCard}
          login={login}
          csrfToken={csrfToken}
          saving={saving}
          onSave={(config) => persist(config, "年賀状を更新しました。")}
          onCancel={() => setEditing(null)}
          onDelete={() => setConfirming(editingCard.slug)}
          confirmDelete={
            confirming === editingCard.slug ? (
              <ConfirmDelete
                slug={confirming}
                saving={saving}
                onConfirm={() => void remove(editingCard.slug)}
                onCancel={() => setConfirming(null)}
              />
            ) : null
          }
        />
      ) : (
        <>
          <div className="nenga-toolbar">
            <Button onClick={() => void create()} disabled={saving}>
              ＋ 新しい年賀状を作る
            </Button>
            <span className="editor-hint">
              作るとすぐ保存され、/cards/〈名前〉.svg で配信されます。
            </span>
          </div>
          {cards.length === 0 ? (
            <p className="editor-hint">まだ年賀状はありません。</p>
          ) : (
            <ul className="nenga-list">
              {cards.map((c) => {
                const n = resolveNenga(c, { login });
                return (
                  <li key={c.slug}>
                    <Card.Root className="nenga-item">
                      <img
                        className="nenga-thumb"
                        src={`/cards/${c.slug}.svg?v=${version}`}
                        width={NENGA_SIZE.width / 2}
                        height={NENGA_SIZE.height / 2}
                        alt={c.title}
                      />
                      <div className="nenga-item-body">
                        <strong>{c.title}</strong>
                        <span className="editor-hint">
                          {n.year} 年 ({reiwaLabel(n.year)}・{zodiacOf(n.year)}) · {c.slug}.svg
                        </span>
                        <code className="editor-code">{readmeImgTag(origin, c)}</code>
                        {confirming === c.slug ? (
                          <ConfirmDelete
                            slug={c.slug}
                            saving={saving}
                            onConfirm={() => void remove(c.slug)}
                            onCancel={() => setConfirming(null)}
                          />
                        ) : (
                          <div className="nenga-item-actions">
                            <Button size="sm" onClick={() => setEditing(c.slug)}>
                              編集
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => setConfirming(c.slug)}
                              disabled={saving}
                            >
                              削除
                            </Button>
                          </div>
                        )}
                      </div>
                    </Card.Root>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
