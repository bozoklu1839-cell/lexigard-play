import { RelicDef, ShapeMatrix, StageConfig, TileColor } from './types';

export const BOARD_SIZE = 8;
export const MAX_RELICS = 5;

export const TILE_COLORS: TileColor[] = [
  'ruby',
  'sapphire',
  'emerald',
  'amber',
  'amethyst',
];

export const TILE_PALETTE: Record<
  TileColor,
  {
    label: string;
    bg: string;
    bgHex: string;
    lightHex: string;
    darkHex: string;
    border: string;
    text: string;
    emoji: string;
  }
> = {
  ruby: {
    label: 'Yakut',
    bg: 'bg-gradient-to-br from-[#DF485A] via-[#C42D41] to-[#8F1C2D]',
    bgHex: '#D63D50',
    lightHex: '#FF8594',
    darkHex: '#7A1624',
    border: 'border-[#F27A88]/40',
    text: 'text-[#FF8C9A]',
    emoji: '🟥',
  },
  sapphire: {
    label: 'Safir',
    bg: 'bg-gradient-to-br from-[#4382EB] via-[#275EC2] to-[#1A3F8A]',
    bgHex: '#316FD6',
    lightHex: '#82B1FF',
    darkHex: '#153473',
    border: 'border-[#7AAAF8]/40',
    text: 'text-[#7DB3FF]',
    emoji: '🟦',
  },
  emerald: {
    label: 'Zümrüt',
    bg: 'bg-gradient-to-br from-[#27B27B] via-[#178759] to-[#0E5B3B]',
    bgHex: '#1E9A68',
    lightHex: '#6CE3B2',
    darkHex: '#0A472E',
    border: 'border-[#61D6A5]/40',
    text: 'text-[#5CE0A8]',
    emoji: '🟩',
  },
  amber: {
    label: 'Kehribar',
    bg: 'bg-gradient-to-br from-[#E4B455] via-[#C68E2E] to-[#8A5D16]',
    bgHex: '#D49E3C',
    lightHex: '#F9DC97',
    darkHex: '#6E4910',
    border: 'border-[#F2CF82]/45',
    text: 'text-[#F4CB78]',
    emoji: '🟨',
  },
  amethyst: {
    label: 'Ametist',
    bg: 'bg-gradient-to-br from-[#9D6BF0] via-[#7A44CF] to-[#522896]',
    bgHex: '#8854DC',
    lightHex: '#CAA8FF',
    darkHex: '#3E1C75',
    border: 'border-[#BE99F9]/40',
    text: 'text-[#C29EFF]',
    emoji: '🟪',
  },
};

export interface ShapeDefinition {
  key: string;
  matrix: ShapeMatrix;
  weight: number;
  heavy?: boolean;
}

export const SHAPE_LIBRARY: ShapeDefinition[] = [
  { key: 'dot', matrix: [[1]], weight: 7 },
  { key: 'domino_h', matrix: [[1, 1]], weight: 10 },
  { key: 'domino_v', matrix: [[1], [1]], weight: 10 },
  { key: 'tri_h', matrix: [[1, 1, 1]], weight: 11 },
  { key: 'tri_v', matrix: [[1], [1], [1]], weight: 11 },
  { key: 'corner_sm', matrix: [[1, 1], [1, 0]], weight: 11 },
  { key: 'square_2', matrix: [[1, 1], [1, 1]], weight: 12 },
  { key: 'line_4h', matrix: [[1, 1, 1, 1]], weight: 8, heavy: true },
  { key: 'line_4v', matrix: [[1], [1], [1], [1]], weight: 8, heavy: true },
  { key: 'l_tetro', matrix: [[1, 0], [1, 0], [1, 1]], weight: 9 },
  { key: 'j_tetro', matrix: [[0, 1], [0, 1], [1, 1]], weight: 9 },
  { key: 't_tetro', matrix: [[1, 1, 1], [0, 1, 0]], weight: 9 },
  { key: 's_tetro', matrix: [[0, 1, 1], [1, 1, 0]], weight: 7 },
  { key: 'z_tetro', matrix: [[1, 1, 0], [0, 1, 1]], weight: 7 },
  { key: 'rect_2x3', matrix: [[1, 1, 1], [1, 1, 1]], weight: 4, heavy: true },
  { key: 'big_l', matrix: [[1, 0, 0], [1, 0, 0], [1, 1, 1]], weight: 5, heavy: true },
  { key: 'line_5h', matrix: [[1, 1, 1, 1, 1]], weight: 4, heavy: true },
  { key: 'plus_5', matrix: [[0, 1, 0], [1, 1, 1], [0, 1, 0]], weight: 4, heavy: true },
  { key: 'square_3', matrix: [[1, 1, 1], [1, 1, 1], [1, 1, 1]], weight: 2, heavy: true },
];

export const RELICS: RelicDef[] = [
  {
    id: 'cross_lens',
    name: 'Çift Kesişim Merceği',
    rarity: 'rare',
    cost: 6,
    summary: 'Satır + Sütun kesişiminde ×2.2 çarpan',
    detail: 'Tek hamlede hem yatay satır hem dikey sütun kırıldığında toplam çarpan ×2.2 katlanır.',
    tag: 'Kesişim',
  },
  {
    id: 'ruby_furnace',
    name: 'Yakut Fırını',
    rarity: 'common',
    cost: 4,
    summary: 'Her kırılan Yakut taşı +25 puan ve +0.2×',
    detail: 'Temizlenen her Yakut (kırmızı) kare ekstra temel puan ve kümülatif çarpan kazandırır.',
    tag: 'Yakut',
  },
  {
    id: 'sapphire_tide',
    name: 'Safir Akıntısı',
    rarity: 'common',
    cost: 4,
    summary: 'Her kırılan Safir taşı +25 puan ve +0.2×',
    detail: 'Temizlenen her Safir (mavi) kare ekstra temel puan ve kümülatif çarpan kazandırır.',
    tag: 'Safir',
  },
  {
    id: 'emerald_bloom',
    name: 'Zümrüt Filizi',
    rarity: 'common',
    cost: 4,
    summary: 'Her kırılan Zümrüt taşı +25 puan ve +0.2×',
    detail: 'Temizlenen her Zümrüt (yeşil) kare ekstra temel puan ve kümülatif çarpan kazandırır.',
    tag: 'Zümrüt',
  },
  {
    id: 'combo_reactor',
    name: 'Kombo Reaktörü',
    rarity: 'rare',
    cost: 6,
    summary: 'Kombo serisi 2+ iken her seviye +0.8×',
    detail: 'Üst üste temizleme yaptığın her turda kombo çarpanı katlanarak yükselir.',
    tag: 'Seri',
  },
  {
    id: 'bomb_engineer',
    name: 'Bomba Mühendisi',
    rarity: 'epic',
    cost: 8,
    summary: '2+ hat kırınca tahtaya otomatik Bomba doğar',
    detail: 'Tek hamlede en az 2 satır veya sütun temizlediğinde rastgele bir taş 3×3 Bombaya dönüşür ve +150 puan verir.',
    tag: 'Patlayıcı',
  },
  {
    id: 'monochrome_master',
    name: 'Tek Renk Ustası',
    rarity: 'epic',
    cost: 7,
    summary: 'Aynı renkten 5+ taş kırılırsa ×2.5 çarpan',
    detail: 'Bir hamlede aynı renkten en az 5 kare temizlendiğinde skor ×2.5 çarpan kazanır.',
    tag: 'Renk',
  },
  {
    id: 'architect_compass',
    name: 'Mimarın Pergeli',
    rarity: 'common',
    cost: 5,
    summary: 'Kenar karelerini kırmak +15 puan ve +1 Altın',
    detail: 'Tahtanın en dış çerçevesindeki kareler temizlendiğinde ekstra puan ve her hamlede +1 Altın verir.',
    tag: 'Ekonomi',
  },
  {
    id: 'ice_breaker',
    name: 'Buz Kırıcı',
    rarity: 'common',
    cost: 4,
    summary: 'Buzlu taş kırınca +120 puan ve +0.7×',
    detail: 'Buzul tabakasını çatlatmak veya parçalamak yüksek temel puan ve çarpan verir.',
    tag: 'Engel',
  },
  {
    id: 'minimalist',
    name: 'Minimalist Denge',
    rarity: 'common',
    cost: 5,
    summary: '1–3 karelik parça yerleştirince +1 Altın',
    detail: 'Küçük blokları stratejik yerleştirmek her hamlede +1 Altın ve temizlikte +0.6× çarpan sağlar.',
    tag: 'Ekonomi',
  },
  {
    id: 'titan_appetite',
    name: 'Dev İştahı',
    rarity: 'rare',
    cost: 6,
    summary: '5+ karelik büyük parça ile temizlik ×1.8',
    detail: 'Büyük polomino bloklarla satır/sütun kırdığında skor ×1.8 katlanır.',
    tag: 'Ağır Blok',
  },
  {
    id: 'last_breath',
    name: 'Son Nefes',
    rarity: 'rare',
    cost: 5,
    summary: 'Son 3 hamlede tüm temizlemeler ×2.4',
    detail: 'Kalan hamle sayısı 3 veya daha azken yapılan her temizleme devasa ×2.4 çarpan alır.',
    tag: 'Kritik',
  },
  {
    id: 'prism_resonance',
    name: 'Prizma Rezonansı',
    rarity: 'epic',
    cost: 8,
    summary: '4+ farklı renk tek hamlede kırılırsa +400 puan & ×1.8',
    detail: 'Aynı hamlede en az 4 farklı renk temizlediğinde gökkuşağı rezonansı tetiklenir.',
    tag: 'Gökkuşağı',
  },
  {
    id: 'chain_amplifier',
    name: 'Zincir Çoğaltıcı',
    rarity: 'epic',
    cost: 8,
    summary: 'Özel taş patlamalarında ×2.0 çarpan',
    detail: 'Bomba, Lazer veya Prizma Kristali tetiklendiğinde her özel taş için çarpan ×2.0 katlanır.',
    tag: 'Zincir',
  },
];

export const RELIC_MAP: Record<string, RelicDef> = Object.fromEntries(
  RELICS.map((r) => [r.id, r])
);

export function getStageConfig(stage: number): StageConfig {
  const configs: StageConfig[] = [
    {
      stage: 1,
      title: 'Bazalt Eşiği',
      targetScore: 420,
      moves: 12,
      iceCount: 0,
      starterSpecials: [],
      isBoss: false,
      bossModifier: 'NONE',
      rewardGold: 5,
    },
    {
      stage: 2,
      title: 'Kırağı Damarı',
      targetScore: 950,
      moves: 13,
      iceCount: 3,
      starterSpecials: ['bomb'],
      isBoss: false,
      bossModifier: 'NONE',
      rewardGold: 6,
    },
    {
      stage: 3,
      title: 'Buzul Çekirdeği',
      targetScore: 1800,
      moves: 14,
      iceCount: 4,
      starterSpecials: ['laser_h'],
      isBoss: true,
      bossModifier: 'FROST_PULSE',
      bossName: 'Boss: Buzul Nabzı',
      bossDescription: 'Her 3 hamlede tahtadaki 1 taş donarak buz katmanı kazanır.',
      rewardGold: 9,
    },
    {
      stage: 4,
      title: 'Kromatik Fırın',
      targetScore: 2900,
      moves: 14,
      iceCount: 4,
      starterSpecials: ['bomb', 'laser_v'],
      isBoss: false,
      bossModifier: 'NONE',
      rewardGold: 7,
    },
    {
      stage: 5,
      title: 'Prizma Galerisi',
      targetScore: 4400,
      moves: 15,
      iceCount: 5,
      starterSpecials: ['prism'],
      isBoss: false,
      bossModifier: 'NONE',
      rewardGold: 8,
    },
    {
      stage: 6,
      title: 'Kilitli Mekanizma',
      targetScore: 6800,
      moves: 15,
      iceCount: 5,
      starterSpecials: ['bomb', 'prism'],
      isBoss: true,
      bossModifier: 'LOCKED_SLOT_ONE',
      bossName: 'Boss: Sabit Çark',
      bossDescription: '1. yuvadaki blok döndürülemez. Her satır temizliği ekstra +25% bonus verir.',
      rewardGold: 11,
    },
    {
      stage: 7,
      title: 'Obsidyen Kule',
      targetScore: 10200,
      moves: 16,
      iceCount: 6,
      starterSpecials: ['laser_h', 'laser_v'],
      isBoss: false,
      bossModifier: 'NONE',
      rewardGold: 9,
    },
    {
      stage: 8,
      title: 'Ağır Taşlar Odası',
      targetScore: 15000,
      moves: 16,
      iceCount: 6,
      starterSpecials: ['bomb', 'prism'],
      isBoss: true,
      bossModifier: 'HEAVY_WEIGHT',
      bossName: 'Boss: Titan Ağırlığı',
      bossDescription: 'Büyük bloklar çok daha sık gelir. Her temizlikte ekstra +0.5× çarpan kazanırsın.',
      rewardGold: 14,
    },
  ];

  if (stage <= configs.length) {
    return configs[stage - 1];
  }

  // Endless prestige scaling beyond stage 8
  const extra = stage - configs.length;
  const isBoss = stage % 3 === 0;
  const bossCycle: StageConfig['bossModifier'][] = ['FROST_PULSE', 'LOCKED_SLOT_ONE', 'HEAVY_WEIGHT'];
  const bossMod = isBoss ? bossCycle[(Math.floor(stage / 3) - 1) % bossCycle.length] : 'NONE';
  return {
    stage,
    title: `Zirve Aşaması ${stage}`,
    targetScore: Math.round(15000 * Math.pow(1.48, extra)),
    moves: 16 + Math.min(4, Math.floor(extra / 2)),
    iceCount: Math.min(9, 6 + Math.floor(extra / 2)),
    starterSpecials: ['bomb', 'prism'],
    isBoss,
    bossModifier: bossMod,
    bossName: isBoss
      ? bossMod === 'FROST_PULSE'
        ? 'Boss: Buzul Nabzı'
        : bossMod === 'LOCKED_SLOT_ONE'
        ? 'Boss: Sabit Çark'
        : 'Boss: Titan Ağırlığı'
      : undefined,
    bossDescription: isBoss
      ? bossMod === 'FROST_PULSE'
        ? 'Her 3 hamlede 1 taş buzlanır.'
        : bossMod === 'LOCKED_SLOT_ONE'
        ? '1. yuvadaki parça döndürülemez (+25% hat bonusu).'
        : 'Büyük blok ağırlığı artar (+0.5× hat çarpanı).'
      : undefined,
    rewardGold: isBoss ? 14 : 10,
  };
}

export interface MarketTrendGame {
  rank: string;
  name: string;
  studio: string;
  genre: string;
  whyViral: string;
  kromaxEvolution: string;
}

export const MARKET_TREND_GAMES: MarketTrendGame[] = [
  {
    rank: '01',
    name: 'Block Blast!',
    studio: 'Hungry Studio',
    genre: '8×8 Yerçekimsiz Blok Yerleştirme',
    whyViral: 'Süre baskısı olmadan akıcı kombo kırılmaları, tatmin edici görsel/ses geri bildirimi ve kısa video kliplerde dev zincir temizlikleri.',
    kromaxEvolution: '8×8 çekirdek oynanışa Depo (Hold) yuvası, enerjiyle Döndürme, kırılacak hatların canlı önizlemesi ve stratejik engel katmanları eklendi.',
  },
  {
    rank: '02',
    name: 'Balatro',
    studio: 'LocalThunk',
    genre: 'Roguelike Sinerji & Çarpan İnşası',
    whyViral: 'Kural büken Joker kartları, aşamalı skor hedefleri ve "sistemi kırdım" hissi veren katlanarak büyüyen puan ekran görüntüleri.',
    kromaxEvolution: '14 benzersiz Tılsım (Relik), aşama arası Sinerji Atölyesi (Mağaza), Altın ekonomisi ve canlı (Temel × Çarpan) skor patlama motoru entegre edildi.',
  },
  {
    rank: '03',
    name: 'Royal Match / Royal Kingdom',
    studio: 'Dream Games',
    genre: 'Yüksek Tempolu Renk & Patlayıcı Bulmaca',
    whyViral: 'Bomba, roket ve prizma taşlarının zincirleme reaksiyonları, katmanlı tahta engelleri ve pürüzsüz animasyon akışı.',
    kromaxEvolution: '5+ aynı renk temasında otomatik Renk Füzyonu ile 3×3 Bomba, Satır/Sütun Lazeri ve Tüm Rengi Silen Prizma Kristali doğar; Buzul taşları strateji katar.',
  },
  {
    rank: '04',
    name: 'Color Block Jam & Screw Jam',
    studio: 'Rollic Games',
    genre: 'Renk Organizasyonu & ASMR Tatmin',
    whyViral: 'Karmaşık tahtayı adım adım çözme gerilimi ve her hamlede keskin, dokunsal ASMR ses geri bildirimi.',
    kromaxEvolution: 'Web Audio API ile sentezlenmiş dokunsal seramik vuruşlar, yükselen pentatonik kombo akorları ve Çekiç/Renk Değiştirici taktik araçları sunuldu.',
  },
  {
    rank: '05',
    name: 'NYT Connections & Wordle',
    studio: 'New York Times Games',
    genre: 'Günlük Ortak Bulmaca & Sosyal Paylaşım',
    whyViral: 'Herkesin her gün birebir aynı bulmacayı çözmesi ve tek tıkla kopyalanan emoji sonuç kartlarıyla organik topluluk yayılımı.',
    kromaxEvolution: 'Tarihe kilitli deterministik "Günlük Meydan Okuma" modu (aynı gün tüm oyunculara aynı 20 hamlelik blok dizisi ve başlangıç tılsımları) + kopyalanabilir Skor Kartı eklendi.',
  },
];
