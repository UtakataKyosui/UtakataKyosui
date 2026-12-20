import { Card } from "@utakata-ui/react";
import { renderToStaticMarkup } from "react-dom/server";

export const CARD_NAMES = ["card", "stats", "languages", "streak"] as const;
export type CardName = (typeof CARD_NAMES)[number];

export const SVG_HEADERS = {
  "Content-Type": "image/svg+xml; charset=utf-8",
  "Cache-Control": "public, max-age=1800, s-maxage=1800",
} as const;

/** `stats.svg` → `stats`。未知の名前や拡張子違いは null。 */
export function parseCardName(file: string): CardName | null {
  const match = /^([a-z]+)\.svg$/.exec(file);
  if (!match) {
    return null;
  }
  return CARD_NAMES.find((n) => n === match[1]) ?? null;
}

const WIDTH = 495;
const HEIGHT = 195;

/** プレースホルダー SVG。本描画は #9 で置き換える。 */
export function renderPlaceholderSvg(name: CardName): string {
  const html = renderToStaticMarkup(
    <>
      <Card.Root>
        <Card.Header>
          <Card.Title level="2">{name}</Card.Title>
        </Card.Header>
        <Card.Content>Coming soon — UtakataKyosui card</Card.Content>
      </Card.Root>
    </>,
  );
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img" aria-label="${name} card">
<rect width="100%" height="100%" rx="12" fill="#1f2335"/>
<text x="24" y="44" fill="#c0caf5" font-family="sans-serif" font-size="20">${name} (placeholder)</text>
<foreignObject x="0" y="60" width="${WIDTH}" height="${HEIGHT - 60}"><div xmlns="http://www.w3.org/1999/xhtml">${html}</div></foreignObject>
</svg>`;
}
