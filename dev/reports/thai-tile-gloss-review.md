# Thai word tiles: both meanings (v782 review)

The owner, from a screenshot of the Thai player (ผมกลัวจะลงไม่ถูกสถานีครับ): the tile under ถูก said "cheap". In that sentence it means "correct, right". "In these situations can you put thuuk cheap/correct? can you check all vocab for these instances and correct them too."

## What was wrong

A word tile is made from the word's vocabulary gloss by keeping only the first part of it. Two different rules did the cutting:

- The writer (`thaiDeterministicWords`) cuts at `;` or `/` and takes out every `(...)`. A gloss with only commas ("cool, cold") is shown whole.
- The gloss lookup (`_GLOSS_LOOKUP`, which fills empty tiles in `enrichWordsWithCompounds`, `enrichGloss` and the compounds) cuts at `,` or `/` and keeps brackets.

So a word with two real meanings showed one of them (ถูก "cheap; correct, right" showed "cheap"), and a cut inside a bracket left half a bracket: v781 showed "to be (identity" for เป็น. In all, 10 writer tiles and 18 lookup tiles had half a bracket (writer: 38, 516, 692, 743, 744, 745, 750, 845, 1030, 1201; the lookup adds 230, 341, 700, 719, 905, 906, 909, 1162, 1260 and drops 1201).

Both are fixed by cutting only at a separator that is outside every bracket.

## What changed

- `thaiTileGloss(gloss, id, how)` (tt.jsx line 496) is the one place a vocabulary gloss becomes a tile gloss. A word in `THAI_TILE_GLOSS` (tt.jsx line 332, id -> tile text, both meanings joined with " / ") shows that text. Any other word keeps today's rule, with one change: a gloss is never cut inside a bracket. For every non-table word the tile is the v781 tile, except where v781 left half a bracket.
- The vocabulary itself is not touched (RAW_VOCAB `e` is unchanged, so every hash-pinned bank is unchanged). The table is keyed by RAW_VOCAB id.
- Writer path: the table text reaches every generated track at its last stage, `finaliseThaiTrackPhonetics` (line 25067), through `thaiTileUpgradeWords`. A tile is replaced only when it is exactly what the old rule would have made for that word; a more specific gloss the model wrote on purpose is never hidden.
- Saved tracks: the Player (line 48378) shows the table text at display time under the same rule. A saved tile that is exactly the old rule's text, for a word that can be identified for certain (by its Thai script, or by a romanised token that has exactly one owner), shows the table text. Any other text is left alone, and nothing stored is changed.
- Switch: `thaiTileGlossSetEnabled(on)` / `thaiTileGlossOn()`, default ON. Off is v781 exactly.

## Method

Every non-duplicate row of RAW_VOCAB (after the v645 lexicon patch, so id 67 is "cheap; correct, right"), including the topic-seeded rows (ids 5xxx to 7xxx), was read one by one. A gloss is "multi-part" when, with brackets removed, it still holds `;`, `/` or `,`: **673** words. Each was put in one of two groups:

- **(a) synonyms or elaboration** ("okay / all right", "shop, store"): left alone.
- **(b) genuinely different meanings** ("cheap / correct", "mouse / I (girl, kid)"): a table entry, at most two meanings, the taught meaning first.

A comma-only gloss is read as a list of near-synonyms unless the entry's own note, or an ordinary dictionary sense, says otherwise. Those two cases are marked below.

Table: **146** entries (119 both meanings already in the gloss, 2 second meaning taken from the entry's own note, 8 meaning added beyond the gloss and note, 17 cut-damage fixes).

Length: the tile cap in the tests is 24 characters. Every entry but one is 22 or fewer. The exception is 7346 "property / qualification" (24).

## Needs the owner to confirm: meanings added beyond the gloss and the note

These are ordinary dictionary meanings that the vocabulary entry does not state. They are in the table because the owner asked for every word with more than one everyday meaning, but they are the least certain entries.

| id | Thai | phonetic | gloss in the vocabulary | new tile | why |
|---|---|---|---|---|---|
| 32 | ที่ | thîi | at | at / that | "at" plus that / which (the relative ที่) |
| 58 | ให้ | hâi | give | give / for | "give" plus for / on behalf of (ทำให้ = do for) |
| 471 | ปิด | bpìt | close, shut | close / turn off | "close, shut" plus turn off (ปิดไฟ) |
| 520 | ใส่ | sài | wear / put on | wear / put in | "wear / put on" plus put in / add (ใส่น้ำตาล) |
| 848 | ลง | long | down | down / get off | "down" plus get off / go down (ลงรถ = get off the car; the owner's sentence ลงไม่ถูกสถานี) |
| 1434 | เก็บ | gèp | keep/put away | keep / pick up | "keep / put away" plus pick up, collect (เก็บเงิน = collect the money) |
| 1570 | ท้อง | tháawng | stomach/belly | stomach / pregnant | "stomach / belly" plus pregnant (ท้อง = to be pregnant) |
| 6075 | คืน | khuuen | return / give back | return / night | "return / give back" plus night (คืนนี้ = tonight) |

The second meaning of these two comes from the entry's own note, not from the gloss:

- 38 เป็น (bpen): "to be (identity / role)" plus the note's "or knowing how to" (bpen = can do it, ผมพูดไทยเป็น). Note in the vocabulary: "being something, or knowing how to".
- 76 เย็น (yen): note says "cool, or the early evening"; cold is a synonym of cool. Note in the vocabulary: "cool, or the early evening".

## Cut damage fixed (a gloss cut inside a bracket, or left with a trailing comma)

| id | Thai | phonetic | v781 tile | new tile |
|---|---|---|---|---|
| 464 | ตัว | dtua | classifier for animals | animal/item classifier |
| 964 | ป๊ะ | bpá | casual yes | yes/no question |
| 1088 | ประมาณ | bprà-maan | about, around, | about, around |
| 1149 | ช่าง | châang | technician, artisan, | technician, artisan |
| 1486 | น้า | náa | younger maternal aunt | mum's younger sibling |
| 1487 | อา | aa | younger paternal aunt | dad's younger sibling |
| 6220 | คืนเงิน | khuuen-ngooen | return | refund money |
| 6271 | โรงพยาบาลรัฐ | roong-phá-yaa-baan-rát | public | public hospital |
| 6340 | นิติบุคคล | ní-dtì-bùk-khon | condo | condo juristic office |
| 6341 | ค่าส่วนกลาง | khâa-sùuan-glaang | common-area | common-area fee |
| 6831 | ขึ้นบ้านใหม่ | khûen-bâan-mài | move into | move in / bless home |
| 7071 | ดูดวง | duu-duuang | have | read one's fortune |
| 7140 | ขยะเปียก | khà-yà-bpìiak | organic | wet / organic waste |
| 7173 | โรคประจำตัว | rôok-bprà-jam-dtuua | chronic | chronic condition |
| 7230 | สามแยก | sǎam-yâaek | T | T-junction |
| 7439 | รักษาหน้า | rák-sǎa-nâa | save | save face |
| 7509 | ตั้งสถานะ | dtâng-sà-thǎa-ná | post | post a status |

The words outside the table that had half a bracket in v781 (writer: 516 เชิญ, 692 ได้ไหม, 743 ทราบ, 744 ว่า, 745 กรุณา, 750 คือ, 845 ให้หน่อย, 1030 อ้า, 1201 ไม่ว่า; lookup: those and 230, 700, 719, 905, 906, 909, 1260) now cut at the first separator that is outside every bracket ("please (invitation: come in" becomes "please" on the writer path). This is the only change for a word outside the table.

## All changed entries (146)

"v781 tile (writer)" is what the Thai writer showed; "v781 tile (lookup)" is what the gloss lookup showed (the two rules differ). Flags: [+] meaning added beyond gloss and note; [note] second meaning from the entry's note; [fix] cut damage.

| id | Thai | phonetic | v781 tile (writer) | v781 tile (lookup) | new tile | why |
|---|---|---|---|---|---|---|
| 29 | ด้วย | dûai | too | same | **too / with** | two uses: "too, also" and "with (by means of)" |
| 32 | ที่ | thîi | at | same | **at / that** | [+] "at" plus that / which (the relative ที่) |
| 38 | เป็น | bpen | to be | to be (identity / role) | **to be / know how to** | [note] "to be (identity / role)" plus the note's "or knowing how to" (bpen = can do it, ผมพูดไทยเป็น) |
| 39 | ได้ | dâi | can | same | **can / get** | "can / be able to" and "get" |
| 58 | ให้ | hâi | give | same | **give / for** | [+] "give" plus for / on behalf of (ทำให้ = do for) |
| 67 | ถูก | thùuk | cheap | cheap; correct | **cheap / correct** | owner's request; v713 entry carries both |
| 76 | เย็น | yen | cool, cold | cool | **cool / evening** | [note] note says "cool, or the early evening"; cold is a synonym of cool |
| 186 | เดี๋ยว | dǐao | in a moment | in a moment; wait (a sec) | **in a moment / wait** | "in a moment" and the interjection "wait (a sec)" |
| 204 | พอดี | phɔɔ-dii | just right, fits exactly | just right | **just right / happen to** | "just right, fits exactly" and "happen to" (coincidence) |
| 212 | เดี๋ยวนี้ | dǐao-níi | right now | right now; these days | **right now / these days** | "right now" and "these days" |
| 244 | บ้าง | bâang | some | some; (in questions) what | **some / what else** | "some" and "(in questions) what / who else" |
| 245 | เปล่า | bplào | no | no (not really); plain | **no / empty** | "no (not really)" and "plain, empty" |
| 277 | เลิก | lôoek | quit, stop | quit | **quit / break up** | "quit, stop" and "break up" (third sense "finish work" dropped) |
| 341 | เธอ | thəə | she | she; you (close / intimate) | **she / you (close)** | "she" and "you (close / intimate)" |
| 363 | หนู | nǔu | mouse | same | **mouse / I (girl, kid)** | "mouse / rat" and "I (girl or child speaking)" |
| 402 | เสีย | sǐia | broken | broken; spoiled; to lose | **broken / lose, spend** | "broken" and "to lose / spend" (spoiled dropped) |
| 424 | ถึง | thǔeng | reach, arrive at | reach | **reach / to, until** | "reach, arrive at" and "to / until" |
| 446 | คบ | khóp | go out with | go out with; be friends with | **go out with / befriend** | "go out with" and "be friends with" |
| 464 | ตัว | dtua | classifier for animals | same | **animal/item classifier** | [fix] C: v781 tile "classifier for animals" (cut at the slash of "classifier for animals/things") |
| 470 | หน่อย | nɔ̀i | a bit | a bit; (softener) please | **a bit / please** | "a bit" and "(softener) please" |
| 471 | ปิด | bpìt | close, shut | close | **close / turn off** | [+] "close, shut" plus turn off (ปิดไฟ) |
| 504 | หนัง | nǎng | movie | movie; skin | **movie / skin, leather** | "movie" and "skin, leather" |
| 518 | ชุด | chút | set | same | **set / outfit** | "set" and "outfit" |
| 520 | ใส่ | sài | wear | same | **wear / put in** | [+] "wear / put on" plus put in / add (ใส่น้ำตาล) |
| 527 | ส่วน | sùan | part, portion | part | **part / as for** | "part, portion" and "as for (topic)" |
| 551 | หลัง | lǎng | after | same | **after / back** | "after" and "back" |
| 592 | นับถือ | náp-thǔue | respect | respect; follow (a religion) | **respect / follow faith** | "respect" and "follow (a religion)" |
| 614 | หลาน | lǎan | grandchild | grandchild; niece | **grandchild / niece** | "grandchild" and "niece, nephew" |
| 620 | ฝรั่ง | fà-ràng | guava | guava; Westerner | **guava / Westerner** | "guava" and "Westerner" |
| 638 | ฝาก | fàak | leave , entrust | leave (with someone) | **leave with / deposit** | "leave (with someone), entrust" and "deposit" |
| 642 | ขึ้น | khûen | go up, rise | go up | **go up / get on** | "go up, rise" and "get on (a vehicle)" |
| 646 | แบบ | bàaep | kind, type | kind | **kind / like (this)** | "kind, type" and "like (this / that)" |
| 660 | เรื่อง | rûeang | story | story; matter | **story / matter** | "story" and "matter, topic" (third: about) |
| 703 | ใหม่ | mài | new | new; again | **new / again** | "new" and "again" |
| 709 | เหมือนกัน | mǔean-gan | the same | the same; too | **the same / too** | "the same" and "too / as well" |
| 734 | ของ | khɔ̌ɔng | thing | thing(s); of (possession) | **thing / of** | "thing(s)" and "of (possession)" |
| 758 | หน้า | nâa | face | face; front; next (time) | **face / front** | "face" and "front" (third: next (time)) |
| 798 | แถว | thǎaeo | around | around (an area); row | **around / row, line** | "around (an area)" and "row, line" |
| 799 | ไว้ | wái | in advance | (do) in advance; keep | **in advance / keep** | "(do) in advance" and "keep, put" (third: leave) |
| 802 | ดัง | dang | famous | famous; loud | **famous / loud** | "famous" and "loud" |
| 820 | ยัง | yang | still | still; yet | **still / yet** | "still" and "yet" |
| 833 | อีก | ìik | more | more; again; another | **more / again** | "more" and "again" (third: another) |
| 848 | ลง | long | down | same | **down / get off** | [+] "down" plus get off / go down (ลงรถ = get off the car; the owner's sentence ลงไม่ถูกสถานี) |
| 867 | ทัน | than | in time | in time; catch up with | **in time / catch up** | "in time" and "catch up with" |
| 868 | งาน | ngaan | work | work; event | **work / event, party** | "work" and "event, festival, party" |
| 870 | อาทิตย์ | aa-thít | week | week (casual); sun | **week / sun** | "week (casual)" and "sun" (วันอาทิตย์ = Sunday) |
| 878 | แล้ว | láaeo | already | already; and then | **already / and then** | "already" and "and then" |
| 880 | ว่าง | wâang | free | free (not busy); vacant | **free / vacant** | "free (not busy)" and "vacant" |
| 901 | ขี้ | khîi | -ish | (prefix: prone to) -ish; excrement | **prone to / excrement** | "(prefix: prone to)" and "excrement" |
| 904 | ต่างหาก | dtàang-hàak | separately | separately; actually | **separately / actually** | "separately" and "actually, rather" |
| 911 | แอด | àaet | add | add (someone online); ad | **add / ad** | "add (someone online)" and "ad" |
| 923 | แนะนำ | náe-nam | recommend | recommend; introduce | **recommend / introduce** | "recommend" and "introduce" |
| 946 | โดน | doon | be hit | be hit; get (something bad) | **be hit / get (bad)** | "be hit" and "get (something bad)" |
| 964 | ป๊ะ | bpá | casual yes | same | **yes/no question** | [fix] C: v781 tile was "casual yes" (cut at the slash of "yes / no question particle") |
| 975 | หาย | hǎai | disappear | disappear; be lost; recover (from illness) | **disappear / recover** | "disappear, be lost" and "recover (from illness)" |
| 979 | ตรง | dtrong | straight | straight; exactly | **straight / exactly** | "straight" and "exactly" |
| 987 | ค่อย | khâawy | gradually | gradually; gently; (not) very | **gradually / (not) very** | "gradually, gently" and "(not) very" |
| 1004 | เลี้ยง | líiang | raise, look after | raise | **raise / treat** | "raise, look after" and "treat (pay for someone)" |
| 1023 | แพ้ | pháae | lose, be defeated | lose | **lose / be allergic to** | "lose, be defeated" and "be allergic to" |
| 1051 | ค้าง | kháang | be left over, stuck | be left over | **left over / stay over** | "be left over, stuck" and "stay overnight" |
| 1088 | ประมาณ | bprà-maan | about, around, | about | **about, around** | [fix] C: gloss has a stray trailing comma ("about, around,"), v781 tile "about, around," |
| 1091 | ลา | laa | take leave | take leave; say goodbye | **take leave / goodbye** | "take leave" and "say goodbye" |
| 1100 | มัว | mua | dim, blurry | dim | **dim / preoccupied** | "dim, blurry" and "be preoccupied" |
| 1105 | พลาด | phlâat | miss | miss (out); get wrong | **miss / get wrong** | "miss (out)" and "get wrong" |
| 1133 | หุ่น | hùn | figure, body shape | figure | **figure / mannequin** | "figure, body shape" and "mannequin, puppet" |
| 1138 | เด็ด | dèt | to pick | to pick; excellent | **to pick / excellent** | "to pick" and "excellent" |
| 1149 | ช่าง | châang | technician, artisan, | technician | **technician, artisan** | [fix] C: gloss has a stray trailing comma ("technician, artisan,"), v781 tile "technician, artisan," |
| 1152 | ศูนย์ | sǔun | centre | centre; zero | **centre / zero** | "centre" and "zero" (note: also the number zero) |
| 1162 | โปรด | bpròot | favourite | favourite; please (formal, on signs) | **favourite / please** | "favourite" and "please (formal, on signs)" |
| 1193 | ขาด | khàat | lack, be missing | lack | **lack / be torn** | "lack, be missing" and "be torn or cut" |
| 1198 | เช้า | cháo | morning | morning; early | **morning / early** | "morning" and "early" |
| 1212 | จน | jon | until | until; poor | **until / poor** | "until" and "poor" |
| 1248 | เรียบร้อย | rîiap-ráawy | neat, tidy | neat | **neat / done, all set** | "neat, tidy" and "done, all set" |
| 1257 | โต | dtoo | grow | grow (up); big | **grow up / big** | "grow (up)" and "big" |
| 1259 | ปฏิบัติ | bpà-dtì-bàt | practise, carry out | practise | **practise / behave** | "practise, carry out" and "behave" |
| 1295 | จำลอง | jam-laawng | model, replica | model | **model / simulate** | "model, replica" and "simulate" |
| 1312 | ระยะ | rá-yá | distance | distance; period | **distance / period** | "distance" and "period, phase" |
| 1330 | ตั้งใจ | dtâng-jai | intend | intend; pay attention | **intend / pay attention** | "intend" and "pay attention, be determined" |
| 1363 | ตัวแทน | dtua-thaaen | representative, agent | representative | **agent / substitute** | "representative, agent" and "substitute" |
| 1431 | ยก | yók | lift | lift; a round (of a fight) | **lift / a round (fight)** | "lift" and "a round (of a fight)" (the note names both senses) |
| 1434 | เก็บ | gèp | keep | same | **keep / pick up** | [+] "keep / put away" plus pick up, collect (เก็บเงิน = collect the money) |
| 1435 | ทิ้ง | thíng | throw away | throw away; leave behind | **throw away / abandon** | "throw away" and "leave behind" (note: abandon) |
| 1473 | ไฟ | fai | light | same | **light / electricity** | "light" and "electricity" (third sense fire not added) |
| 1484 | ป้า | bpâa | aunt | same | **aunt / older woman** | "aunt" and "older woman" |
| 1485 | ลุง | lung | uncle | same | **uncle / older man** | "uncle" and "older man" |
| 1486 | น้า | náa | younger maternal aunt | same | **mum's younger sibling** | [fix] C: v781 tile "younger maternal aunt" (cut at the slash of "aunt/uncle", so uncle was lost) |
| 1487 | อา | aa | younger paternal aunt | same | **dad's younger sibling** | [fix] C: v781 tile "younger paternal aunt" (cut at the slash of "aunt/uncle", so uncle was lost) |
| 1488 | สบาย | sà-baai | comfortable | same | **comfortable / well** | "comfortable" and "well" |
| 1493 | หรอก | ràawk | contradicting | same | **contradict / reassure** | "contradicting" and "assuring" (particle) |
| 1540 | จอด | jàawt | park | same | **park / stop** | "park" and "stop" |
| 1544 | ป้าย | bpâai | sign | same | **sign / stop** | "sign" and "stop" (ป้ายรถเมล์ = bus stop) |
| 1563 | ศาล | sǎan | shrine | same | **shrine / court** | "shrine" and "court" |
| 1570 | ท้อง | tháawng | stomach | same | **stomach / pregnant** | [+] "stomach / belly" plus pregnant (ท้อง = to be pregnant) |
| 1577 | ไม่ได้ | mâi-dâi | can't | same | **can't / didn't** | "can't" and "didn't" (note: also negates a past action) |
| 1587 | ก่อน | gàawn | before | same | **before / first** | "before" and "first" |
| 1588 | เปิด | bpòoet | open | same | **open / turn on** | "open" and "turn on" |
| 1589 | นอน | naawn | sleep | same | **sleep / lie down** | "sleep" and "lie down" |
| 1597 | เบา | bao | light | same | **light / gentle** | "light" and "gentle" |
| 1611 | ตาม | dtaam | follow | same | **follow / according to** | "follow" and "according to" |
| 1616 | บางที | baang-thii | sometimes | same | **sometimes / maybe** | "sometimes" and "maybe" |
| 6001 | อย่าง | yàang | way | same | **way / kind** | "way" and "kind" (third: like) |
| 6002 | ทั้ง | tháng | all | same | **all / both** | "all" and "both" |
| 6004 | พวก | phûuak | group | same | **group / plural marker** | "group" and "plural marker" |
| 6014 | เสียง | sǐiang | sound | same | **sound / voice** | "sound" and "voice" |
| 6028 | กระจก | grà-jòk | mirror | same | **mirror / glass** | "mirror" and "glass" |
| 6063 | เฉพาะ | chà-pháw | specific | same | **specific / only** | "specific" and "only" |
| 6075 | คืน | khuuen | return | same | **return / night** | [+] "return / give back" plus night (คืนนี้ = tonight) |
| 6087 | แบ่ง | bàaeng | divide | same | **divide / share** | "divide" and "share" |
| 6090 | ถู | thǔu | mop | same | **mop / rub** | "mop" and "rub" |
| 6095 | พิมพ์ | phim | type | same | **type / print** | "type" and "print" |
| 6106 | อ่อน | àawn | soft | same | **soft / weak** | "soft" and "weak" (third: mild) |
| 6116 | สุก | sùk | cooked | same | **cooked / ripe** | "cooked" and "ripe" |
| 6117 | แข็งแรง | khǎeng-raaeng | strong | same | **strong / healthy** | "strong" and "healthy" |
| 6121 | พื้น | phúuen | floor | same | **floor / surface** | "floor" and "surface" |
| 6139 | ผู้ใหญ่ | phûu-yài | adult | same | **adult / elder** | "adult" and "elder" |
| 6159 | ใกล้เคียง | glâi-khiiang | nearby | same | **nearby / similar** | "nearby" and "similar" |
| 6165 | เตือน | dtuean | warn | same | **warn / remind** | "warn" and "remind" |
| 6192 | เที่ยว | thîiao | go out | same | **go out / travel** | "go out" and "travel" |
| 6202 | แม่บ้าน | mâae-bâan | housekeeper | same | **cleaner / homemaker** | "housekeeper / cleaner / homemaker": the job sense first, then homemaker |
| 6220 | คืนเงิน | khuuen-ngooen | return | same | **refund money** | [fix] C: v781 tile "return" (cut at the slash of "return/refund money", the word money was lost) |
| 6244 | ถั่ว | thùua | beans | same | **beans / nuts** | "beans" and "nuts" |
| 6271 | โรงพยาบาลรัฐ | roong-phá-yaa-baan-rát | public | same | **public hospital** | [fix] C: v781 tile "public" (cut at the slash of "public/government hospital") |
| 6284 | นัดหมาย | nát-mǎai | arrange | same | **arrange / appointment** | "arrange" and "appointment" |
| 6285 | เลื่อน | lûean | postpone | same | **postpone / move** | "postpone" and "move" |
| 6323 | เจ้าของบ้าน | jâo-khǎawng-bâan | landlord | same | **landlord / homeowner** | "landlord" and "homeowner" |
| 6340 | นิติบุคคล | ní-dtì-bùk-khon | condo | same | **condo juristic office** | [fix] C: v781 tile "condo" (cut at the slash of "condo/building juristic office") |
| 6341 | ค่าส่วนกลาง | khâa-sùuan-glaang | common-area | same | **common-area fee** | [fix] C: v781 tile "common-area" (cut at the slash of "common-area / maintenance fee") |
| 6377 | เหนียว | nǐiao | sticky | same | **sticky / chewy** | "sticky" and "chewy" |
| 6386 | ทัก | thák | greet | same | **greet / message** | "greet" and "message someone" |
| 6504 | โครงร่าง | khroong-râang | outline | same | **outline / frame** | "outline" and "frame" |
| 6625 | ชั้นหนึ่ง | chán-nùeng | first class | same | **1st class / 1st floor** | "first class" and "first floor" |
| 6643 | ยึด | yúet | hold | same | **hold / seize** | "hold" and "seize" |
| 6676 | บท | bòt | chapter | same | **chapter / role** | "chapter" and "role" (third: passage) |
| 6722 | อังกฤษ | ang-grìt | England | same | **England / English** | "England" and "English" |
| 6831 | ขึ้นบ้านใหม่ | khûen-bâan-mài | move into | same | **move in / bless home** | [fix] C: v781 tile "move into" (cut at the slash of "move into / bless a new home", the blessing was lost) |
| 6918 | ด่าน | dàan | checkpoint | same | **checkpoint / toll gate** | "checkpoint" and "toll gate" |
| 7027 | เหตุ | hèet | cause | same | **cause / incident** | "cause" and "incident" |
| 7071 | ดูดวง | duu-duuang | have | same | **read one's fortune** | [fix] C: v781 tile "have" (cut at the slash of "have/read one's fortune") |
| 7078 | สำนึก | sǎm-núek | realise | same | **realise / feel remorse** | "realise" and "feel remorse" |
| 7140 | ขยะเปียก | khà-yà-bpìiak | organic | same | **wet / organic waste** | [fix] C: v781 tile "organic" (cut at the slash of "organic/wet waste", the word waste was lost) |
| 7173 | โรคประจำตัว | rôok-bprà-jam-dtuua | chronic | same | **chronic condition** | [fix] C: v781 tile "chronic" (cut at the slash of "chronic/pre-existing condition", the word condition was lost) |
| 7207 | ใจกว้าง | jai-gwâang | generous | same | **generous / open-minded** | "generous" and "open-minded" |
| 7230 | สามแยก | sǎam-yâaek | T | same | **T-junction** | [fix] C: v781 tile "T" (cut at the slash of "T/three-way junction") |
| 7346 | คุณสมบัติ | khun-ná-sǒm-bàt | property | same | **property / qualification** | "property" and "qualification" |
| 7439 | รักษาหน้า | rák-sǎa-nâa | save | same | **save face** | [fix] C: v781 tile "save" (cut at the slash of "save/maintain face") |
| 7509 | ตั้งสถานะ | dtâng-sà-thǎa-ná | post | same | **post a status** | [fix] C: v781 tile "post" (cut at the slash of "post/set a status") |

## Left alone: synonyms or elaboration (ids only, 531)

2 4 7 10 19 20 28 31 40 50 53 69 79 82 84 86 100 112 125 148 160 167 264 283 298 306 316 342 350 430 445 460 474 530 547 587 593 622 644 757 764 768 777 784 794 804 824 832 850 852 856 865 893 900 905 914 918 926 931 940 943 945 951 954 955 957 962 963 965 968 969 970 972 976 984 990 996 997 1001 1006 1007 1013 1014 1017 1018 1024 1028 1034 1037 1046 1052 1059 1060 1063 1064 1065 1066 1067 1068 1069 1076 1077 1081 1089 1090 1096 1099 1103 1104 1106 1108 1109 1111 1113 1118 1120 1123 1127 1129 1131 1132 1134 1139 1143 1145 1146 1150 1151 1153 1154 1160 1165 1166 1169 1170 1175 1176 1178 1179 1181 1182 1184 1185 1190 1192 1195 1199 1201 1204 1208 1211 1213 1216 1218 1219 1220 1229 1230 1232 1237 1238 1243 1250 1251 1254 1255 1256 1261 1262 1267 1271 1273 1274 1276 1279 1280 1283 1285 1286 1287 1288 1297 1301 1304 1313 1321 1328 1332 1333 1334 1335 1340 1342 1343 1344 1348 1351 1352 1353 1356 1358 1359 1360 1367 1383 1384 1385 1386 1389 1393 1417 1424 1426 1442 1443 1445 1446 1449 1454 1455 1457 1458 1459 1460 1461 1462 1468 1476 1489 1491 1498 1501 1517 1522 1527 1528 1530 1532 1562 1564 1575 1576 1593 1595 1598 1603 1605 1607 1608 1609 1613 1614 1615 1617 1625 5008 5010 5012 5017 5022 5023 5028 5030 5032 5034 5035 5038 5042 5045 5047 5049 5512 5531 5536 5547 5549 6003 6006 6008 6009 6010 6011 6020 6037 6040 6041 6042 6045 6049 6052 6053 6054 6056 6059 6060 6061 6062 6065 6067 6068 6077 6085 6100 6102 6107 6115 6119 6122 6128 6131 6132 6135 6147 6154 6155 6156 6158 6162 6166 6167 6168 6170 6171 6172 6179 6184 6185 6186 6187 6190 6195 6201 6255 6260 6274 6276 6282 6288 6289 6291 6292 6293 6296 6297 6310 6312 6313 6314 6316 6320 6342 6345 6349 6352 6358 6367 6374 6375 6378 6382 6383 6387 6389 6394 6406 6407 6408 6411 6419 6431 6432 6450 6491 6499 6505 6509 6512 6567 6577 6579 6580 6597 6611 6627 6635 6637 6644 6660 6692 6695 6698 6702 6708 6727 6732 6735 6736 6818 6821 6832 6834 6836 6848 6862 6877 6884 6892 6905 6910 6921 6946 6948 6971 7004 7010 7018 7019 7024 7025 7026 7030 7032 7036 7043 7046 7049 7057 7058 7061 7062 7063 7065 7067 7070 7073 7074 7076 7077 7081 7082 7084 7086 7087 7088 7095 7105 7121 7124 7128 7129 7133 7182 7200 7202 7203 7206 7210 7212 7213 7215 7235 7237 7239 7244 7245 7247 7248 7249 7250 7264 7266 7267 7269 7277 7282 7287 7288 7291 7298 7301 7305 7308 7310 7311 7312 7319 7322 7329 7330 7339 7343 7344 7351 7355 7356 7360 7364 7381 7382 7383 7387 7389 7391 7395 7396 7400 7403 7407 7409 7419 7426 7427 7428 7430 7435 7441 7442 7444 7448 7454 7463 7464 7469 7473 7504 7507 7530 7531 7538 7572 7579

Not in that list and not in the table: ids with a duplicate row (the first row of a word is the one used) and words whose gloss has no `;`, `/` or `,` outside brackets.

### Borderline, left alone (the owner may want to flip these)

These read as two meanings, but the vocabulary gives them as a comma list and the writer already shows a comma-only gloss whole, so only a tile filled by the gloss lookup shows one meaning. Adding any of them is one line in `THAI_TILE_GLOSS`.

- 1006 พระ (phrá), "monk, Buddha image": would be "monk / Buddha image"
- 1024 ยอม (yaawm), "to give in, to allow": would be "give in / allow"
- 1096 ฉีด (chìit), "to inject, to spray": would be "inject / spray"
- 926 ยาง (yaang), "rubber, tire": would be "rubber / tyre"
- 784 เอง (eeng), "oneself; just, only (emphasis)": would be "oneself / just, only"
- 914 อ่านหนังสือ (àan nǎng-sǔue), "to read, to study": would be "read / study"
- 1459 หรือว่า (rǔue-wâa), "or/perhaps": would be "or / perhaps"
- 6061 สัก (sàk), "some / about / a little while": would be "some / about"
- 7301 จำหน่าย (jam-nàai), "distribute / sell": would be "distribute / sell"

## Other languages: the same first-meaning-only cut (report only, nothing changed)

The brief asked for an audit of the Japanese, Mandarin and Cantonese per-segment `english` tiles. Their banks and tile text are hash-pinned by tests, so nothing here was changed.

### Japanese: the tile keeps only the first part

`gen2JaSegments` (tt.jsx line 22240) sets each segment's `english` to `String(lw.english).split(/[\/;,]/)[0].trim()`, so a Japanese tile is the first part of the vocabulary english, cut at `/`, `;` or `,`.

- Japanese vocabulary: **3085** words. **1491** have more than one part (1433 cut at a comma, 58 at a slash, none at a semicolon), so the tile shows only the first part for all of them.
- Cut inside a bracket (half a bracket on the tile), **15** words:

  - 159 熱い «hot (object/food)» -> «hot (object»
  - 160 冷たい «cold (object/drink)» -> «cold (object»
  - 615 医者 «doctor (colloquial, plain)» -> «doctor (colloquial»
  - 889 かかる «catch (a cold, etc.), come down with» -> «catch (a cold»
  - 972 開く «open (books, eyes, etc.)» -> «open (books»
  - 1329 中心 «center (of a circle, etc.), core» -> «center (of a circle»
  - 1890 乗り遅れる «miss (a train, bus, etc.)» -> «miss (a train»
  - 1928 センター «center (for an activity, etc.), hub» -> «center (for an activity»
  - 2004 会員 «member (of an association, society, etc.)» -> «member (of an association»
  - 2097 良い «good (formal/written form)» -> «good (formal»
  - 2619 市場 «market (industrial, financial, etc.)» -> «market (industrial»
  - 2756 日付け «date (written in a document, etc.)» -> «date (written in a document»
  - 2811 登場 «appearance (on stage, etc.)» -> «appearance (on stage»
  - 2890 昨年 «last year (formal, often used in writing)» -> «last year (formal»
  - 2928 建設 «construction (of a building, road, bridge, etc.)» -> «construction (of a building»

- Slash group (58): read one by one. About 20 are genuinely different meanings that the tile hides. Examples: 高い "expensive / high" shows "expensive"; 早い "early / fast" shows "early"; 遅い "late / slow" shows "late"; まだ "still / not yet" shows "still"; もう "already / anymore" shows "already"; 聞く "listen / ask" shows "listen"; 教える "teach / tell" shows "teach"; きれい "clean / pretty" shows "clean"; 違う "different / wrong" shows "different"; 問題 "problem / question" shows "problem"; ご飯 "meal / rice" shows "meal"; ある "exist / have (thing)" shows "exist".
- Comma group (1433): read in a spread sample of 150, not one by one. Most are synonyms ("okay, all right"; "shop, store"). About one in five is a genuinely different meaning: 許す "permit, forgive" shows "permit"; 材料 "material, ingredient" shows "material"; 重たい "heavy, serious" shows "heavy"; 緊急 "urgent, emergency" shows "urgent"; 皿 "plate, counter (for plates or helpings)" shows "plate"; 爪 "nail, claw" shows "nail"; 株 "stock, share" shows "stock"; 成績 "results, grade" shows "results"; 白い "white, blank" shows "white"; 肌 "human skin, surface" shows "human skin". The count for the whole group is an **estimate** (about 250 to 300 words), not a count.

### Mandarin: no cut

`segmentMandarin` (tt.jsx line 9384) gives each segment the whole lexicon `e`, and the zh pair builder (line 11206) replaces a model gloss with the lexicon gloss when the word is in the lexicon. So the tile already shows both meanings ("I / me", "want to / feel like"). Of **3271** words **1322** have a multi-part english and all of them show in full. The opposite issue: **133** are longer than 22 characters (for example 没有 «do not have / there is not»; 很 «very / adjective linker»; 好喝 «tastes good / delicious drink»), so those tiles can be long.

### Cantonese: tiles do not come from the vocabulary english

The Cantonese module lines (`yueModuleRender`, line 64084) take a word's tile from the module pack's hand-written English slot (`d.gloss` / `YUE_FREE_GLOSS`), not from the vocabulary `english`, so there is no first-part cut to audit. The vocabulary has **2500** words, **1542** with a multi-part english, no tile path that cuts the vocabulary english was found (found by reading the source, not by running every generator). The only cut found is for the 8 greeting lines (`yueFramingEnglish`, line 64212, and the segment at line 64218, which keep the part before `;` or `(`): 2 of the 8 are cut, 哈囉 "hello (casual)" shows "hello" (nothing lost) and 喂 "hey; hello (calling someone, or on the phone)" shows "hey" (the phone meaning is lost).

### What the Thai fix does not touch

The Japanese tile rule is the same kind of cut and would need its own table, and a decision about the hash-pinned banks. It was left alone as asked.

