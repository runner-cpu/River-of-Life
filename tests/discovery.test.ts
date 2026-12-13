import { describe, it, expect } from 'vitest';
import { layoutHotspots } from '../src/scene/hotspot-layout';
import { species } from '../src/content/species';
import { inquiries } from '../src/content/inquiries';
import { buildSpeciesIndex } from '../src/core/species-search';
import { parseExhibit, exhibitURL } from '../src/core/exhibit-links';

describe('museum discovery', () => {
  const search = buildSpeciesIndex(species);
  it('matches full-width latin names and combines habitat, diet and geological period', () => {
    expect(search('  ＴＹＲＡＮＮＯＳＡＵＲＵＳ   rex  ').map(s => s.id)).toEqual(['tyrannosaurus']);
    expect(search('白垩 海洋 有鳞 捕食').map(s => s.id)).toContain('mosasaurus');
    expect(search('恐龙 植食').map(s => s.id)).toContain('stegosaurus');
    expect(search('恐龙').map(s => s.id)).not.toContain('mosasaurus');
    expect(search('　 ')).toEqual(species);
    expect(search('始祖鸟 寒武纪')).toEqual([]);
  });
  it('separates individual periods inside a combined chapter', () => {
    const names = (query: string) => search(query).map(s => s.name);
    expect(names('侏罗纪')).toEqual(['迷惑龙', '剑龙', '始祖鸟']);
    expect(names('白垩纪')).toEqual(['霸王龙', '三角龙', '沧龙']);
    expect(names('晚侏罗世 植食')).toEqual(['迷惑龙', '剑龙']);
    expect(names('泥盆纪')).toContain('提塔利克鱼');
    expect(names('二叠纪')).toContain('水龙兽');
    expect(names('寒武纪')).toEqual(species.filter(s => s.chapter === 2).map(s => s.name));
    expect(names('寒武')).not.toContain('蓝细菌');
    expect(names('前寒武纪')).toEqual(species.filter(s => s.chapter === 1).map(s => s.name));
    expect(names('始新世')).toEqual(['始祖马', '龙王鲸']);
    expect(names('古近纪')).toEqual(['始祖马', '巨犀', '龙王鲸']);
    expect(names('新近纪')).toContain('巨齿鲨');
    expect(names('第四纪')).toContain('渡渡鸟');
    expect(names('第四纪')).not.toContain('巨齿鲨');
  });
  it('understands common diet aliases and literal unrecognized input', () => {
    expect(search('白垩纪 食肉').map(s => s.id)).toEqual(['tyrannosaurus']);
    expect(search('食草 恐龙')).toEqual(search('恐龙 植食'));
    expect(search('constructor')).toEqual([]);
  });
  it('limits links to published exhibits or curated inquiries, without query or personal data', () => {
    for (const [kind, items] of [['species',species],['inquiry',inquiries]] as const) {
      for (const {id} of items) {
        const url = exhibitURL({kind,id}, 'https://example.org/museum/?name=someone#other');
        expect(url).toBe(`https://example.org/museum/#${kind}/${id}`);
        expect(parseExhibit(new URL(url).hash, species)).toEqual({kind,id});
      }
    }
    for (const hash of ['#journey','#species/unknown','#inquiry/invalid','#species/mosasaurus/extra','#inquiry/%','#species/archaeopteryx?name=user']) {
      expect(parseExhibit(hash, species)).toBeUndefined();
    }
    expect(parseExhibit('#species/mosasaurus', [])).toBeUndefined();
  });
  it('keeps six projected names outside measured title and tool areas, including the selected one', () => {
    const labels = Array.from({length:6},(_,i)=>({x:i%2 ? 270 : 100,y:i*20+15,width:100,height:36,selected:i===3}));
    const reserved = [{x:110,y:55,width:220,height:110},{x:144,y:394,width:288,height:52}];
    const boxes = layoutHotspots(labels,288,420,reserved);
    boxes.forEach((a,i) => {
      expect(a.x-a.width/2).toBeGreaterThanOrEqual(8);
      expect(a.x+a.width/2).toBeLessThanOrEqual(280);
      for (const b of [...reserved, ...boxes.slice(i+1)]) {
        expect(Math.abs(a.x-b.x)>=(a.width+b.width)/2+5 || Math.abs(a.y-b.y)>=(a.height+b.height)/2+5).toBe(true);
      }
    });
  });
});
