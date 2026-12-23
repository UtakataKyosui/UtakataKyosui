// `/`: 配信中のカードの一覧。画像・README 用タグのコピー・編集画面への入口。
import "@utakata-ui/react/styles.css";
import "../src/home/home.css";
import { Badge, Button, Card } from "@utakata-ui/react";
import { useState } from "react";
import type { GalleryItem } from "../src/home/gallery";
import { galleryImgTag } from "../src/home/gallery";
import type { Props } from "./index.server";

function GalleryCard({ item, origin }: { item: GalleryItem; origin: string }) {
  const [copied, setCopied] = useState(false);
  const tag = galleryImgTag(origin, item);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(tag);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // コピーできない環境ではタグを選択してもらう
    }
  };
  return (
    <li className="home-item">
      <Card.Root>
        <Card.Header className="home-item-head">
          <Card.Title level="2">{item.label}</Card.Title>
          <Badge variant="outline">{item.kind}</Badge>
        </Card.Header>
        <Card.Content className="home-item-body">
          <a href={`/cards/${item.name}.svg`} className="home-preview">
            <img
              src={`/cards/${item.name}.svg`}
              width={item.width}
              alt={item.label}
              loading="lazy"
            />
          </a>
          <code className="home-tag">{tag}</code>
          <div className="home-actions">
            <Button size="sm" variant="outline" onClick={() => void copy()}>
              {copied ? "コピーしました" : "<img> タグをコピー"}
            </Button>
            <span className="home-file">/cards/{item.name}.svg</span>
          </div>
        </Card.Content>
      </Card.Root>
    </li>
  );
}

export default function HomePage({ items, origin }: Props) {
  return (
    <main className="home">
      <header className="home-header">
        <div>
          <h1>Cards</h1>
          <p>GitHub の README に貼れる SVG カードの一覧です。</p>
        </div>
        <div className="home-header-actions">
          <a className="home-link" href="/xmas">
            クリスマスカードを管理
          </a>
          <a className="home-link" href="/nenga">
            年賀状を管理
          </a>
          <a className="home-edit" href="/edit">
            編集する
          </a>
        </div>
      </header>
      <ul className="home-grid">
        {items.map((item) => (
          <GalleryCard key={item.name} item={item} origin={origin} />
        ))}
      </ul>
    </main>
  );
}
