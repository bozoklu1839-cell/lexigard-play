export type PlanetId =
  | 'mercury'
  | 'venus'
  | 'earth'
  | 'mars'
  | 'jupiter'
  | 'saturn'
  | 'uranus'
  | 'neptune'
  | 'pluto';

export interface PlanetDef {
  id: PlanetId;
  order: number; // 1..9
  name: string;
  label: string; // e.g. "4 · Mars"
  orbitRxRatio: number; // fraction of half-width
  orbitRyRatio: number; // fraction of half-height
  orbitSpeed: number; // rad/s base
  radius: number;
  colors: [string, string, string];
  hasRings?: boolean;
  ringTilt?: number;
  ringColor?: string;
  hasStripes?: boolean;
  hasContinents?: boolean;
  hasCraters?: boolean;
  hasRedSpot?: boolean;
  subtitle: string;
  fact: string;
}

export const SOLAR_PLANETS: PlanetDef[] = [
  {
    id: 'mercury',
    order: 1,
    name: 'Merkür',
    label: '1 · Merkür',
    orbitRxRatio: 0.21,
    orbitRyRatio: 0.20,
    orbitSpeed: 0.56,
    radius: 11,
    colors: ['#F1F5F9', '#94A3B8', '#475569'],
    hasCraters: true,
    subtitle: "Güneş'e en yakın ve en küçük gezegen",
    fact: 'Güneş etrafında 88 günde döner; atmosferi olmadığı için gece-gündüz sıcaklık farkı çok yüksektir.',
  },
  {
    id: 'venus',
    order: 2,
    name: 'Venüs',
    label: '2 · Venüs',
    orbitRxRatio: 0.30,
    orbitRyRatio: 0.29,
    orbitSpeed: -0.45,
    radius: 13,
    colors: ['#FEF08A', '#EAB308', '#A16207'],
    hasStripes: true,
    subtitle: 'Çoban Yıldızı · En sıcak gezegen',
    fact: 'Yoğun sera etkisiyle 460°C’yi aşar ve kendi ekseninde saat yönünde (ters) döner.',
  },
  {
    id: 'earth',
    order: 3,
    name: 'Dünya',
    label: '3 · Dünya',
    orbitRxRatio: 0.39,
    orbitRyRatio: 0.38,
    orbitSpeed: 0.38,
    radius: 14,
    colors: ['#7DD3FC', '#2563EB', '#1E3A8A'],
    hasContinents: true,
    subtitle: 'Yaşam barındıran Mavi Gezegen',
    fact: 'Yüzeyinin %71’i sularla kaplıdır ve tek doğal uydusu Ay’dır.',
  },
  {
    id: 'mars',
    order: 4,
    name: 'Mars',
    label: '4 · Mars',
    orbitRxRatio: 0.48,
    orbitRyRatio: 0.47,
    orbitSpeed: -0.32,
    radius: 13.5,
    colors: ['#FDBA74', '#EA580C', '#9A3412'],
    hasCraters: true,
    subtitle: 'Kızıl Gezegen · Olimpos Dağı',
    fact: 'Demir oksit tozuyla kızıl görünür; Phobos ve Deimos uydularına ve Olimpos volkanına sahiptir.',
  },
  {
    id: 'jupiter',
    order: 5,
    name: 'Jüpiter',
    label: '5 · Jüpiter',
    orbitRxRatio: 0.60,
    orbitRyRatio: 0.59,
    orbitSpeed: 0.25,
    radius: 19,
    colors: ['#FDE68A', '#D97706', '#78350F'],
    hasStripes: true,
    hasRedSpot: true,
    subtitle: 'En büyük gaz devi · Büyük Kırmızı Leke',
    fact: 'Güneş Sisteminin en büyük gezegenidir; Europa ve Ganymede uydularıyla dev fırtınalara sahiptir.',
  },
  {
    id: 'saturn',
    order: 6,
    name: 'Satürn',
    label: '6 · Satürn',
    orbitRxRatio: 0.70,
    orbitRyRatio: 0.69,
    orbitSpeed: -0.21,
    radius: 17,
    colors: ['#FEF3C7', '#D4A359', '#854D0E'],
    hasRings: true,
    ringTilt: -0.24,
    ringColor: 'rgba(253, 230, 138, 0.85)',
    hasStripes: true,
    subtitle: 'Dev halkalı gezegen · Titan uydusu',
    fact: 'Buz ve kayadan oluşan görkemli halkalara sahiptir; ortalama yoğunluğu sudan düşüktür.',
  },
  {
    id: 'uranus',
    order: 7,
    name: 'Uranüs',
    label: '7 · Uranüs',
    orbitRxRatio: 0.79,
    orbitRyRatio: 0.78,
    orbitSpeed: 0.17,
    radius: 15,
    colors: ['#CFFAFE', '#22D3EE', '#0E7490'],
    hasRings: true,
    ringTilt: 1.18,
    ringColor: 'rgba(165, 243, 252, 0.65)',
    subtitle: 'Yan yatmış dönen buz devi',
    fact: '98 derecelik eksen eğikliğiyle yörüngesinde yuvarlanır gibi döner ve -224°C’ye kadar soğur.',
  },
  {
    id: 'neptune',
    order: 8,
    name: 'Neptün',
    label: '8 · Neptün',
    orbitRxRatio: 0.88,
    orbitRyRatio: 0.87,
    orbitSpeed: -0.14,
    radius: 14.5,
    colors: ['#93C5FD', '#2563EB', '#1E1B4B'],
    hasStripes: true,
    subtitle: 'Süpersonik rüzgarlı koyu mavi dev',
    fact: 'Matematiksel hesaplamalarla keşfedilen ilk gezegendir; rüzgar hızı 2.000 km/sa’i aşar.',
  },
  {
    id: 'pluto',
    order: 9,
    name: 'Plüton',
    label: '9 · Plüton',
    orbitRxRatio: 0.96,
    orbitRyRatio: 0.95,
    orbitSpeed: 0.12,
    radius: 11.5,
    colors: ['#E7E5E4', '#A8A29E', '#57534E'],
    hasCraters: true,
    subtitle: 'Kuiper Kuşağı’nın cüce gezegeni',
    fact: '9. yörüngede yer alır; yüzeyinde kalp şeklinde dev bir nitrojen buzulu (Tombaugh Regio) bulunur.',
  },
];

export const PLANET_BY_ID: Record<PlanetId, PlanetDef> = Object.fromEntries(
  SOLAR_PLANETS.map((p) => [p.id, p])
) as Record<PlanetId, PlanetDef>;

export type DifficultyTier = 'kolay' | 'orta' | 'zor' | 'uzman';

export interface DifficultyInfo {
  id: DifficultyTier;
  label: string;
  textClass: string;
}

export const DIFFICULTY_META: Record<DifficultyTier, DifficultyInfo> = {
  kolay: { id: 'kolay', label: 'Kolay', textClass: 'text-emerald-400' },
  orta: { id: 'orta', label: 'Orta', textClass: 'text-sky-400' },
  zor: { id: 'zor', label: 'Zor', textClass: 'text-orange-400' },
  uzman: { id: 'uzman', label: 'Uzman', textClass: 'text-rose-400' },
};

export type StepMechanic =
  | 'direct'
  | 'number'
  | 'multitap'
  | 'math'
  | 'dont_press'
  | 'wait_trap'
  | 'quiz';

export interface CommandStep {
  target: PlanetId | null;
  forbidden?: PlanetId;
  requiredTaps: number;
  prompt: string;
  tier: DifficultyTier;
  mechanic: StepMechanic;
  isQuiz: boolean;
  waitDurationSec?: number;
}

export interface FakePlanetDef {
  id: string;
  label: string;
  orbitRxRatio: number;
  orbitRyRatio: number;
  orbitSpeed: number;
  radius: number;
  colors: [string, string, string];
}

export const FAKE_PLANET_POOL: FakePlanetDef[] = [
  {
    id: 'fake-nibiru',
    label: '10 · Nibiru',
    orbitRxRatio: 0.92,
    orbitRyRatio: 0.91,
    orbitSpeed: 0.13,
    radius: 13.5,
    colors: ['#F5D0FE', '#A21CAF', '#4A044E'],
  },
  {
    id: 'fake-mars',
    label: '? · Sahte Mars',
    orbitRxRatio: 0.54,
    orbitRyRatio: 0.53,
    orbitSpeed: -0.24,
    radius: 13,
    colors: ['#FCA5A5', '#DC2626', '#7F1D1D'],
  },
  {
    id: 'fake-moon',
    label: '0 · Sahte Ay',
    orbitRxRatio: 0.255,
    orbitRyRatio: 0.245,
    orbitSpeed: -0.34,
    radius: 11,
    colors: ['#E2E8F0', '#94A3B8', '#334155'],
  },
  {
    id: 'fake-kripton',
    label: 'X · Kripton',
    orbitRxRatio: 0.745,
    orbitRyRatio: 0.735,
    orbitSpeed: -0.17,
    radius: 13.5,
    colors: ['#A7F3D0', '#10B981', '#064E3B'],
  },
];

const DIRECT_PLANET_ACCUSATIVE: Record<PlanetId, string> = {
  mercury: "Merkür'e",
  venus: "Venüs'e",
  earth: "Dünya'ya",
  mars: "Mars'a",
  jupiter: "Jüpiter'e",
  saturn: "Satürn'e",
  uranus: "Uranüs'e",
  neptune: "Neptün'e",
  pluto: "Plüton'a",
};

const NUMBER_DATIVE: Record<number, string> = {
  1: "1'e",
  2: "2'ye",
  3: "3'e",
  4: "4'e",
  5: "5'e",
  6: "6'ya",
  7: "7'ye",
  8: "8'e",
  9: "9'a",
};

const MATH_EXPRESSIONS: Record<number, { expr: string; hard?: boolean }[]> = {
  1: [
    { expr: '5 - 4' },
    { expr: '9 - 8' },
    { expr: '7 - 6' },
    { expr: '9 ÷ 9', hard: true },
  ],
  2: [
    { expr: '1 + 1' },
    { expr: '6 - 4' },
    { expr: '10 - 8' },
    { expr: '8 ÷ 4', hard: true },
  ],
  3: [
    { expr: '1 + 2' },
    { expr: '9 - 6' },
    { expr: '6 ÷ 2', hard: true },
    { expr: '12 ÷ 4', hard: true },
  ],
  4: [
    { expr: '2 + 2' },
    { expr: '8 - 4' },
    { expr: '2 × 2', hard: true },
    { expr: '12 ÷ 3', hard: true },
  ],
  5: [
    { expr: '2 + 3' },
    { expr: '10 - 5' },
    { expr: '9 - 4' },
    { expr: '15 ÷ 3', hard: true },
  ],
  6: [
    { expr: '3 + 3' },
    { expr: '10 - 4' },
    { expr: '2 × 3', hard: true },
    { expr: '18 ÷ 3', hard: true },
  ],
  7: [
    { expr: '3 + 4' },
    { expr: '9 - 2' },
    { expr: '2 × 3 + 1', hard: true },
    { expr: '14 ÷ 2', hard: true },
  ],
  8: [
    { expr: '4 + 4' },
    { expr: '10 - 2' },
    { expr: '2 × 4', hard: true },
    { expr: '16 ÷ 2', hard: true },
  ],
  9: [
    { expr: '4 + 5' },
    { expr: '12 - 3' },
    { expr: '3 × 3', hard: true },
    { expr: '18 ÷ 2', hard: true },
  ],
};

interface QuizQuestion {
  target: PlanetId;
  prompt: string;
  tier: DifficultyTier;
}

const QUIZ_BANK: QuizQuestion[] = [
  // ===================== SEVİYE 1: KOLAY (24 Soru) =====================
  { target: 'mars', prompt: 'Kızıl Gezegene Bas', tier: 'kolay' },
  { target: 'jupiter', prompt: 'Güneş Sisteminin En Büyük Gezegenine Bas', tier: 'kolay' },
  { target: 'saturn', prompt: 'Dev Halkalı Gezegene Bas', tier: 'kolay' },
  { target: 'earth', prompt: 'Üzerinde Yaşam Olan Mavi Gezegene Bas', tier: 'kolay' },
  { target: 'mercury', prompt: "Güneş'e En Yakın Gezegene Bas", tier: 'kolay' },
  { target: 'mercury', prompt: 'Güneş Sisteminin En Küçük Gezegenine Bas', tier: 'kolay' },
  { target: 'venus', prompt: 'En Sıcak Gezegene Bas', tier: 'kolay' },
  { target: 'earth', prompt: 'Tek Doğal Uydusu Ay Olan Gezegene Bas', tier: 'kolay' },
  { target: 'pluto', prompt: '9. Yörüngedeki En Uzak Cüce Gezegene Bas', tier: 'kolay' },
  { target: 'neptune', prompt: '8. Sıradaki Koyu Mavi Gezegene Bas', tier: 'kolay' },
  { target: 'uranus', prompt: '7. Sıradaki Buz Mavisi Gezegene Bas', tier: 'kolay' },
  { target: 'mars', prompt: "Güneş'ten 4. Sıradaki Gezegene Bas", tier: 'kolay' },
  { target: 'saturn', prompt: "Güneş'ten 6. Sıradaki Gezegene Bas", tier: 'kolay' },
  { target: 'jupiter', prompt: "Güneş'ten 5. Sıradaki Dev Gezegene Bas", tier: 'kolay' },
  { target: 'earth', prompt: "Güneş'ten 3. Sıradaki Gezegene Bas", tier: 'kolay' },
  { target: 'venus', prompt: "Güneş'ten 2. Sıradaki Sarı Gezegene Bas", tier: 'kolay' },
  { target: 'mercury', prompt: "Güneş'ten 1. Sıradaki Gezegene Bas", tier: 'kolay' },
  { target: 'earth', prompt: 'Okyanusları ve Kıtaları Olan Gezegene Bas', tier: 'kolay' },
  { target: 'mars', prompt: 'İnsanlığın Koloni Kurmak İstediği Kızıl Gezegene Bas', tier: 'kolay' },
  { target: 'saturn', prompt: 'Halkalarıyla En Ünlü Gezegene Bas', tier: 'kolay' },
  { target: 'jupiter', prompt: 'Gaz Devlerinin En Büyüğüne Bas', tier: 'kolay' },
  { target: 'venus', prompt: 'Gökyüzünde En Parlak Görünen Gezegene Bas', tier: 'kolay' },
  { target: 'pluto', prompt: 'En Dıştaki 9. Gezegene Bas', tier: 'kolay' },
  { target: 'neptune', prompt: 'Büyük Gezegenler İçinde Güneş’e En Uzak Olana Bas', tier: 'kolay' },

  // ===================== SEVİYE 2: ORTA (24 Soru) =====================
  { target: 'venus', prompt: 'Çoban Yıldızı Olarak Bilinen Gezegene Bas', tier: 'orta' },
  { target: 'venus', prompt: 'Sabah ve Akşam Yıldızı Diye Anılan Gezegene Bas', tier: 'orta' },
  { target: 'venus', prompt: 'Kendi Ekseninde Ters (Saat Yönünde) Dönen Gezegene Bas', tier: 'orta' },
  { target: 'jupiter', prompt: 'Büyük Kırmızı Leke Fırtınalı Gezegene Bas', tier: 'orta' },
  { target: 'mars', prompt: 'Olimpos Dağı Bulunan Gezegene Bas', tier: 'orta' },
  { target: 'mars', prompt: 'Phobos ve Deimos Uydularının Gezegenine Bas', tier: 'orta' },
  { target: 'mars', prompt: 'Demir Oksit (Pas) Tozundan Kızıl Görünen Gezegene Bas', tier: 'orta' },
  { target: 'mars', prompt: 'Perseverance Keşif Aracının İndiği Gezegene Bas', tier: 'orta' },
  { target: 'mars', prompt: 'Asteroit Kuşağından Hemen Önceki Gezegene Bas', tier: 'orta' },
  { target: 'jupiter', prompt: 'Asteroit Kuşağından Hemen Sonraki Deve Bas', tier: 'orta' },
  { target: 'saturn', prompt: 'Suda Yüzebilecek Kadar Düşük Yoğunluklu Gezegene Bas', tier: 'orta' },
  { target: 'saturn', prompt: 'Titan Uydusunun Bağlı Olduğu Gezegene Bas', tier: 'orta' },
  { target: 'saturn', prompt: 'Buz ve Kaya Parçalarından Dev Halkalı Gezegene Bas', tier: 'orta' },
  { target: 'uranus', prompt: 'Yan Yatmış Şekilde Dönen Buz Devine Bas', tier: 'orta' },
  { target: 'uranus', prompt: 'Dikey Halkaları Olan Camgöbeği Gezegene Bas', tier: 'orta' },
  { target: 'neptune', prompt: 'Süpersonik Rüzgarlı Koyu Mavi Gezegene Bas', tier: 'orta' },
  { target: 'neptune', prompt: 'Adını Roma Deniz Tanrısından Alan Gezegene Bas', tier: 'orta' },
  { target: 'mercury', prompt: 'Güneş Etrafında Sadece 88 Günde Dönen Gezegene Bas', tier: 'orta' },
  { target: 'mercury', prompt: 'Hiç Doğal Uydusu Olmayan 1. Gezegene Bas', tier: 'orta' },
  { target: 'earth', prompt: 'Yüzeyinin %71’i Sularla Kaplı Gezegene Bas', tier: 'orta' },
  { target: 'earth', prompt: 'Solunabilir Oksijenli Atmosfere Sahip Gezegene Bas', tier: 'orta' },
  { target: 'pluto', prompt: 'Kuiper Kuşağındaki Ünlü Cüce Gezegene Bas', tier: 'orta' },
  { target: 'pluto', prompt: '2006’da Cüce Gezegen Sınıfına Alınan Gök Cismine Bas', tier: 'orta' },
  { target: 'venus', prompt: "Büyüklüğü Dünya'ya En Yakın Komşu Gezegene Bas", tier: 'orta' },

  // ===================== SEVİYE 3: ZOR (22 Soru) =====================
  { target: 'neptune', prompt: 'Matematiksel Hesaplamalarla Keşfedilen İlk Gezegene Bas', tier: 'zor' },
  { target: 'neptune', prompt: 'Rüzgar Hızı 2.000 km/sa’i Aşan Buz Devine Bas', tier: 'zor' },
  { target: 'neptune', prompt: 'Ters Yörüngeli Triton Uydusunun Gezegenine Bas', tier: 'zor' },
  { target: 'uranus', prompt: '98 Derece Eksen Eğikliğiyle Yuvarlanan Gezegene Bas', tier: 'zor' },
  { target: 'uranus', prompt: '-224°C ile En Soğuk Atmosfere Sahip Gezegene Bas', tier: 'zor' },
  { target: 'uranus', prompt: 'Metan Gazı Yüzünden Turkuaz Görünen 7. Gezegene Bas', tier: 'zor' },
  { target: 'pluto', prompt: 'Yüzeyinde Kalp Şekilli Nitrojen Buzulu Olan Gezegene Bas', tier: 'zor' },
  { target: 'pluto', prompt: 'Charon Uydusuyla İkili Sistem Gibi Dönen Gezegene Bas', tier: 'zor' },
  { target: 'pluto', prompt: 'New Horizons Aracının 2015’te Ziyaret Ettiği Gezegene Bas', tier: 'zor' },
  { target: 'jupiter', prompt: 'Europa ve Ganymede Uydularına Sahip Gaz Devine Bas', tier: 'zor' },
  { target: 'jupiter', prompt: 'Kendi Ekseninde En Hızlı (~10 Saat) Dönen Gezegene Bas', tier: 'zor' },
  { target: 'jupiter', prompt: 'Güneş Sisteminin En Güçlü Manyetik Alanlı Gezegenine Bas', tier: 'zor' },
  { target: 'saturn', prompt: 'Cassini Uzay Aracının 13 Yıl İncelediği Gezegene Bas', tier: 'zor' },
  { target: 'saturn', prompt: 'Enceladus Uydusundan Buz Gayzerleri Fışkıran Gezegene Bas', tier: 'zor' },
  { target: 'mars', prompt: 'Marineris Vadisi (Valles Marineris) Bulunan Gezegene Bas', tier: 'zor' },
  { target: 'mars', prompt: 'Güneş Sisteminin En Yüksek Volkanına Sahip Gezegene Bas', tier: 'zor' },
  { target: 'venus', prompt: 'Bir Günü Bir Yılından Uzun Süren Gezegene Bas', tier: 'zor' },
  { target: 'venus', prompt: 'Kalın Sülfürik Asit Bulutlarıyla Kaplı Gezegene Bas', tier: 'zor' },
  { target: 'mercury', prompt: 'Gece -180°C, Gündüz +430°C Sıcaklık Farklı Gezegene Bas', tier: 'zor' },
  { target: 'mercury', prompt: 'Güneş Sisteminde En Büyük Demir Çekirdek Oranlı Gezegene Bas', tier: 'zor' },
  { target: 'earth', prompt: 'Aktif Tektonik Plakalara Sahip Tek Gezegene Bas', tier: 'zor' },
  { target: 'neptune', prompt: 'Voyager 2’nin 1989’da Ziyaret Ettiği Son Büyük Gezegene Bas', tier: 'zor' },

  // ===================== SEVİYE 4: UZMAN / BOSS (18 Soru) =====================
  { target: 'jupiter', prompt: 'Diğer Tüm Gezegenlerin Toplamından Daha Ağır Deve Bas', tier: 'uzman' },
  { target: 'jupiter', prompt: '1610’da Galileo’nun 4 Büyük Uydusunu Gördüğü Gezegene Bas', tier: 'uzman' },
  { target: 'jupiter', prompt: 'Güneş Sisteminin En Büyük Uydusu Ganymede’in Gezegenine Bas', tier: 'uzman' },
  { target: 'saturn', prompt: 'Kuzey Kutbunda Altıgen (Hekzagonal) Fırtına Olan Gezegene Bas', tier: 'uzman' },
  { target: 'saturn', prompt: 'Yoğunluğu 0.68 g/cm³ ile Sudan Hafif Tek Gezegene Bas', tier: 'uzman' },
  { target: 'mercury', prompt: 'Caloris Havzası Adlı Dev Çarpma Kraterli 1. Gezegene Bas', tier: 'uzman' },
  { target: 'mercury', prompt: 'MESSENGER ve BepiColombo Görevlerinin Hedef Gezegenine Bas', tier: 'uzman' },
  { target: 'venus', prompt: 'Yüzey Basıncı Dünya’nın 90 Katı Olan Gezegene Bas', tier: 'uzman' },
  { target: 'venus', prompt: 'Kaçak Sera Etkisiyle Merkür’den Bile Sıcak Gezegene Bas', tier: 'uzman' },
  { target: 'mars', prompt: 'İnce Atmosferinin %95’i Karbondioksit Olan Kızıl Komşuya Bas', tier: 'uzman' },
  { target: 'mars', prompt: 'Ingenuity Helikopterinin Uçuş Yaptığı Gezegene Bas', tier: 'uzman' },
  { target: 'uranus', prompt: 'Bir Mevsimi Yaklaşık 21 Dünya Yılı Süren Gezegene Bas', tier: 'uzman' },
  { target: 'uranus', prompt: 'Miranda ve Titania Uydularının Bağlı Olduğu Gezegene Bas', tier: 'uzman' },
  { target: 'neptune', prompt: 'Güneş Etrafında Bir Turu 165 Dünya Yılı Süren Gezegene Bas', tier: 'uzman' },
  { target: 'neptune', prompt: 'Atmosferinde Büyük Karanlık Leke Gözlemlenen Gezegene Bas', tier: 'uzman' },
  { target: 'pluto', prompt: '1930’da Clyde Tombaugh’un Keşfettiği 9. Gök Cismine Bas', tier: 'uzman' },
  { target: 'pluto', prompt: 'Güneş Etrafında 248 Yılda Bir Tur Atan Tombaugh Regio’lu Cisme Bas', tier: 'uzman' },
  { target: 'earth', prompt: 'Van Allen Radyasyon Kuşaklarıyla Korunan 3. Gezegene Bas', tier: 'uzman' },
];

export const TOTAL_QUESTION_COUNT = QUIZ_BANK.length;

export const ROUND_TITLES: Record<number, string> = {
  1: 'Tek Gezegen Başlangıcı',
  2: 'Sıralı İki Gezegen',
  3: 'Sayı & Çoklu Tık',
  4: 'Matematik & Tuzaklar',
  5: '5. TUR ARA BOSS',
  6: 'Sahte Gezegenler & Bilgi',
  7: 'Zor İşlemler & Tuzaklar',
  8: 'Çoklu Tık Kaosu',
  9: 'Uzman Seviye Finali',
  10: '10. TUR KOZMİK BOSS',
};

export interface RoundBlueprint {
  round: number;
  title: string;
  primaryTier: DifficultyTier;
  isMiniBoss: boolean;
  isBoss: boolean;
  steps: CommandStep[];
  fakePlanets: FakePlanetDef[];
  textVisibleSec: number;
  totalTimeSec: number;
}

function pickUnusedPlanet(used: Set<PlanetId>): PlanetDef {
  const avail = SOLAR_PLANETS.filter((p) => !used.has(p.id));
  const pool = avail.length > 0 ? avail : SOLAR_PLANETS;
  return pool[Math.floor(Math.random() * pool.length)];
}

function makeDirectStep(used: Set<PlanetId>): CommandStep {
  const p = pickUnusedPlanet(used);
  used.add(p.id);
  return {
    target: p.id,
    requiredTaps: 1,
    prompt: `${DIRECT_PLANET_ACCUSATIVE[p.id]} Bas`,
    tier: 'kolay',
    mechanic: 'direct',
    isQuiz: false,
  };
}

function makeNumberStep(used: Set<PlanetId>, taps = 1): CommandStep {
  const p = pickUnusedPlanet(used);
  used.add(p.id);
  const numWord = NUMBER_DATIVE[p.order] ?? `${p.order}'e`;
  const prompt = taps > 1 ? `${numWord} ${taps} Kere Bas` : `${numWord} Bas`;
  return {
    target: p.id,
    requiredTaps: taps,
    prompt,
    tier: taps > 1 ? 'orta' : 'kolay',
    mechanic: taps > 1 ? 'multitap' : 'number',
    isQuiz: false,
  };
}

function makeMathStep(used: Set<PlanetId>, hardMath: boolean, taps = 1): CommandStep {
  const p = pickUnusedPlanet(used);
  used.add(p.id);
  const list = MATH_EXPRESSIONS[p.order] ?? [{ expr: `${p.order}` }];
  const filtered = hardMath ? list.filter((e) => e.hard) : list.filter((e) => !e.hard);
  const pool = filtered.length > 0 ? filtered : list;
  const pick = pool[Math.floor(Math.random() * pool.length)];
  const prompt =
    taps > 1
      ? `(${pick.expr}). Gezegene ${taps} Kere Bas`
      : `${pick.expr}. Gezegene Bas`;
  return {
    target: p.id,
    requiredTaps: taps,
    prompt,
    tier: hardMath || taps > 1 ? 'zor' : 'orta',
    mechanic: 'math',
    isQuiz: false,
  };
}

function makeDontPressStep(used: Set<PlanetId>, hard: boolean): CommandStep {
  const target = pickUnusedPlanet(used);
  used.add(target.id);
  const forbidden = pickUnusedPlanet(used);
  used.add(forbidden.id);
  const taps = hard && Math.random() < 0.5 ? 2 : 1;
  const prompt =
    taps > 1
      ? `${DIRECT_PLANET_ACCUSATIVE[forbidden.id]} BASMA! ${NUMBER_DATIVE[target.order]} ${taps} Kere Bas`
      : `${DIRECT_PLANET_ACCUSATIVE[forbidden.id]} BASMA! ${DIRECT_PLANET_ACCUSATIVE[target.id]} Bas`;
  return {
    target: target.id,
    forbidden: forbidden.id,
    requiredTaps: taps,
    prompt,
    tier: hard ? 'zor' : 'orta',
    mechanic: 'dont_press',
    isQuiz: false,
  };
}

function makeWaitTrapStep(tier: DifficultyTier): CommandStep {
  return {
    target: null,
    requiredTaps: 0,
    prompt: 'TUZAK! HİÇBİR ŞEYE BASMA! (2.5 sn Bekle)',
    tier,
    mechanic: 'wait_trap',
    isQuiz: false,
    waitDurationSec: 2.5,
  };
}

function makeQuizStep(
  used: Set<PlanetId>,
  tier: DifficultyTier,
  usedPrompts?: Set<string>
): CommandStep {
  let pool = QUIZ_BANK.filter(
    (q) =>
      q.tier === tier &&
      !used.has(q.target) &&
      !(usedPrompts?.has(q.prompt) ?? false)
  );
  if (pool.length === 0) {
    pool = QUIZ_BANK.filter((q) => q.tier === tier && !used.has(q.target));
  }
  if (pool.length === 0) {
    pool = QUIZ_BANK.filter((q) => !used.has(q.target));
  }
  const pick = pool[Math.floor(Math.random() * pool.length)];
  used.add(pick.target);
  usedPrompts?.add(pick.prompt);
  return {
    target: pick.target,
    requiredTaps: 1,
    prompt: pick.prompt,
    tier: pick.tier,
    mechanic: 'quiz',
    isQuiz: true,
  };
}

/**
 * Exact progressive 10-round structure:
 * - Tur 1: Single planet ("Venüs'e Bas")
 * - Tur 2: Two planets in order
 * - Tur 3: Number & Multi-tap ("4'e Bas", "7'ye 3 Kere Bas")
 * - Tur 4: Trick math, fake planets, "BASMA!" traps + Orta cosmic question
 * - Tur 5: 5. TUR ARA BOSS (Math + Multi-tap + BASMA! trap + 2 Fake planets)
 * - Tur 6-8: Harder math, multi-tap, BASMA! traps, Zor questions + 2 Fake planets
 * - Tur 9: Uzman questions + Hard math multi-tap + BASMA! trap + 3 Fake planets
 * - Tur 10: 10. TUR KOZMİK BOSS (4-step ultimate mix + 3 Fake planets!)
 */
export function buildRoundBlueprint(
  round: number,
  isChaosSpeed: boolean,
  usedPrompts?: Set<string>
): RoundBlueprint {
  const r = Math.max(1, Math.min(10, round));
  const isMiniBoss = r === 5;
  const isBoss = r >= 10;
  const used = new Set<PlanetId>();
  const steps: CommandStep[] = [];
  let primaryTier: DifficultyTier = 'kolay';

  if (r === 1) {
    primaryTier = 'kolay';
    steps.push(makeDirectStep(used));
  } else if (r === 2) {
    primaryTier = 'kolay';
    steps.push(makeDirectStep(used));
    steps.push(Math.random() < 0.5 ? makeDirectStep(used) : makeQuizStep(used, 'kolay', usedPrompts));
  } else if (r === 3) {
    primaryTier = 'orta';
    steps.push(makeNumberStep(used, 1));
    steps.push(makeNumberStep(used, Math.random() < 0.5 ? 2 : 3));
  } else if (r === 4) {
    primaryTier = 'orta';
    steps.push(makeMathStep(used, false, 1));
    steps.push(makeDontPressStep(used, false));
  } else if (r === 5) {
    // 5. TUR ARA BOSS!
    primaryTier = 'orta';
    steps.push(makeMathStep(used, false, 2));
    steps.push(makeDontPressStep(used, false));
    steps.push(makeQuizStep(used, 'orta', usedPrompts));
  } else if (r === 6) {
    primaryTier = 'orta';
    steps.push(makeQuizStep(used, 'orta', usedPrompts));
    steps.push(makeNumberStep(used, 3));
    steps.push(makeMathStep(used, false, 1));
  } else if (r === 7) {
    primaryTier = 'zor';
    steps.push(makeMathStep(used, true, 1));
    steps.push(makeWaitTrapStep('zor'));
    steps.push(makeQuizStep(used, 'zor', usedPrompts));
  } else if (r === 8) {
    primaryTier = 'zor';
    steps.push(makeMathStep(used, true, 2));
    steps.push(makeDontPressStep(used, true));
    steps.push(makeQuizStep(used, 'zor', usedPrompts));
  } else if (r === 9) {
    primaryTier = 'uzman';
    steps.push(makeQuizStep(used, 'uzman', usedPrompts));
    steps.push(makeMathStep(used, true, 2));
    steps.push(makeDontPressStep(used, true));
  } else {
    // 10. TUR KOZMİK BOSS!
    primaryTier = 'uzman';
    steps.push(makeMathStep(used, true, 2));
    steps.push(makeWaitTrapStep('uzman'));
    steps.push(makeDontPressStep(used, true));
    steps.push(makeQuizStep(used, 'uzman', usedPrompts));
  }

  // Spawn fake decoy planets from Round 4 onward
  const fakeCount = r < 4 ? 0 : r === 4 ? 1 : r <= 8 ? 2 : 3;
  const shuffledFakes = [...FAKE_PLANET_POOL].sort(() => Math.random() - 0.5);
  const fakePlanets = shuffledFakes.slice(0, fakeCount);

  const stepCount = steps.length;
  const totalTaps = steps.reduce((acc, st) => acc + Math.max(1, st.requiredTaps), 0);
  const speedFactor = isChaosSpeed ? 0.8 : 1.0;

  // Extended +3 seconds reading time ("basılacak uyarısı 3 saniye uzat çabuk geçiyor")
  const textVisibleSec = Number(
    Math.max(6.2, (7.6 + stepCount * 1.15 - r * 0.14) * speedFactor).toFixed(1)
  );
  const totalTimeSec = Number(
    Math.max(
      textVisibleSec + 4.0,
      (11.8 + totalTaps * 1.85 + (isMiniBoss || isBoss ? 2.0 : 0) - r * 0.2) * speedFactor
    ).toFixed(1)
  );

  return {
    round: r,
    title: ROUND_TITLES[r] ?? `Tur ${r}`,
    primaryTier,
    isMiniBoss,
    isBoss,
    steps,
    fakePlanets,
    textVisibleSec,
    totalTimeSec,
  };
}
