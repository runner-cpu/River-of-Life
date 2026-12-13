import type { Source } from '../core/types';

function burgessShale(taxon: string, scope: string): Source {
  return {
    title: `${taxon} — The Burgess Shale, Royal Ontario Museum`,
    url: `https://burgess-shale.rom.on.ca/fossils/${taxon.toLowerCase().replaceAll(' ', '-')}/`,
    level: 'B', checked: '2026-12-13', scope: `“Morphology”段核对了${scope}`,
  };
}

// Scope records the passages checked; adding an institution does not certify a whole card.
export const learningSources: Record<string, Source> = {
  anomalocaris: burgessShale('Anomalocaris canadensis', '侧向游泳叶、成对的分节前附肢与眼部。猎物偏好与体长估算需另查。'),
  opabinia: burgessShale('Opabinia regalis', '五只眼睛和长吻末端的抓握结构。文中体长不含长吻。'),
  pikaia: burgessShale('Pikaia gracilens', '细长身体和解释为肌节的分段结构。不能由此确定直系祖先。'),
  wiwaxia: burgessShale('Wiwaxia corrugata', '插在体壁上的鳞片状骨片和背刺。材料成分与亲缘位置需另查。'),
  hallucigenia: burgessShale('Hallucigenia sparsa', '背刺与带爪的附肢。防护功能属于解释，食性仍需查证。'),
  archaeopteryx: {
    title: 'What were the first birds like? — Natural History Museum',
    url: 'https://www.nhm.ac.uk/discover/what-were-the-first-birds-like.html',
    level: 'B', checked: '2026-11-12',
    scope: '“What did the earliest bird-like animals look like?”：羽毛、牙齿、长骨尾与有爪前肢；不覆盖本卡全部年代与尺寸。',
  },
  mosasaurus: {
    title: 'What is a mosasaur? — Natural History Museum',
    url: 'https://www.nhm.ac.uk/discover/what-is-a-mosasaur.html',
    level: 'B', checked: '2026-11-12',
    scope: '“Is a Mosasaurus a dinosaur?”：沧龙属于有鳞类海生爬行动物，分类依据含头骨特征；不覆盖本卡体长估值。',
  },
  tiktaalik: {
    title: 'Tiktaalik’s internal anatomy — University of Chicago',
    url: 'https://chronicle.uchicago.edu/081023/tiktaalik.shtml',
    level: 'B', checked: '2026-11-12',
    scope: '2008 年报道第 2—4 正文段：鳍、鳞片与颈部等特征组合；不证明它是人类的直接祖先。',
  },
};

export type LearningSourceRef = keyof typeof learningSources;
