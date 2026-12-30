// Akor Okuma Atölyesi's practical tips, level by level: shortcuts for reading
// a chord at a glance (okurken) and for playing what was read (çalarken):
// fingers, hand shapes, the nearest inversion, the pedal. Shown in the Atölye
// under each level, and one at a time in a lesson's report. Data only.

import type { Illustration } from '../theory/quiz'
import { art } from './kit'

export interface ReadingTip {
  id: string
  kind: 'read' | 'play'
  title: string
  text: string
  art?: Illustration
}

export const TIP_KIND_NAMES: Record<ReadingTip['kind'], string> = { read: 'Okurken', play: 'Çalarken' }

export interface LevelTips {
  level: number
  tips: ReadingTip[]
}

export const READING_TIPS: LevelTips[] = [
  {
    level: 1,
    tips: [
      {
        id: 'shape-first',
        kind: 'read',
        title: 'Önce şekle, sonra tek notaya bak',
        text: 'Üç nota hep çizgide ya da hep aralıktaysa akor kök durumdadır. O zaman yalnız en alttaki notayı oku: akorun adı odur. Üç notayı tek tek okumaya gerek yok.',
        art: art(
          'treble',
          ['E4 G4 B4', { label: 'Çizgide', marks: ['root'] }],
          ['F4 A4 C5', { label: 'Aralıkta', marks: ['root'] }],
        ),
      },
      {
        id: 'white-key-colours',
        kind: 'read',
        title: 'Beyaz tuşların renkleri',
        text: 'Diyez ya da bemol yoksa rengi ezberden bil: Do, Fa ve Sol majördür; Re, Mi ve La minördür; Si eksiktir. Kökü okuduğun an akorun tam adını da bilirsin.',
      },
      {
        id: 'middle-sign',
        kind: 'read',
        title: 'Ortadaki notanın işaretine bak',
        text: 'Majörü minöre çeviren ortadaki notadır. Re, Mi ve La majörün ortasında diyez olur (Fa♯, Sol♯, Do♯); Do, Fa ve Sol minörün ortasında bemol olur (Mi♭, La♭, Si♭).',
        art: art('treble', ['D4 F#4 A4', { label: 'Re Majör' }], ['C4 Eb4 G4', { label: 'Do Minör' }]),
      },
      {
        id: 'fingers-135',
        kind: 'play',
        title: 'Parmaklar da atlar: 1-3-5',
        text: 'Kök durumdaki akoru sağ elde 1, 3 ve 5. parmaklarla, sol elde 5, 3 ve 1. parmaklarla çal. Notalar birer tuş atlar, parmaklar da birer parmak atlar: şekli elinde hissedersin.',
        art: art('treble', ['C4 E4 G4', { label: 'Sağ el', caption: '1 · 3 · 5' }]),
      },
      {
        id: 'shape-before-press',
        kind: 'play',
        title: 'Basmadan önce eli hazırla',
        text: 'Parmaklarını tuşların üstünde akorun şekline getir, sonra üçünü birden bas. Notalar aynı anda çıkar ve bir sonraki akora daha hızlı geçersin.',
      },
    ],
  },
  {
    level: 2,
    tips: [
      {
        id: 'bass-landmarks',
        kind: 'read',
        title: 'Fa anahtarında dayanak notalar',
        text: 'Fa anahtarının iki noktası arasındaki çizgi Fa’dır; en alttaki çizgi Sol, en üstteki La. Akorun en alttaki notasını bu üç notadan sayarak bulursan kayma yapmazsın.',
      },
      {
        id: 'left-hand-root',
        kind: 'read',
        title: 'İki portede kökü sol el söyler',
        text: 'Eşliklerin çoğunda sol elin en alttaki notası akorun köküdür. Önce oraya bak, sonra sağ elin notalarıyla rengi (majör, minör) doğrula.',
      },
      {
        id: 'left-hand-fingers',
        kind: 'play',
        title: 'Sol elde 5-3-1',
        text: 'Sol el akoru 5. parmak altta olacak biçimde 5, 3 ve 1. parmaklarla çalar. Kök serçe parmağındadır: onu biraz daha belirgin bas, akorun tabanı olsun.',
        art: art('bass', ['C3 E3 G3', { label: 'Sol el', caption: '5 · 3 · 1' }]),
      },
      {
        id: 'octave-bass',
        kind: 'play',
        title: 'Bas tek başına da yeter',
        text: 'Sol el yorulursa akorun yalnız kökünü (ya da kökün oktavını) çal, akoru sağ ele bırak. Kulağa yine aynı akor gelir; çoğu şarkı eşliği böyle başlar.',
      },
    ],
  },
  {
    level: 3,
    tips: [
      {
        id: 'gap-rule',
        kind: 'read',
        title: 'Boşluğu bul, üstündeki köktür',
        text: 'Çevrilmiş akorda iki nota arasında bir boşluk (dörtlü aralık) açılır. Kök, boşluğun hemen üstündeki notadır; en alttaki nota çevrimi söyler.',
        art: art(
          'treble',
          ['E4 G4 C5', { label: 'C/E', marks: ['gap', 'root'] }],
          ['G4 C5 E5', { label: 'C/G', marks: ['gap', 'root'] }],
        ),
      },
      {
        id: 'slash-is-bass',
        kind: 'read',
        title: 'Taksimin sağı bastır',
        text: 'C/E yazısında taksimin solu akorun adıdır (Do Majör), sağı en alttaki notadır (Mi). Sembolü okurken önce sağına bak: hangi notadan başlayacağını hemen bilirsin.',
      },
      {
        id: 'inversion-fingers',
        kind: 'play',
        title: 'Çevrimlerin parmakları',
        text: 'Sağ elde kök durum 1-3-5, 1. çevrim 1-2-5, 2. çevrim 1-3-5 ile çalınır. Boşluğun olduğu yere uzun bir parmak aralığı gelir: boşluk altta ise 1-3, üstte ise 2-5.',
        art: art(
          'treble',
          ['C4 E4 G4', { caption: '1 · 3 · 5' }],
          ['E4 G4 C5', { caption: '1 · 2 · 5' }],
          ['G4 C5 E5', { caption: '1 · 3 · 5' }],
        ),
      },
      {
        id: 'nearest-inversion',
        kind: 'play',
        title: 'En yakın çevrime geç',
        text: 'Do – Fa – Sol çalarken eli zıplatma: Do (Do-Mi-Sol), Fa/Do (Do-Fa-La), Sol/Si (Si-Re-Sol). Ortak nota yerinde kalır, ötekiler bir tuş kayar. Buna ses yürütme denir; hem kolay hem kulağa güzel gelir.',
        art: art(
          'treble',
          ['C4 E4 G4', { label: 'C' }],
          ['C4 F4 A4', { label: 'F/C' }],
          ['B3 D4 G4', { label: 'G/B' }],
          ['C4 E4 G4', { label: 'C' }],
        ),
      },
    ],
  },
  {
    level: 4,
    tips: [
      {
        id: 'gather-broken',
        kind: 'read',
        title: 'Kırık akoru topla',
        text: 'Arpejin notalarını sırayla oku ama akor gibi düşün: aynı adı taşıyan notayı bir kez say, kalanları kardan adama diz. Ölçünün ilk ve en alttaki notası çoğu zaman köktür.',
      },
      {
        id: 'block-first',
        kind: 'play',
        title: 'Önce blok, sonra arpej',
        text: 'Bir arpeji çalışırken her ölçünün notalarını önce birlikte, blok akor olarak bas. El şekli oturunca aynı parmaklarla tek tek aç. Bach’ın Do Majör Prelüdü’nü çalışmanın bilinen yolu budur.',
      },
      {
        id: 'thumb-under',
        kind: 'play',
        title: 'Başparmak alttan geçer',
        text: 'Birden çok oktav süren arpejde başparmak 3. ya da 4. parmağın altından geçerek yeni konuma gider. Bileği yükseltme, yavaş tempoda yumuşak bir yay çizerek geç.',
      },
    ],
  },
  {
    level: 5,
    tips: [
      {
        id: 'first-beat',
        kind: 'read',
        title: 'Akor ölçünün başında değişir',
        text: 'Eşliklerin çoğunda akor her ölçünün başında (bazen yarısında) değişir. Her ölçünün ilk vuruşuna bak: oradaki bas ve notalar akoru verir, aradaki notalar aynı akorun parçalarıdır.',
      },
      {
        id: 'pattern-once',
        kind: 'read',
        title: 'Kalıbı bir kez tanı, sonra yalnız akoru oku',
        text: 'Alberti, vals ya da um-pa bir kez anlaşılınca ölçüler hep aynı biçimde gider. Sonraki ölçülerde kalıbı yeniden okuma: yalnız akorun değiştiği yere bak.',
      },
      {
        id: 'alberti-fingers',
        kind: 'play',
        title: 'Alberti bası: 5-1-3-1',
        text: 'Alt-üst-orta-üst giden Alberti basını sol elde 5, 1, 3, 1 parmaklarıyla çal. Bilek gevşek kalsın, en alttaki nota biraz belirgin, ötekiler hafif: ezgi sağ elde öne çıksın.',
        art: art('bass', ['C3 G3 E3 G3', { broken: true, caption: '5 · 1 · 3 · 1' }]),
      },
      {
        id: 'bass-strong',
        kind: 'play',
        title: 'Bas güçlü, akor hafif',
        text: 'Vals ve um-pa kalıplarında birinci vuruştaki bası belirgin, arkasından gelen akorları kısa ve hafif çal. Bas ritmin ve armoninin tabanıdır; akorlar onun üstünde süzülür.',
      },
      {
        id: 'pedal-point-hold',
        kind: 'play',
        title: 'Org noktasında bası bırakma',
        text: 'Bas aynı notada kalırken o notayı yeniden basma: parmağınla ya da pedalla tut, üstteki akorları değiştir. Bach’ın Do Majör Prelüdü son ölçülerinde önce Sol’ü, sonra Do’yu böyle tutar.',
      },
    ],
  },
  {
    level: 6,
    tips: [
      {
        id: 'second-rule',
        kind: 'read',
        title: 'Yan yana iki nota: üstteki köktür',
        text: 'Çevrilmiş yedili akorda iki nota yan yana gelir (ikili). Üstteki nota köktür, alttaki yedilidir. Sol7’nin 1. çevrimi Si-Re-Fa-Sol: Fa ile Sol yan yana, kök Sol.',
        art: art('treble', ['B4 D5 F5 G5', { label: 'G7/B', marks: ['second', 'root'] }]),
      },
      {
        id: 'dominant-pull',
        kind: 'read',
        title: 'Dominant 7 bir sonrakini söyler',
        text: 'Sol7 gördüğünde bir sonraki akor büyük olasılıkla Do’dur: dominant 7, kökünün beşli altındaki akora çözülür (Sol7 → Do, Re7 → Sol). Okurken bir sonraki ölçüyü tahmin etmek okumayı hızlandırır.',
      },
      {
        id: 'seventh-fingers',
        kind: 'play',
        title: 'Dört sesli akorun parmakları',
        text: 'Kök durumdaki yedili akoru sağ elde 1-2-3-5, sol elde 5-3-2-1 ile çal. Beşliyi atarsan (Sol-Si-Fa) üç parmak yeter; gerçek eserlerde bu çok sık yapılır.',
        art: art('treble', ['G4 B4 D5 F5', { label: 'G7', caption: '1 · 2 · 3 · 5' }]),
      },
      {
        id: 'resolve-step',
        kind: 'play',
        title: 'Yedili aşağı iner',
        text: 'Sol7’den Do’ya geçerken yedili (Fa) bir adım aşağı Mi’ye, Si bir adım yukarı Do’ya gider. Eli zıplatmadan bu iki küçük hareketle çal: ses yürütmenin en bilinen örneği budur.',
        art: art('treble', ['B3 D4 F4 G4', { label: 'G7/B' }], ['C4 E4 G4', { label: 'C' }]),
      },
    ],
  },
  {
    level: 7,
    tips: [
      {
        id: 'key-from-signature',
        kind: 'read',
        title: 'Donanımdan tonu bul',
        text: 'Diyezli donanımda son diyezin bir üstündeki nota majör tonun adıdır (Fa♯ → Sol Majör). Bemolli donanımda sondan bir önceki bemol tonun adıdır (Si♭, Mi♭ → Si♭ Majör); tek bemol Fa Majördür. Minör ton, majörün altıncı notasıdır.',
      },
      {
        id: 'minor-leading',
        kind: 'read',
        title: 'Minörü ele veren diyez',
        text: 'Aynı donanım bir majör, bir minör ton gösterir. Eserde donanımda olmayan bir diyez sık geçiyorsa (La minörde Sol♯) ton minördür: o nota minörün yükselen 7. basamağıdır.',
      },
      {
        id: 'primary-chords',
        kind: 'play',
        title: 'I, IV ve V elinin altında',
        text: 'Çalıştığın tonun I, IV ve V akorlarını en yakın çevrimleriyle bir kalıp olarak çal (Sol Majörde Sol, Do/Sol, Re/Fa♯). Pek çok halk şarkısına ve ilahiye bu üç akorla eşlik edersin.',
        art: art(
          'treble',
          ['G4 B4 D5', { label: 'I' }],
          ['G4 C5 E5', { label: 'IV' }],
          ['F#4 A4 D5', { label: 'V' }],
          ['G4 B4 D5', { label: 'I' }],
        ),
      },
      {
        id: 'cadence-breath',
        kind: 'play',
        title: 'Kadansta nefes al',
        text: 'Tam kadansla (V → I) biten cümlenin sonunda biraz yavaşla ve son akoru yumuşak bitir; yarım kadansta (→ V) cümle sorar gibi asılı kalsın. Akorları tanımak, nerede nefes alacağını da söyler.',
      },
    ],
  },
  {
    level: 8,
    tips: [
      {
        id: 'common-tones',
        kind: 'read',
        title: 'Değişeni oku, kalanı bil',
        text: 'Art arda gelen akorlar çoğu zaman bir iki notayı paylaşır: Do’dan La minöre geçerken Do ve Mi aynı kalır, yalnız Sol La olur. Her akoru baştan okuma, yalnız değişen notaya bak.',
        art: art('treble', ['C4 E4 G4', { label: 'C' }], ['C4 E4 A4', { label: 'Am/C' }]),
      },
      {
        id: 'read-ahead',
        kind: 'read',
        title: 'Bir ölçü ileriyi oku',
        text: 'Çalarken gözün bir ölçü ilerde olsun: şimdiki akoru elin zaten biliyor. Bilinen ilerlemeleri (I–V–vi–IV, ii–V–I) tanıdığında bir sonraki akoru okumadan tahmin edersin.',
      },
      {
        id: 'progression-loop',
        kind: 'play',
        title: 'İlerlemeyi döngüde çal',
        text: 'Pop’un dört akorunu (I–V–vi–IV) ya da ii–V–I’i en yakın çevrimlerle, metronomla ve ara vermeden döngüde çal. Sonra aynı döngüyü başka bir tona taşı: el, kalıbı tonsuz öğrenir.',
      },
      {
        id: 'clean-pedal',
        kind: 'play',
        title: 'Temiz pedal',
        text: 'Akor değişirken pedalı kaldır ve yeni akoru çaldıktan hemen sonra yeniden bas. Böylece akorlar birbirine karışmaz ama arada sessizlik de olmaz. Akorları okumak pedalın ne zaman değişeceğini söyler.',
      },
    ],
  },
  {
    level: 9,
    tips: [
      {
        id: 'bass-first',
        kind: 'read',
        title: 'Önce bas',
        text: 'Renkli akorlarda kökü en alttaki nota söyler: Csus2 ile Gsus4, Do6 ile La Minör 7 aynı notalardır. Okumaya sol elin notasıyla başla, sonra üstündekileri ondan yukarı say.',
        art: art('treble', ['C4 D4 G4', { label: 'Csus2' }], ['G4 C5 D5', { label: 'Gsus4' }]),
      },
      {
        id: 'suffix',
        kind: 'read',
        title: 'Eki ayrı oku',
        text: 'Sembolde önce harfi, sonra eki oku. Ek, kardan adamda neyin değiştiğini söyler: sus’ta üçlünün yerine ikili ya da dörtlü, 6’da ve add9’da eklenen nota, +’da yükselen beşli, 5’te üçlünün hiç olmaması.',
        art: art(
          'treble',
          ['C4 F4 G4', { label: 'Csus4' }],
          ['C4 E4 G#4', { label: 'C+' }],
          ['C4 G4', { label: 'C5' }],
        ),
      },
      {
        id: 'sus-resolve',
        kind: 'play',
        title: 'Asmayı çöz',
        text: 'Csus4’ü sağ elde 1-4-5 parmaklarıyla bas; çözülürken Fa’yı bırak, Mi’yi 3. parmakla çal (1-3-5). Asmayı ve çözülüşü birlikte çalış: kulak hem beklemeyi hem rahatlamayı duyar.',
        art: art(
          'treble',
          ['C4 F4 G4', { label: 'Csus4', caption: '1 · 4 · 5' }],
          ['C4 E4 G4', { label: 'C', caption: '1 · 3 · 5' }],
        ),
      },
      {
        id: 'ninth-hands',
        kind: 'play',
        title: 'Dokuzluyu iki ele böl',
        text: 'Beş notalı akor tek ele zor sığar. Sol el kökü bassın, sağ el üçlü, yedili ve dokuzluyu çalsın: G9’da sol el Sol, sağ el Si-Fa-La. Piyanistler beşliyi çoğu zaman atlar; rengi üçlü, yedili ve dokuzlu verir.',
      },
      {
        id: 'power-left',
        kind: 'play',
        title: 'Sol elde güç akoru',
        text: 'Güç akoru sol elde 5-1 parmaklarıyla çalınır; oktavı eklersen 5-2-1. Rengi sağ el verir: sol el C5 çalarken sağ el Mi çalarsa Do Majör, Mi♭ çalarsa Do Minör duyulur.',
      },
    ],
  },
  {
    level: 10,
    tips: [
      {
        id: 'map-first',
        kind: 'read',
        title: 'Önce haritayı çıkar',
        text: 'Yeni bir esere başlamadan her ölçünün akorunu kurşun kalemle üstüne yaz. Sonra çalarken notaları tek tek değil, akor akor okursun: göz harita üzerinde ilerler, el kalıbı zaten bilir.',
      },
      {
        id: 'same-figure',
        kind: 'read',
        title: 'Figür aynıysa yalnız bası izle',
        text: 'Bach’ın prelüdlerinde ve Ay Işığı’nda el her ölçüde aynı figürü çalar. Figürü bir kez tanı; sonraki ölçülerde yalnız değişen notalara ve basa bak. Çoğu zaman tek bir nota değişir.',
      },
      {
        id: 'block-first',
        kind: 'play',
        title: 'Önce blok akor çal',
        text: 'Kırık akorlu bir eseri (Bach, Ay Işığı) öğrenirken her ölçünün akorunu önce blok olarak bas, ölçüden ölçüye geçişi öyle çalış. Parmaklar akorların yerini öğrenince figürü geri getir.',
      },
      {
        id: 'voice-top',
        kind: 'play',
        title: 'Ezgiyi öne çıkar',
        text: 'Ay Işığı’nda ve Gymnopédie’de ezgi akorun en üst notasıdır. Sağ elin dış parmağıyla (4 ve 5) biraz daha ağır bas, iç notaları hafif çal: akor eşlik olur, ezgi duyulur.',
      },
    ],
  },
]

/** A level's tips. */
export const tipsOf = (level: number): ReadingTip[] => READING_TIPS.find((t) => t.level === level)?.tips ?? []

/** The level of an Atölye lesson by its id ("read-5-3", "read-2-post"), or null. */
export function levelOfLesson(id: string): number | null {
  const m = id.match(/^read-(\d+)-/)
  return m ? Number(m[1]) : null
}

/** A tip for the report of a lesson of `level`: a playing tip when reading tips were given already. */
export function tipForReport(level: number, hadTraps: boolean, random: () => number = Math.random): ReadingTip | null {
  const tips = tipsOf(level)
  const wanted = tips.filter((t) => t.kind === (hadTraps ? 'play' : random() < 0.5 ? 'read' : 'play'))
  const from = wanted.length ? wanted : tips
  return from.length ? from[Math.floor(random() * from.length)] : null
}
