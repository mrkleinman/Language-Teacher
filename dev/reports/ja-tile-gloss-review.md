# Japanese word tiles: both meanings (review)

The owner asked for the Japanese word tiles to be fixed the way the Thai ones were (ถูก "cheap / correct"): the small English text under the romaji on the "Repeat aloud" screen showed only the first meaning of a word. 高い (expensive / high) showed "expensive", まだ (still / not yet) showed "still", and 熱い (hot (object/food)) showed "hot (object", half a bracket.

## What was wrong

A tile (`pair.segments[].english`) is made from the word's dictionary gloss by keeping only its first part. Two different rules do the cutting:

- **A. The test generator's word cutter** (`gen2JaSegments`) cuts at `/`, `;` or `,`. It does not respect brackets, so a gloss with a slash inside a bracket is cut inside it.
- **B. The gap-fill module path** (the gloss map in `moduleExchange`, used by `jaModuleRender`) cuts at `;`, `,`, `/` or `(`. It never leaves half a bracket, but a gloss that starts with a bracket gives an empty tile.

The bank has **3085** words (ids and Japanese spellings are unique). **1479** glosses have more than one part outside brackets (55 with a slash, 1424 with only commas, none with a semicolon), so the tile shows only the first part for all of them. 12 more have a separator only inside a bracket (one meaning, so nothing is hidden). **15** words had half a bracket on the tile under rule A (listed below).

## Where a Japanese tile is made (every place)

Line numbers are in `dev/tt.jsx` after this change.

| # | Place | Line | What it does | Changed? |
|---|---|---|---|---|
| 1 | `gen2JaSegments` (the test generator's word cutter) | 22432 (the tile: 22465) | `english` = first part of the word's gloss, cut at `/` `;` `,` (rule A) | **yes**: `jaTileGloss(lw.english, lw.id, 'first')` |
| 2 | `japaneseTargetGroupAdapter.moduleExchange` (the gap-fill module path's gloss map) | 65102 (the tile: 65103) | the gloss map is handed to `jaModuleRender`, which sets each content word's `english` to `gloss(lemma)` (line 64285) | **yes**: `jaTileGloss(w.english, w.id, 'module')` |
| 3 | `jaModuleRender`, the module slot (the word being practised) | 64289 | `english` = the whole gloss (`target.english`) | no: shows every meaning already |
| 4 | `jaRepairPairStructure` (structural repair of a pair) | 61015 (the lexicon: 61021; the tile: 61062 and the line after) | `english` = the whole gloss of the word | no: shows every meaning already |
| 5 | `jaCanonicalGloss`, used by the quality check (two places) | 57954 (used at 58009 and 58130) | the stored whole gloss replaces a segment's text when the surface is a bank word | no: shows every meaning already |
| 6 | `jaFallbackRecall` | 63269 | builds its segments with `jaRepairPairStructure` (4), or a single segment with `target.english` (whole gloss) | no |
| 7 | The three model-prompt word lists (`const gloss = w => …split(/[;,/(]/)[0]`) | 60951, 63491, 64997 | the "ALLOWED CONTENT" line of a prompt; not a tile | no (the tests pin that they stay) |
| 8 | The Player, Japanese "Repeat aloud" tiles | 48859 | shows the tile; for a SAVED track it now shows `jaTileDisplay(s)` | **yes** (display only) |

Mandarin (`s.english` from the lexicon whole gloss) and Cantonese (the module pack's own English) tiles do not come from these places and are not touched.

## What changed

- `JA_TILE_GLOSS` (tt.jsx line 22220): a frozen table, bank id -> tile text. **153** entries. Each text is the two main meanings joined with " / ", the taught meaning first, at most 24 characters. The bank itself (`RAW_JAPANESE_VOCAB`), the word list and the learner list are not touched (the tests check a hash of every id, Japanese spelling and English).
- `jaTileGloss(gloss, id, how)` (line 22406): the one place a dictionary gloss becomes a cut tile. `how` is `'first'` (rule A) or `'module'` (rule B). It returns the table text when the id is in the table **and the gloss that came in is the bank's own gloss for that id** (a word edited by hand keeps the old rule). Otherwise it returns the v783 text, with one repair: a cut is never made inside a bracket (rule A only; rule B never did).
- Switch: `jaTileGlossSetEnabled(on)` / `jaTileGlossOn()` (line 22376), default **ON**. Off is exactly v783 (the tests compare against a reference recorded from the unchanged v783 build, `dev/fixtures/ja-tile-gloss-v783-reference.json`).
- Saved tracks: `jaTileDisplay(segment)` (line 22421), used by the Player. See "Saved tracks" below.

## Method

Every row of the Japanese bank (3085) was read. A gloss is "multi-part" when it still holds `/`, `;` or `,` outside its brackets (1479 of them). Each was put in one of two groups:

- **(a) synonyms or elaboration** ("okay / all right", "shop, store", "thanks, gratitude"): left alone. The first part says it.
- **(b) genuinely different meanings** ("expensive / high", "still / not yet", "key, lock", "year, age"): a table entry, at most two meanings, the taught meaning first.

A comma-only gloss is read as a list of near-synonyms unless it names two different things. Entries are written with the same words as the gloss; where the gloss's second part is longer than the tile has room for, a shorter wording is used and flagged [r]. The five entries whose second meaning is an ordinary dictionary sense that the gloss does not list are flagged [+] and listed for the owner to confirm.

Table: **153** entries (122 both meanings straight from the gloss, 26 shortened or reworded from the gloss [r], 5 senses beyond the gloss [+]). Left alone: **1326** multi-part glosses.

Length: the cap is 24 characters. The longest entries: 25 いる «exist / have (animate)» (22); 259 少し «a bit / a little while» (22); 271 頂く «receive / eat (humble)» (22); 546 サービス «service / on the house» (22); 573 信号 «signal / traffic light» (22); 623 何度 «how many times / degrees» (24); 692 受付 «receptionist / reception» (24); 696 楽しみ «enjoyment / anticipation» (24); 873 付き合う «socialize / go out with» (23); 1048 相手 «opponent / other party» (22); 1140 守る «protect / keep (rules)» (22); 1452 田舎 «hometown / countryside» (22); 2009 他人 «other people / stranger» (23); 2318 沸く «boil / get loud (crowd)» (23); 2714 顔色 «complexion / expression» (23).

## Needs the owner to confirm: meanings added beyond the gloss [+]

These are ordinary dictionary meanings that the vocabulary entry does not list. They are in the table because the owner asked for every word with more than one everyday meaning, but they are the least certain entries. Each is one line in `JA_TILE_GLOSS` to remove.

| id | Japanese | reading | gloss in the bank | new tile | why |
|---|---|---|---|---|---|
| 245 | 消す | けす | «switch off, turn off» | **switch off / erase** | gloss: switch off, turn off (erase is the other everyday sense of 消す: 消しゴム, 字を消す) |
| 794 | なかなか | なかなか | «rather, pretty» | **rather / not easily** | gloss: rather, pretty (なかなか + a negative = not easily, not readily) |
| 834 | 適当 | てきとう | «proper, adequate» | **proper / careless** | gloss: proper, adequate (適当に = in a casual, careless way) |
| 2057 | 背 | せ | «height, stature» | **height / back** | gloss: height, stature (背 is also the back of the body: 背中, 背を向ける) |
| 2903 | 課 | か | «section, division» | **section / lesson** | gloss: section, division (課 is also a lesson: 第一課) |

## Shortened or reworded from the gloss [r]

The meaning is the gloss's own; the wording is shorter or clearer so the pair fits the tile. The ten day counters (二日 … 二十日) read "two days / the 2nd" instead of "two days, second of the month".

| id | Japanese | reading | gloss in the bank | new tile |
|---|---|---|---|---|
| 25 | いる | いる | «exist / be / have (person or animal)» | **exist / have (animate)** |
| 241 | 失礼 | しつれい | «rudeness, to excuse oneself» | **rudeness / take leave** |
| 308 | 電気 | でんき | «electricity, electric light» | **electricity / light** |
| 406 | 桜 | さくら | «cherry tree, cherry blossom» | **cherry tree / blossom** |
| 692 | 受付 | うけつけ | «receptionist, information office» | **receptionist / reception** |
| 696 | 楽しみ | たのしみ | «enjoyment, something looked forward to» | **enjoyment / anticipation** |
| 782 | 無理 | むり | «unreasonable, impossible» | **too much / impossible** |
| 873 | 付き合う | つきあう | «socialize with, see (someone)» | **socialize / go out with** |
| 977 | 六日 | むいか | «six days, sixth of the month» | **six days / the 6th** |
| 983 | 五日 | いつか | «five days, fifth of the month» | **five days / the 5th** |
| 984 | 八日 | ようか | «eight days, eighth of the month» | **eight days / the 8th** |
| 986 | 二十日 | はつか | «20 days, 20th of the month» | **20 days / the 20th** |
| 987 | 二日 | ふつか | «two days, second of the month» | **two days / the 2nd** |
| 989 | 三日 | みっか | «three days, third of the month» | **three days / the 3rd** |
| 990 | 十日 | とおか | «ten days, tenth of the month» | **ten days / the 10th** |
| 1026 | 四日 | よっか | «four days, fourth of the month» | **four days / the 4th** |
| 1040 | 消える | きえる | «be extinguished, disappear» | **go out / disappear** |
| 1140 | 守る | まもる | «protect, observe» | **protect / keep (rules)** |
| 1403 | どきどき | どきどき | «feel excited, feel nervous» | **excited / nervous** |
| 1745 | 小指 | こゆび | «little finger, little toe» | **little finger / toe** |
| 2072 | 九日 | ここのか | «nine days, ninth of the month» | **nine days / the 9th** |
| 2075 | 七日 | なのか | «seven days, seventh of the month» | **seven days / the 7th** |
| 2318 | 沸く | わく | «boil, get loud (crowd applause etc.)» | **boil / get loud (crowd)** |
| 2601 | 中指 | なかゆび | «middle finger, middle toe» | **middle finger / toe** |
| 2714 | 顔色 | かおいろ | «complexion, facial expression» | **complexion / expression** |
| 2797 | 監督 | かんとく | «supervisor, film director» | **supervisor / director** |

## Cut damage fixed: a gloss cut inside a bracket (15 words, not in the table: fixed by the rule)

Rule A cut these glosses at a `/` or `,` that is inside a bracket and left half a bracket on the tile. The new rule cuts at the first separator outside every bracket and takes the bracketed words out. Rule B (the module path) already stopped at the bracket and is unchanged.

| id | Japanese | reading | gloss in the bank | v783 tile (writer) | v783 tile (module path) | new tile (writer) |
|---|---|---|---|---|---|---|
| 159 | 熱い | あつい | «hot (object/food)» | «hot (object» | «hot» | **hot** |
| 160 | 冷たい | つめたい | «cold (object/drink)» | «cold (object» | «cold» | **cold** |
| 615 | 医者 | いしゃ | «doctor (colloquial, plain)» | «doctor (colloquial» | «doctor» | **doctor** |
| 889 | かかる | かかる | «catch (a cold, etc.), come down with» | «catch (a cold» | «catch» | **catch** |
| 972 | 開く | あく | «open (books, eyes, etc.)» | «open (books» | «open» | **open** |
| 1329 | 中心 | ちゅうしん | «center (of a circle, etc.), core» | «center (of a circle» | «center» | **center** |
| 1890 | 乗り遅れる | のりおくれる | «miss (a train, bus, etc.)» | «miss (a train» | «miss» | **miss** |
| 1928 | センター | センター | «center (for an activity, etc.), hub» | «center (for an activity» | «center» | **center** |
| 2004 | 会員 | かいいん | «member (of an association, society, etc.)» | «member (of an association» | «member» | **member** |
| 2097 | 良い | よい | «good (formal/written form)» | «good (formal» | «good» | **good** |
| 2619 | 市場 | しじょう | «market (industrial, financial, etc.)» | «market (industrial» | «market» | **market** |
| 2756 | 日付け | ひづけ | «date (written in a document, etc.)» | «date (written in a document» | «date» | **date** |
| 2811 | 登場 | とうじょう | «appearance (on stage, etc.)» | «appearance (on stage» | «appearance» | **appearance** |
| 2890 | 昨年 | さくねん | «last year (formal, often used in writing)» | «last year (formal» | «last year» | **last year** |
| 2928 | 建設 | けんせつ | «construction (of a building, road, bridge, etc.)» | «construction (of a building» | «construction» | **construction** |

## All changed entries (153)

"v783 tile (writer)" is what rule A showed; "v783 tile (module path)" is what rule B showed (the two differ only where a gloss has a bracket before its first separator). Flags: [r] shortened or reworded; [+] meaning added beyond the gloss.

| id | Japanese | reading | gloss in the bank | v783 tile (writer) | v783 tile (module path) | new tile | why |
|---|---|---|---|---|---|---|---|
| 17 | すみません | すみません | «excuse me / sorry» | «excuse me» | «excuse me» | **excuse me / sorry** | getting attention vs apologising |
| 19 | 見る | みる | «see / watch» | «see» | «see» | **see / watch** | both meanings are in the gloss |
| 24 | ある | ある | «exist / have (thing)» | «exist» | «exist» | **exist / have (thing)** | exist vs possess |
| 25 | いる | いる | «exist / be / have (person or animal)» | «exist» | «exist» | **exist / have (animate)** | [r] exist / have for a person or animal (gloss: exist / be / have (person or animal)); third meaning not shown: have |
| 31 | もう | もう | «already / anymore» | «already» | «already» | **already / anymore** | both meanings are in the gloss |
| 32 | まだ | まだ | «still / not yet» | «still» | «still» | **still / not yet** | both meanings are in the gloss |
| 37 | 聞く | きく | «listen / ask» | «listen» | «listen» | **listen / ask** | both meanings are in the gloss |
| 48 | 持つ | もつ | «hold / have» | «hold» | «hold» | **hold / have** | both meanings are in the gloss |
| 64 | 高い | たかい | «expensive / high» | «expensive» | «expensive» | **expensive / high** | both meanings are in the gloss |
| 70 | 早い | はやい | «early / fast» | «early» | «early» | **early / fast** | both meanings are in the gloss |
| 71 | 遅い | おそい | «late / slow» | «late» | «late» | **late / slow** | both meanings are in the gloss |
| 97 | ご飯 | ごはん | «meal / rice» | «meal» | «meal» | **meal / rice** | both meanings are in the gloss |
| 100 | 知る | しる | «know / find out» | «know» | «know» | **know / find out** | both meanings are in the gloss |
| 107 | 電話 | でんわ | «phone / call» | «phone» | «phone» | **phone / call** | both meanings are in the gloss |
| 110 | 時間 | じかん | «time / hours» | «time» | «time» | **time / hours** | both meanings are in the gloss |
| 117 | 道 | みち | «road / way» | «road» | «road» | **road / way** | both meanings are in the gloss |
| 118 | 問題 | もんだい | «problem / question» | «problem» | «problem» | **problem / question** | both meanings are in the gloss |
| 128 | 教える | おしえる | «teach / tell» | «teach» | «teach» | **teach / tell** | both meanings are in the gloss |
| 129 | 覚える | おぼえる | «remember / learn» | «remember» | «remember» | **remember / learn** | both meanings are in the gloss |
| 147 | 違う | ちがう | «different / wrong» | «different» | «different» | **different / wrong** | both meanings are in the gloss |
| 163 | きれい | きれい | «clean / pretty» | «clean» | «clean» | **clean / pretty** | both meanings are in the gloss |
| 213 | 絶対 | ぜったい | «absolutely, never» | «absolutely» | «absolutely» | **absolutely / never** | both meanings are in the gloss |
| 228 | 怖い | こわい | «scary, be afraid» | «scary» | «scary» | **scary / be afraid** | both meanings are in the gloss |
| 241 | 失礼 | しつれい | «rudeness, to excuse oneself» | «rudeness» | «rudeness» | **rudeness / take leave** | [r] gloss: rudeness, to excuse oneself |
| 245 | 消す | けす | «switch off, turn off» | «switch off» | «switch off» | **switch off / erase** | [+] gloss: switch off, turn off (erase is the other everyday sense of 消す: 消しゴム, 字を消す) |
| 248 | 引く | ひく | «draw, pull» | «draw» | «draw» | **draw / pull** | both meanings are in the gloss |
| 259 | 少し | すこし | «a bit, a little while» | «a bit» | «a bit» | **a bit / a little while** | both meanings are in the gloss |
| 271 | 頂く | いただく | «receive, eat (humble)» | «receive» | «receive» | **receive / eat (humble)** | both meanings are in the gloss |
| 276 | 前 | まえ | «front, before» | «front» | «front» | **front / before** | both meanings are in the gloss |
| 281 | 綺麗 | きれい | «pretty, clean» | «pretty» | «pretty» | **pretty / clean** | both meanings are in the gloss |
| 291 | よく | よく | «often, well» | «often» | «often» | **often / well** | both meanings are in the gloss |
| 295 | ほとんど | ほとんど | «almost, hardly» | «almost» | «almost» | **almost / hardly** | both meanings are in the gloss |
| 296 | 話 | はなし | «talk, story» | «talk» | «talk» | **talk / story** | both meanings are in the gloss |
| 307 | いくつ | いくつ | «how many, how old» | «how many» | «how many» | **how many / how old** | both meanings are in the gloss |
| 308 | 電気 | でんき | «electricity, electric light» | «electricity» | «electricity» | **electricity / light** | [r] gloss: electricity, electric light |
| 316 | 大変 | たいへん | «awful, hard» | «awful» | «awful» | **awful / hard** | both meanings are in the gloss |
| 318 | 今度 | こんど | «this time, next time» | «this time» | «this time» | **this time / next time** | both meanings are in the gloss |
| 337 | 足 | あし | «leg, foot» | «leg» | «leg» | **leg / foot** | both meanings are in the gloss |
| 345 | 酒 | さけ | «alcohol, rice wine» | «alcohol» | «alcohol» | **alcohol / rice wine** | both meanings are in the gloss |
| 358 | やる | やる | «do, give» | «do» | «do» | **do / give** | both meanings are in the gloss |
| 389 | 彼女 | かのじょ | «she, one's girlfriend» | «she» | «she» | **she / girlfriend** | both meanings are in the gloss |
| 406 | 桜 | さくら | «cherry tree, cherry blossom» | «cherry tree» | «cherry tree» | **cherry tree / blossom** | [r] gloss: cherry tree, cherry blossom |
| 423 | 丁寧 | ていねい | «polite, careful» | «polite» | «polite» | **polite / careful** | both meanings are in the gloss |
| 444 | 先 | さき | «ahead, first» | «ahead» | «ahead» | **ahead / first** | both meanings are in the gloss |
| 460 | 見つかる | みつかる | «be found, be caught» | «be found» | «be found» | **be found / be caught** | both meanings are in the gloss |
| 464 | 彼 | かれ | «he, one's boyfriend» | «he» | «he» | **he / boyfriend** | both meanings are in the gloss |
| 478 | 暗い | くらい | «dark, gloomy» | «dark» | «dark» | **dark / gloomy** | both meanings are in the gloss |
| 518 | 客 | きゃく | «visitor, customer» | «visitor» | «visitor» | **visitor / customer** | both meanings are in the gloss |
| 544 | 空気 | くうき | «air, atmosphere» | «air» | «air» | **air / atmosphere** | both meanings are in the gloss |
| 546 | サービス | サービス | «service, on the house» | «service» | «service» | **service / on the house** | both meanings are in the gloss |
| 555 | うるさい | うるさい | «noisy, annoying» | «noisy» | «noisy» | **noisy / annoying** | both meanings are in the gloss |
| 562 | 鍵 | かぎ | «key, lock» | «key» | «key» | **key / lock** | both meanings are in the gloss |
| 566 | 中 | なか | «inside, middle» | «inside» | «inside» | **inside / middle** | both meanings are in the gloss |
| 568 | 無くす | なくす | «lose, get rid of» | «lose» | «lose» | **lose / get rid of** | both meanings are in the gloss |
| 573 | 信号 | しんごう | «signal, traffic light» | «signal» | «signal» | **signal / traffic light** | both meanings are in the gloss |
| 623 | 何度 | なんど | «how many times, how many degrees» | «how many times» | «how many times» | **how many times / degrees** | both meanings are in the gloss |
| 625 | ひどい | ひどい | «cruel, awful» | «cruel» | «cruel» | **cruel / awful** | both meanings are in the gloss |
| 631 | 間に合う | まにあう | «be in time, suffice» | «be in time» | «be in time» | **be in time / suffice** | both meanings are in the gloss |
| 639 | 急 | きゅう | «urgent, steep» | «urgent» | «urgent» | **urgent / steep** | both meanings are in the gloss |
| 665 | きつい | きつい | «tight, tough» | «tight» | «tight» | **tight / tough** | both meanings are in the gloss |
| 692 | 受付 | うけつけ | «receptionist, information office» | «receptionist» | «receptionist» | **receptionist / reception** | [r] gloss: receptionist, information office |
| 693 | 怒る | おこる | «get angry, scold» | «get angry» | «get angry» | **get angry / scold** | both meanings are in the gloss |
| 696 | 楽しみ | たのしみ | «enjoyment, something looked forward to» | «enjoyment» | «enjoyment» | **enjoyment / anticipation** | [r] gloss: enjoyment, something looked forward to |
| 724 | 違い | ちがい | «difference, mistake» | «difference» | «difference» | **difference / mistake** | both meanings are in the gloss |
| 770 | いらっしゃる | いらっしゃる | «come, go (honorific)» | «come» | «come» | **come / go (honorific)** | both meanings are in the gloss |
| 781 | 早く | はやく | «early, soon» | «early» | «early» | **early / soon** | both meanings are in the gloss |
| 782 | 無理 | むり | «unreasonable, impossible» | «unreasonable» | «unreasonable» | **too much / impossible** | [r] gloss: unreasonable, impossible |
| 794 | なかなか | なかなか | «rather, pretty» | «rather» | «rather» | **rather / not easily** | [+] gloss: rather, pretty (なかなか + a negative = not easily, not readily) |
| 800 | 熱 | ねつ | «heat, fever» | «heat» | «heat» | **heat / fever** | both meanings are in the gloss |
| 826 | 順番 | じゅんばん | «order, turn» | «order» | «order» | **order / turn** | both meanings are in the gloss |
| 834 | 適当 | てきとう | «proper, adequate» | «proper» | «proper» | **proper / careless** | [+] gloss: proper, adequate (適当に = in a casual, careless way) |
| 857 | あっさり | あっさり | «bluntly, easily» | «bluntly» | «bluntly» | **bluntly / easily** | both meanings are in the gloss |
| 868 | 落ち着く | おちつく | «calm down, settle in» | «calm down» | «calm down» | **calm down / settle in** | both meanings are in the gloss |
| 873 | 付き合う | つきあう | «socialize with, see (someone)» | «socialize with» | «socialize with» | **socialize / go out with** | [r] gloss: socialize with, see (someone) |
| 890 | 元 | もと | «origin, former» | «origin» | «origin» | **origin / former** | both meanings are in the gloss |
| 920 | 娘 | むすめ | «daughter, girl» | «daughter» | «daughter» | **daughter / girl** | both meanings are in the gloss |
| 926 | 年 | とし | «year, age» | «year» | «year» | **year / age** | both meanings are in the gloss |
| 931 | 笑う | わらう | «laugh, smile» | «laugh» | «laugh» | **laugh / smile** | both meanings are in the gloss |
| 947 | 木 | き | «tree, wood» | «tree» | «tree» | **tree / wood** | both meanings are in the gloss |
| 950 | 低い | ひくい | «low, short» | «low» | «low» | **low / short** | both meanings are in the gloss |
| 964 | 時計 | とけい | «clock, watch» | «clock» | «clock» | **clock / watch** | both meanings are in the gloss |
| 965 | 掛ける | かける | «hang, put on» | «hang» | «hang» | **hang / put on** | both meanings are in the gloss |
| 977 | 六日 | むいか | «six days, sixth of the month» | «six days» | «six days» | **six days / the 6th** | [r] shortened: "sixth of the month" -> "the 6th" |
| 983 | 五日 | いつか | «five days, fifth of the month» | «five days» | «five days» | **five days / the 5th** | [r] shortened: "fifth of the month" -> "the 5th" |
| 984 | 八日 | ようか | «eight days, eighth of the month» | «eight days» | «eight days» | **eight days / the 8th** | [r] shortened: "eighth of the month" -> "the 8th" |
| 986 | 二十日 | はつか | «20 days, 20th of the month» | «20 days» | «20 days» | **20 days / the 20th** | [r] shortened: "20th of the month" -> "the 20th" |
| 987 | 二日 | ふつか | «two days, second of the month» | «two days» | «two days» | **two days / the 2nd** | [r] shortened: "second of the month" -> "the 2nd" |
| 989 | 三日 | みっか | «three days, third of the month» | «three days» | «three days» | **three days / the 3rd** | [r] shortened: "third of the month" -> "the 3rd" |
| 990 | 十日 | とおか | «ten days, tenth of the month» | «ten days» | «ten days» | **ten days / the 10th** | [r] shortened: "tenth of the month" -> "the 10th" |
| 992 | 言葉 | ことば | «word, language» | «word» | «word» | **word / language** | both meanings are in the gloss |
| 1026 | 四日 | よっか | «four days, fourth of the month» | «four days» | «four days» | **four days / the 4th** | [r] shortened: "fourth of the month" -> "the 4th" |
| 1040 | 消える | きえる | «be extinguished, disappear» | «be extinguished» | «be extinguished» | **go out / disappear** | [r] gloss: be extinguished, disappear |
| 1048 | 相手 | あいて | «opponent, the other party» | «opponent» | «opponent» | **opponent / other party** | both meanings are in the gloss |
| 1050 | 薄い | うすい | «thin, weak» | «thin» | «thin» | **thin / weak** | both meanings are in the gloss |
| 1067 | 指 | ゆび | «finger, toe» | «finger» | «finger» | **finger / toe** | both meanings are in the gloss |
| 1089 | タバコ | タバコ | «tobacco, cigarette» | «tobacco» | «tobacco» | **tobacco / cigarette** | both meanings are in the gloss |
| 1107 | 運動 | うんどう | «movement, exercise» | «movement» | «movement» | **movement / exercise** | both meanings are in the gloss |
| 1140 | 守る | まもる | «protect, observe» | «protect» | «protect» | **protect / keep (rules)** | [r] gloss: protect, observe |
| 1142 | 許す | ゆるす | «permit, forgive» | «permit» | «permit» | **permit / forgive** | both meanings are in the gloss |
| 1148 | 明るい | あかるい | «bright, cheerful» | «bright» | «bright» | **bright / cheerful** | both meanings are in the gloss |
| 1170 | 青 | あお | «blue, green» | «blue» | «blue» | **blue / green** | both meanings are in the gloss |
| 1190 | 信じる | しんじる | «believe, trust» | «believe» | «believe» | **believe / trust** | both meanings are in the gloss |
| 1240 | 材料 | ざいりょう | «material, ingredient» | «material» | «material» | **material / ingredient** | both meanings are in the gloss |
| 1302 | 噛む | かむ | «bite, chew» | «bite» | «bite» | **bite / chew** | both meanings are in the gloss |
| 1344 | 折る | おる | «break (something), fold (something)» | «break (something)» | «break» | **break / fold** | both meanings are in the gloss |
| 1403 | どきどき | どきどき | «feel excited, feel nervous» | «feel excited» | «feel excited» | **excited / nervous** | [r] gloss: feel excited, feel nervous |
| 1441 | 主人 | しゅじん | «one’s husband, master» | «one’s husband» | «one’s husband» | **husband / master** | both meanings are in the gloss |
| 1452 | 田舎 | いなか | «hometown, countryside» | «hometown» | «hometown» | **hometown / countryside** | both meanings are in the gloss |
| 1591 | いよいよ | いよいよ | «finally, any moment» | «finally» | «finally» | **finally / any moment** | both meanings are in the gloss |
| 1645 | 雷 | かみなり | «thunder, lightning» | «thunder» | «thunder» | **thunder / lightning** | both meanings are in the gloss |
| 1718 | 捕まえる | つかまえる | «catch, arrest» | «catch» | «catch» | **catch / arrest** | both meanings are in the gloss |
| 1745 | 小指 | こゆび | «little finger, little toe» | «little finger» | «little finger» | **little finger / toe** | [r] gloss: little finger, little toe |
| 1777 | コーナー | コーナー | «section (of a store etc.), corner» | «section (of a store etc.)» | «section» | **section / corner** | both meanings are in the gloss |
| 1902 | 会 | かい | «meeting, association» | «meeting» | «meeting» | **meeting / association** | both meanings are in the gloss |
| 1903 | 点 | てん | «point (of concern), dot» | «point (of concern)» | «point» | **point / dot** | both meanings are in the gloss |
| 1916 | 認める | みとめる | «recognize, permit» | «recognize» | «recognize» | **recognize / permit** | both meanings are in the gloss |
| 1957 | 営業 | えいぎょう | «business, sales» | «business» | «business» | **business / sales** | both meanings are in the gloss |
| 1981 | 疑問 | ぎもん | «question, doubt» | «question» | «question» | **question / doubt** | both meanings are in the gloss |
| 1982 | 応援 | おうえん | «support, cheering» | «support» | «support» | **support / cheering** | both meanings are in the gloss |
| 2009 | 他人 | たにん | «other people, stranger» | «other people» | «other people» | **other people / stranger** | both meanings are in the gloss |
| 2016 | スタイル | スタイル | «style, physique» | «style» | «style» | **style / physique** | both meanings are in the gloss |
| 2033 | お嬢さん | おじょうさん | «young lady, daughter» | «young lady» | «young lady» | **young lady / daughter** | both meanings are in the gloss |
| 2057 | 背 | せ | «height, stature» | «height» | «height» | **height / back** | [+] gloss: height, stature (背 is also the back of the body: 背中, 背を向ける) |
| 2072 | 九日 | ここのか | «nine days, ninth of the month» | «nine days» | «nine days» | **nine days / the 9th** | [r] shortened: "ninth of the month" -> "the 9th" |
| 2075 | 七日 | なのか | «seven days, seventh of the month» | «seven days» | «seven days» | **seven days / the 7th** | [r] shortened: "seventh of the month" -> "the 7th" |
| 2085 | 文章 | ぶんしょう | «sentence, writing» | «sentence» | «sentence» | **sentence / writing** | both meanings are in the gloss |
| 2094 | 丈夫 | じょうぶ | «healthy, sturdy» | «healthy» | «healthy» | **healthy / sturdy** | both meanings are in the gloss |
| 2212 | 生む | うむ | «give birth, produce» | «give birth» | «give birth» | **give birth / produce** | both meanings are in the gloss |
| 2261 | 破る | やぶる | «tear, breach» | «tear» | «tear» | **tear / breach** | both meanings are in the gloss |
| 2282 | テキスト | テキスト | «text, textbook» | «text» | «text» | **text / textbook** | both meanings are in the gloss |
| 2310 | 写す | うつす | «copy, photograph» | «copy» | «copy» | **copy / photograph** | both meanings are in the gloss |
| 2316 | ひげ | ひげ | «beard, moustache» | «beard» | «beard» | **beard / moustache** | both meanings are in the gloss |
| 2318 | 沸く | わく | «boil, get loud (crowd applause etc.)» | «boil» | «boil» | **boil / get loud (crowd)** | [r] gloss: boil, get loud (crowd applause etc.) |
| 2353 | 真っ青 | まっさお | «deep-blue, pale» | «deep-blue» | «deep-blue» | **deep blue / pale** | both meanings are in the gloss |
| 2358 | 延ばす | のばす | «extend, postpone» | «extend» | «extend» | **extend / postpone** | both meanings are in the gloss |
| 2390 | 顎 | あご | «jaw, chin» | «jaw» | «jaw» | **jaw / chin** | both meanings are in the gloss |
| 2401 | 爪 | つめ | «nail, claw» | «nail» | «nail» | **nail / claw** | both meanings are in the gloss |
| 2462 | 組 | くみ | «school class, group, pair» | «school class» | «school class» | **school class / group** | both meanings are in the gloss; third meaning not shown: pair |
| 2481 | 伸びる | のびる | «stretch, grow» | «stretch» | «stretch» | **stretch / grow** | both meanings are in the gloss |
| 2523 | なお | なお | «still, in addition» | «still» | «still» | **still / in addition** | both meanings are in the gloss |
| 2562 | 採用 | さいよう | «employment, adoption» | «employment» | «employment» | **employment / adoption** | both meanings are in the gloss |
| 2573 | 技術 | ぎじゅつ | «skill, technology» | «skill» | «skill» | **skill / technology** | both meanings are in the gloss |
| 2601 | 中指 | なかゆび | «middle finger, middle toe» | «middle finger» | «middle finger» | **middle finger / toe** | [r] gloss: middle finger, middle toe |
| 2648 | 中毒 | ちゅうどく | «poisoning, addiction» | «poisoning» | «poisoning» | **poisoning / addiction** | both meanings are in the gloss |
| 2714 | 顔色 | かおいろ | «complexion, facial expression» | «complexion» | «complexion» | **complexion / expression** | [r] gloss: complexion, facial expression |
| 2797 | 監督 | かんとく | «supervisor, film director» | «supervisor» | «supervisor» | **supervisor / director** | [r] gloss: supervisor, film director |
| 2808 | 障害 | しょうがい | «obstacle, disorder» | «obstacle» | «obstacle» | **obstacle / disorder** | both meanings are in the gloss |
| 2855 | 人物 | じんぶつ | «character, person» | «character» | «character» | **character / person** | both meanings are in the gloss |
| 2861 | 有効 | ゆうこう | «effective, valid» | «effective» | «effective» | **effective / valid** | both meanings are in the gloss |
| 2863 | 舞台 | ぶたい | «stage, setting» | «stage» | «stage» | **stage / setting** | both meanings are in the gloss |
| 2886 | 罪 | つみ | «crime, sin» | «crime» | «crime» | **crime / sin** | both meanings are in the gloss |
| 2903 | 課 | か | «section, division» | «section» | «section» | **section / lesson** | [+] gloss: section, division (課 is also a lesson: 第一課) |
| 3026 | 利益 | りえき | «profit, benefit» | «profit» | «profit» | **profit / benefit** | both meanings are in the gloss |

## Glosses with a third meaning that the tile does not show

25 いる «exist / be / have (person or animal)»; 2462 組 «school class, group, pair». The tile holds two meanings; the whole gloss is still on the word list and on every path that copies the whole gloss.

## Left alone: synonyms or elaboration (ids only, 1326)

1 5 12 16 30 33 36 39 43 46 52 54 55 56 58 60 62 73 74 76 91 92 93 112 116 148 152 153 165 191 192 212 217 220 221 227 229 230 233 234 235 236 238 239 240 242 246 247 249 253 254 260 262 263 267 268 269 272 273 277 279 283 287 288 289 292 293 294 297 300 301 302 303 304 306 310 312 313 314 315 322 325 327 329 331 334 339 348 351 360 361 364 365 370 371 372 374 377 379 381 382 384 391 393 395 399 402 405 408 409 411 417 421 424 429 434 435 436 440 452 453 458 459 463 466 468 469 470 471 473 474 476 477 479 486 490 498 499 500 501 502 503 504 505 508 509 513 515 517 523 525 528 529 530 531 532 535 536 537 539 540 541 547 548 549 550 552 553 554 556 558 559 563 564 567 569 571 574 575 576 577 578 579 580 581 582 583 584 586 587 588 592 596 597 598 599 600 608 610 612 613 614 617 618 619 620 624 627 629 630 632 633 634 637 638 640 641 642 644 645 648 651 652 655 658 662 663 664 666 668 672 673 674 676 678 679 684 685 686 689 690 691 694 695 700 703 704 706 707 708 710 711 712 714 717 721 722 723 725 726 727 728 729 730 731 732 733 734 735 736 739 740 742 743 751 760 764 767 768 771 774 775 776 777 778 779 787 788 790 791 792 795 798 799 820 827 828 830 831 833 836 837 838 839 841 843 844 846 847 848 854 855 856 858 861 862 864 865 867 870 871 876 878 886 887 888 889 891 894 896 897 899 900 901 902 904 905 906 907 909 910 912 914 915 917 923 927 930 940 943 945 948 955 958 961 968 970 973 975 979 980 995 997 998 1001 1003 1010 1011 1012 1015 1020 1021 1031 1034 1035 1036 1037 1038 1039 1041 1042 1043 1045 1049 1051 1068 1070 1071 1072 1073 1074 1076 1077 1078 1094 1095 1096 1100 1101 1102 1104 1108 1111 1114 1116 1117 1118 1119 1122 1128 1129 1130 1131 1132 1133 1135 1136 1137 1138 1143 1145 1149 1152 1153 1154 1156 1160 1161 1162 1163 1164 1165 1166 1169 1172 1173 1174 1175 1176 1177 1178 1182 1183 1184 1187 1189 1191 1192 1193 1194 1195 1200 1201 1202 1203 1205 1206 1210 1212 1213 1214 1215 1216 1218 1219 1221 1222 1223 1224 1226 1227 1228 1231 1233 1236 1237 1238 1239 1241 1242 1244 1250 1253 1254 1255 1258 1259 1265 1267 1270 1271 1277 1278 1279 1280 1282 1283 1285 1286 1287 1293 1294 1295 1297 1299 1303 1306 1308 1310 1311 1314 1315 1317 1318 1320 1321 1324 1326 1327 1328 1329 1330 1332 1333 1334 1335 1337 1338 1339 1340 1341 1347 1356 1357 1359 1361 1363 1364 1378 1381 1383 1386 1393 1395 1396 1397 1405 1406 1411 1417 1420 1422 1436 1437 1438 1439 1440 1445 1451 1456 1459 1462 1463 1464 1467 1476 1478 1483 1485 1494 1495 1497 1498 1499 1505 1507 1508 1510 1512 1517 1519 1520 1522 1523 1583 1585 1586 1587 1588 1590 1593 1597 1600 1601 1602 1603 1606 1607 1608 1610 1613 1614 1616 1617 1620 1621 1623 1626 1628 1630 1631 1632 1633 1634 1636 1639 1640 1641 1643 1644 1647 1648 1649 1651 1652 1653 1658 1661 1662 1663 1665 1666 1667 1668 1669 1670 1671 1672 1673 1674 1675 1676 1679 1681 1682 1683 1684 1686 1688 1689 1690 1691 1692 1695 1699 1700 1702 1703 1704 1705 1708 1710 1712 1713 1715 1716 1717 1720 1721 1722 1723 1726 1727 1728 1729 1733 1734 1735 1736 1737 1743 1744 1748 1757 1758 1759 1760 1762 1770 1771 1772 1776 1779 1782 1783 1784 1786 1789 1792 1795 1796 1798 1801 1803 1804 1811 1817 1819 1820 1822 1823 1827 1831 1834 1839 1840 1844 1847 1849 1870 1871 1877 1879 1885 1886 1887 1892 1893 1894 1898 1900 1904 1905 1907 1908 1910 1911 1913 1914 1915 1917 1919 1920 1921 1922 1924 1926 1927 1928 1929 1931 1936 1937 1938 1939 1940 1941 1942 1946 1947 1948 1949 1952 1953 1954 1958 1960 1961 1962 1963 1965 1966 1967 1969 1970 1972 1974 1975 1976 1978 1979 1980 1983 1987 1989 1990 1991 1992 1993 1994 1995 1996 1997 1998 2000 2001 2002 2003 2006 2008 2010 2011 2012 2017 2018 2020 2031 2034 2043 2044 2048 2049 2051 2052 2053 2056 2058 2059 2060 2063 2064 2065 2067 2077 2079 2086 2088 2092 2093 2095 2096 2099 2100 2101 2109 2112 2114 2118 2119 2123 2124 2125 2128 2131 2133 2144 2145 2147 2148 2149 2150 2151 2153 2154 2155 2157 2160 2161 2162 2165 2167 2171 2172 2173 2174 2175 2210 2213 2214 2215 2217 2218 2219 2221 2223 2225 2227 2229 2232 2233 2234 2235 2237 2238 2240 2241 2243 2244 2246 2247 2248 2252 2253 2258 2259 2263 2266 2270 2272 2273 2274 2277 2278 2280 2286 2287 2289 2292 2293 2294 2296 2297 2298 2299 2302 2304 2308 2309 2312 2314 2317 2326 2330 2332 2334 2337 2338 2340 2342 2343 2344 2346 2350 2351 2354 2355 2364 2365 2367 2369 2371 2373 2375 2376 2377 2380 2382 2383 2386 2387 2389 2392 2396 2397 2399 2403 2404 2406 2408 2409 2410 2411 2413 2415 2417 2418 2419 2420 2421 2424 2425 2426 2427 2428 2429 2430 2432 2434 2436 2437 2439 2440 2441 2447 2448 2449 2451 2464 2465 2467 2468 2472 2475 2477 2484 2485 2486 2488 2489 2494 2496 2502 2503 2504 2505 2506 2507 2508 2509 2511 2512 2516 2517 2518 2520 2522 2526 2529 2532 2533 2537 2538 2540 2543 2546 2549 2550 2557 2558 2560 2561 2563 2564 2566 2567 2568 2570 2571 2572 2574 2578 2579 2583 2587 2588 2589 2590 2591 2593 2594 2595 2596 2597 2600 2603 2605 2607 2608 2610 2611 2612 2613 2614 2616 2620 2621 2623 2624 2625 2627 2628 2629 2630 2632 2633 2634 2635 2637 2638 2639 2642 2643 2646 2647 2652 2656 2659 2663 2664 2668 2670 2671 2672 2677 2679 2681 2682 2685 2687 2689 2690 2692 2693 2696 2698 2699 2703 2704 2705 2706 2715 2716 2719 2720 2722 2724 2729 2731 2732 2733 2734 2735 2736 2737 2738 2740 2743 2745 2749 2754 2758 2760 2761 2765 2766 2767 2768 2769 2771 2772 2775 2776 2777 2778 2781 2782 2785 2786 2787 2789 2790 2791 2792 2793 2794 2795 2796 2798 2799 2800 2801 2802 2803 2804 2805 2806 2807 2809 2814 2815 2816 2817 2818 2822 2823 2824 2827 2828 2829 2830 2831 2832 2833 2835 2837 2839 2840 2841 2843 2844 2845 2846 2847 2848 2849 2850 2851 2852 2853 2854 2856 2857 2858 2860 2864 2866 2868 2869 2870 2871 2872 2873 2874 2875 2876 2877 2878 2879 2880 2882 2883 2884 2887 2888 2889 2895 2900 2902 2904 2905 2906 2907 2910 2912 2916 2917 2920 2921 2922 2925 2927 2929 2931 2934 2939 2940 2941 2942 2943 2944 2945 2947 2948 2949 2950 2953 2954 2955 2956 2958 2959 2960 2961 2962 2963 2964 2965 2967 2968 2969 2970 2972 2973 2974 2975 2976 2977 2978 2979 2981 2983 2984 2985 2988 2989 2990 2993 3000 3001 3002 3003 3004 3005 3006 3007 3008 3010 3011 3014 3016 3017 3018 3020 3027 3028 3029 3030 3032 3033 3034 3035 3036 3037 3038 3039 3040 3042 3043 3044 3045 3046 3047 3048 3050 9009 9012

Not in that list and not in the table: the 12 words whose only separator is inside a bracket, and the words whose gloss has no `/`, `;` or `,`.

### Borderline, left alone (the owner may want to flip these)

These read as two meanings but were left as synonyms or because the second meaning is rare or does not fit in 24 characters. Adding any of them is one line in `JA_TILE_GLOSS` (a reworded second part also needs `SECOND_OFF` in `tests127.js` to list its id).

| id | Japanese | reading | gloss in the bank | would be | why left |
|---|---|---|---|---|---|
| 339 | 白い | しろい | «white, blank» | white / blank | "blank" (a blank page) is a real second use, but "white" is the one a learner meets |
| 764 | 生 | なま | «raw, fresh» | raw / fresh | raw fish and fresh cream are two uses; they overlap in Japanese 生 |
| 583 | 頼む | たのむ | «order, ask for» | order / ask for | ordering food and asking a favour: one verb, one idea (request) |
| 1517 | 眠る | ねむる | «sleep, lie idle» | sleep / lie idle | "lie idle" is a rare use |
| 1601 | 一方 | いっぽう | «one way, the other party» | one way / other party | the gloss "one way, the other party" would be 25 characters on the tile (cap 24); needs a shorter wording |
| 1734 | 重たい | おもたい | «heavy, serious» | heavy / serious | serious (a heavy mood) is figurative; left |
| 2145 | 鳥 | とり | «bird, poultry» | bird / poultry | poultry (chicken meat) is a second use; a learner mostly meets 鳥 as bird |
| 1422 | 畳む | たたむ | «fold, shut, close» | fold / close | fold (a futon) and close down (a shop) are two uses of 畳む; the second is rare |
| 1160 | 皿 | さら | «plate, counter (for plates or helpings)» | plate / counter | the second is the counter word for plates; shown in the gloss, not a separate meaning to learn first |
| 2060 | 晩 | ばん | «evening, night (from sunset to bedtime)» | evening / night | near-synonyms in 晩 |
| 2878 | 取り上げる | とりあげる | «take, confiscate» | take up / confiscate | different uses of 取り上げる, the second is less common |
| 2880 | 応じる | おうじる | «answer, comply with» | answer / comply with | two uses of 応じる, both "respond" |
| 2538 | 対する | たいする | «face, be in response to» | face / be in response to | exactly 24 characters; awkward, so left |
| 915 | 大体 | だいたい | «about, anyway» | about / anyway | roughly / anyway: the gloss lists two adverb uses; the first is the taught one |
| 787 | 理由 | りゆう | «reason, excuse» | reason / excuse | close in meaning |
| 723 | 訳 | わけ | «reason, sense» | reason / sense | close in meaning (訳 is also "translation" and "meaning" in other entries) |
| 728 | 番 | ばん | «one’s turn, watch» | one's turn / watch | the second (a watch, as in guard duty) is rare |
| 1689 | 機嫌 | きげん | «mood, health» | mood / health | health (ご機嫌いかがですか) is the polite-greeting use |
| 2785 | 性 | せい | «gender, sexual activities» | gender / sexual activities | 26 characters; would need a shorter wording ("gender / sex") |
| 2418 | 鶏 | にわとり | «rooster, hen» | rooster / hen | two animals, one word for the learner (chicken); left as a pair of near-synonyms |
| 2424 | 肌 | はだ | «human skin, surface» | skin / surface | "surface" is a minor use |
| 1976 | 電子 | でんし | «electron, electronic» | electron / electronic | the same word, two forms |
| 2002 | 集中 | しゅうちゅう | «concentration, convergence» | concentration / convergence | 27 characters; the second is rare |
| 998 | 広い | ひろい | «wide, big» | wide / big | a spacious room is "wide" and "big"; near-synonyms |
| 930 | 狭い | せまい | «narrow, small» | narrow / small | near-synonyms for a room or a space |

## Tiles that stay empty in the module path (not changed)

Rule B cuts at `(`, so a gloss that starts with a bracket gives an empty tile on the gap-fill module lines: 222 全然 «(not ) at all»; 299 あまり «(not) much»; 386 父 «(speaker's) father»; 387 母 «(speaker's) mother»; 433 停留所 «(bus) stop»; 529 当たる «(go straight and) hit, strike»; 734 あんまり «(not) that much, (not) so much»; 928 姉 «(one's own) older sister»; 951 兄 «(one’s own) older brother»; 1001 奥さん «(somone else's) wife, married woman»; 1004 運賃 «(passenger) fare»; 1027 ご主人 «(someone else's) husband»; 1165 字 «(individual) character, letter»; 1241 匂い «(pleasant) smell, odor»; 1266 少しも «(not) in the least»; 1268 洋服 «(western-style) clothes»; 1442 お宅 «(someone else’s) home»; 1664 背中 «(one’s) back»; 1897 体温計 «(clinical) thermometer»; 1901 赤ん坊 «(human) baby»; 2103 兄さん «(one's own) older brother (polite)»; 2104 姉さん «(one's own) older sister (polite)»; 2140 おじ «(one's own) uncle»; 2141 おば «(one’s own) aunt»; 2262 録音 «(sound) recording»; 2750 げらげら «(laugh) out loud»; 2872 活躍 «(successful) performance, action»; 2951 貿易 «(export and import) trade»; 2962 すっと «(feel) refreshed, satisfied»; 3000 すやすや «(sleep) peacefully, soundly»; 3033 自ら «(for) oneself, personally». This is v783 behaviour; the new function returns the same empty text (the tests pin it). Giving those words a tile is a separate change.

## Saved tracks

A saved Japanese track keeps whatever tile text it was made with. The Player shows `jaTileDisplay(segment)` for each tile; nothing stored is changed.

- The word is identified for certain: by its **lemma** when the segment has one that is a bank word (the writer and the module path make the tile from the lemma's gloss, so 高くない with lemma 高い is the word 高い), otherwise by its **surface** when that is a bank word. A segment with neither is never touched.
- The tile is replaced only when its text is **exactly** what the old rule made for that word: rule A's first part ("expensive", "hot (object") or rule B's ("expensive", "hot"). It is then shown with what `jaTileGloss` gives for the word: the table text, or the repaired cut for the fifteen bracket words.
- Any other text is shown as it is: "costly", "Expensive", "high", an empty tile, a text already right ("hot"), the whole gloss, a word that is not in the bank.
- Judgement call: the owner said "by surface". Where a segment has a lemma that is a bank word, the lemma is used first because that is the word the tile was made from; where the surface is a bank word and there is no lemma, it is the surface. A surface that is a bank word whose lemma is a different bank word is read as the lemma's word (the tile text was made from the lemma).
- Edge: if someone edited a word's gloss by hand AND the tile text equals the first part of the bank's gloss, the saved tile is shown with the table text. A saved track does not carry the learner's gloss, so this cannot be told apart.

## Tests

`dev/tests127.js` (in `run_all.sh`): A the request (高い "expensive / high", まだ "still / not yet", forms such as 高くない); B brackets; C the table (every id real and once, at most 24 characters, two meanings, balanced, the taught meaning first, every entry changes the v783 tile); D every path (the writer and the module path use the one function; the whole-gloss paths are unchanged); E every word that is not in the table has exactly the v783 tile; F saved tracks and the Player; G the switch off equals v783 for all 3085 words, in the real writer and the real module path. The v783 reference is `dev/fixtures/ja-tile-gloss-v783-reference.json`.

## What this does not verify

- The Player on a phone: the tile row is wider for two meanings ("expensive / high"). The 24-character cap is the one used for Thai; how the Japanese row wraps at that width was not seen on a device.
- A live generation with the model: the tests use the real writer and the real module path, no network.
