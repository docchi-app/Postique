// Stub for builder B1: B2's page replaces this file.
import { useEffect, useRef } from 'react';
import { SPLIT, type Side } from './homeSplit';
import { newDraft } from './Editor';
import { sampleImgs } from '../engine/samples';
import { renderSlide } from '../engine/design/slide';

export type PageFrom = { canvas: HTMLCanvasElement; rect: DOMRect } | null;
type Props = {
  id: string;
  side: Side;
  depth: number;
  from: PageFrom;
  onUse: (el: HTMLCanvasElement | null) => void;
  onOpen: (id: string, depth: number, card: HTMLElement) => void;
  onBack: () => void;
  onAll: () => void;
};

export function TemplatePage({ id, side, depth, onUse, onOpen, onBack, onAll }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const list = SPLIT[side];
  const at = list.findIndex((c) => c.t.id === id);
  const more = [list[(at + 1) % list.length], list[(at + 2) % list.length]];
  useEffect(() => {
    const t = list[at]?.t;
    const c = ref.current;
    if (!t || !c) return;
    c.width = 270;
    c.height = 360;
    const d = newDraft(t);
    try {
      renderSlide(c, { template: t, photos: sampleImgs(t.samples, 'thumb'), text: d.text, accent: d.accent, watermark: false, grid: d.grid }, 0);
    } catch {
      c.getContext('2d')?.fillRect(0, 0, 270, 360);
    }
  }, [id]);
  return (
    <div className="tplpage" style={{ padding: 16, paddingBottom: 120, minHeight: '150vh' }}>
      <button className="tp-back" aria-label="Back" style={{ width: 44, height: 44 }} onClick={onBack}>
        ←
      </button>
      <h1>{list[at]?.name[0] ?? id}</h1>
      <canvas ref={ref} className="tp-shot" style={{ width: 200, display: 'block' }} />
      {more.map((c) => (
        <button key={c.t.id} className="card" data-tid={c.t.id} style={{ display: 'block', height: 80, width: '100%' }} onClick={(e) => onOpen(c.t.id, depth, e.currentTarget)}>
          {c.name[0]}
        </button>
      ))}
      <button className="tp-all" style={{ height: 44 }} onClick={onAll}>
        See all templates
      </button>
      <button className="tp-use" style={{ position: 'fixed', left: 16, right: 16, bottom: 16, height: 52 }} onClick={() => onUse(ref.current)}>
        Use this template
      </button>
    </div>
  );
}
