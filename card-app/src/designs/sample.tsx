// 描画レイヤーの動作確認用サンプルカード。各カード (#11〜#14) はこの形をなぞって作る。
import { Badge, Card } from "@utakata-ui/react";
import { anim, delay } from "../render/motion";
import { renderSvgCard } from "../render/svg";

export const SAMPLE_SIZE = { width: 495, height: 195 } as const;

const css = `
.accent{height:3px;border-radius:999px;background:linear-gradient(90deg,var(--ui-chart-series-1),var(--ui-chart-series-4),var(--ui-chart-series-5),var(--ui-chart-series-1))}
.sample{height:100%}
.badges{display:flex;gap:8px;flex-wrap:wrap}
`;

export function renderSampleSvg(label: string): string {
  return renderSvgCard(
    <Card.Root className="sample">
      <div className={`accent ${anim.shimmer}`} />
      <Card.Header>
        <Card.Title level="2" className={anim.fadeUp} style={delay(0)}>
          {label}
        </Card.Title>
        <Card.Description className={anim.fadeUp} style={delay(1)}>
          Rendered from Utakata-UI components — coming soon
        </Card.Description>
      </Card.Header>
      <Card.Footer className="badges">
        {["React", "Cloudflare Workers", "Void"].map((t, i) => (
          <Badge key={t} variant="subtle" className={anim.fadeUp} style={delay(i + 2)}>
            {t}
          </Badge>
        ))}
      </Card.Footer>
    </Card.Root>,
    { ...SAMPLE_SIZE, title: `${label} card (UtakataKyosui)`, css },
  );
}
