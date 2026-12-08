# Thai word bank: register review

Written for the owner's request: the writer prompt must ask for a formal setting for ด้านใน ("more formal than ข้างใน") and ทราบ ("know (formal / polite)"), and "check all similar words". Source of the table: `THAI_REGISTER_TABLE` in `dev/tt.jsx`. Tests: `dev/tests125.js`.

## 1. What was reviewed

Every non-duplicate entry of `RAW_VOCAB`: **3304 entries** (3306 rows, 2 duplicates skipped; dispositions ACTIVE 2918, RECOGNITION 70, EXCLUDE 315, and one empty row, id 1380). I read id, Thai, sound, gloss, note, usage / conversation notes, belt and disposition in chunks of about 300. Rule used: **only what I am certain of**; anything else stays everyday and is listed under "unsure" so the owner can decide.

| class | meaning | words |
|---|---|---|
| (a) everyday / neutral | no register line | 3018 |
| (b) formal | written or official wording: a notice, an announcement, a service counter, a letter | 132 |
| (c) respectful | said to or about someone you respect (an elder, a guest, a monk, an official), not to a friend or a child | 17 |
| (d) casual / slang / impolite | reported only, no prompt change | 51 |
| unsure | left everyday on purpose | 86 |

The table holds 149 words (94 ACTIVE, 1 ACTIVE (topic only), 15 EXCLUDE, 39 RECOGNITION). The prompt change applies to every one of them whatever its disposition, because a learner's saved list can still hold a RECOGNITION or EXCLUDE word.

Beyond the bank's own flags, the review added **112** words the v783 keyword rule did not mark (it only read each word's gloss and note; about sixty words carry their formality in `conversationNote`, `register` or `spokenAlternative*`, and the rest I found by reading). A few words that read as formal in the bank are in the unsure list instead of the table, with the reason (section 5): the bank calls many `การ-` / `ความ-` nouns "More formal", but those are normal in speech.

## 2. Formal (b) and respectful (c) words

"Casual counterpart in the bank" is the everyday word for the same thing. The prompt line names it **only** for an exact pair whose everyday word is itself a bank word (the column says which); for any other word nothing is named.

### 2a. Formal (132)

| id | Thai | sound | gloss | class | casual counterpart in the bank | one-line reason |
|---|---|---|---|---|---|---|
| 15 | อย่างไร | yàang-rai | how | formal | ยังไง (769) — named in the prompt line | formal "how"; the bank says formal / ยังไง is the everyday word |
| 26 | และ | láe | and | formal | — | "and" in writing and formal speech; the bank says More formal (กับ is not an exact pair, so no counterpart named) |
| 102 | รถยนต์ | rót-yon | car | formal | รถ (86) — named in the prompt line | car in notices and official wording; the bank says More formal than รถ |
| 133 | สะสาง | sà-sǎang | clear up | formal | — | "clear up" in official wording; the bank says More formal (จัดการ is not an exact pair) |
| 138 | เป็นต้น | bpen-dtôn | etc. | formal | — | "etc." closing a written list; the bank says More formal |
| 160 | ซึ่ง | sûeng | which / who (formal relative) | formal | ที่ (32) — named in the prompt line | formal / written relative pronoun; the bank says in speech use ที่ |
| 167 | รบกวน | róp-guan | disturb; trouble (someone to do something) | formal | — | polite request opener to staff or a stranger (รบกวนหน่อย); the bank register is formal |
| 201 | สวม | sǔam | wear | formal | ใส่ (520) — named in the prompt line | "wear" (hat, mask, shoes) as in notices; the bank says wearing, formal |
| 243 | เครื่องดื่ม | khrûeang-dùem | drink | formal | — | "beverage" on menus and notices; the bank says More formal |
| 299 | อนุญาต | à-nú-yâat | allow | formal | — | official "allow, permit"; the bank says More formal (ให้ is not an exact pair) |
| 433 | สหรัฐอเมริกา | sà-hà-rát-à-mee-rí-gaa | United States | formal | อเมริกา — not in the bank, not named in the line | official name of the country; the bank says More formal than อเมริกา |
| 443 | หนังสือเดินทาง | nǎng-sǔue-dəən-thaang | passport | formal | พาสปอร์ต — not in the bank, not named in the line | official term for a passport; the bank says More formal than พาสปอร์ต |
| 503 | ในขณะนี้ | nai-khà-nà-níi | at this moment (formal) | formal | ตอนนี้ (90) — named in the prompt line | "at this moment" in announcements and news; the bank says formal, in speech use ตอนนี้ |
| 523 | สิบสองนาฬิกา | sìp-sɔ̌ɔng-naa-lí-gaa | 12 o clock | formal | — | 24-hour official way of telling the hour (radio, schedules, announcements) |
| 571 | ภรรยา | phan-rá-yaa | wife | formal | — | "wife" on forms and in polite or official speech (not เมีย, which is rude between strangers) |
| 581 | พระสงฆ์ | phrá-sǒng | monk | formal | พระ (1006) — named in the prompt line | "monks" (the community) in formal and official use; the bank says More formal than พระ |
| 589 | แตกต่าง | dtàaek-dtàang | different | formal | — | "different, differ" is a written word; the bank says More formal (ไม่เหมือน is not an exact pair) |
| 674 | หมายเลข | mǎai-lêek | number | formal | เบอร์ — not in the bank, not named in the line | "number" in official wording (หมายเลขโทรศัพท์, หมายเลขห้อง); the bank says More formal than เบอร์ |
| 708 | ดิฉันเอง | dì-chǎn-eeng | it's me (female) | formal | ฉัน (2) — named in the prompt line | contains ดิฉัน, the formal "I" of a woman |
| 737 | เป็นอย่างไร | bpen-yàang-rai | how is it? | formal | เป็นยังไง — not in the bank, not named in the line | "how is it?" in a formal question; the bank says More formal than เป็นยังไง |
| 743 | ทราบ | sâap | know (formal / polite) | formal | รู้ (44) — named in the prompt line | formal / polite "know, be informed" (the bank says so); everyday speech uses รู้ |
| 745 | กรุณา | ga-ru-naa | please (formal / written) | formal | — | "please" on signs, announcements and formal requests; the bank says formal (the casual ช่วย...หน่อย is a different pattern) |
| 757 | สู่ | sùu | to, toward (formal) | formal | — | "to, toward" in written and formal wording (ยินดีต้อนรับสู่...); the bank says formal |
| 762 | สวยงาม | sǔai-ngaam | beautiful | formal | สวย (70) — named in the prompt line | "beautiful" in written or formal use; the bank says More formal than สวย |
| 819 | อาหารกลางวัน | aa-hǎan-glaang-wan | lunch | formal | ข้าวเที่ยง (450) — named in the prompt line | "lunch" in the standard polite word (menus, hotels, notices); the bank says formal |
| 840 | พิพิธภัณฑสถานแห่งชาติ | phí-phít-thá-phan-thá-sà-thǎan-hàeng-châat | national museum | formal | พิพิธภัณฑ์ — not in the bank, not named in the line | the official full name of the museum; the bank says More formal than พิพิธภัณฑ์ |
| 842 | ไม่ทราบว่า | mâi-sâap-wâa | may I ask…? (polite opener) | formal | — | polite opener to a stranger (ไม่ทราบว่า...); the bank register is formal |
| 844 | รอสักครู่ | raaw-sàk-khrûu | wait a moment | formal | รอแป๊บ — not in the bank, not named in the line | "please wait a moment" said by staff or in announcements; casual is รอแป๊บ |
| 875 | ดิฉัน | dì-chǎn | I (female) | formal | ฉัน (2) — named in the prompt line | ดิฉัน is the formal / polite "I" of a woman; ฉัน is the everyday one |
| 888 | ...เป็นอย่างไร | ...bpen yàang-rai | what is...like? | formal | เป็นยังไง — not in the bank, not named in the line | pattern ...เป็นอย่างไร, the formal "what is ... like?"; the bank says More formal |
| 1003 | ค่าเล่าเรียน | khâa-lâo-riian | tuition fee | formal | — | "tuition fee" in official wording; the bank says More formal than ค่าเรียน |
| 1040 | สำนักงาน | sǎm-nák-ngaan | office | formal | ออฟฟิศ (134) — named in the prompt line | "office" as an organisation or official place; the bank says More formal than ออฟฟิศ |
| 1076 | ต้องการ | dtâawng-gaan | want, need (formal) | formal | — | "want / need" at a service counter or in a form; the bank says formal (everyday is อยาก / เอา) |
| 1077 | สอบถาม | sàawp-thǎam | to ask, to inquire | formal | ถาม (49) — named in the prompt line | "inquire" at an information desk or in a formal letter; the bank says More formal than ถาม |
| 1083 | ด.ญ. | dèk-yǐng | girl | formal | — | written title abbreviation for a schoolgirl on forms and documents |
| 1084 | ด.ช. | dèk-chaai | boy | formal | — | written title abbreviation for a schoolboy on forms and documents |
| 1085 | น.ส. | naang-sǎao | Miss | formal | — | written abbreviation of the title "Miss" (นางสาว) on forms and documents |
| 1087 | นาย | naai | Mr. (title for a man) | formal | — | title "Mr." on forms, in documents and announcements (in speech คุณ is used) |
| 1134 | ด้านใน | dâan-nai | inside, interior (formal) | formal | ข้างใน (411) — named in the prompt line | the owner's own example: ด้านใน is more formal than ข้างใน |
| 1141 | งด | ngót | discontinue | formal | — | "refrain from, suspend" in notices (งดสูบบุหรี่) and announcements |
| 1144 | โดยเฉพาะอย่างยิ่ง | dooi-chà-phǎw-yàang-yîng | especially | formal | — | "especially" in formal and written wording; the bank says formal |
| 1156 | ชำระเงิน | cham-rá-ngooen | pay (formal) | formal | จ่ายเงิน (6717) — named in the prompt line | "pay" in written and official wording; the bank says formal, everyday is จ่าย |
| 1157 | เพียง | phiiang | only | formal | แค่ (1615) — named in the prompt line | "only, merely" in written or formal wording; the bank says More formal than แค่ |
| 1187 | เนื่องจาก | nûueang-jàak | because | formal | เพราะ (676) — named in the prompt line | "because" in written and formal wording; the bank says formal or written, everyday is เพราะ |
| 1196 | ช่วยเหลือ | chûuai-lǔuea | to aid | formal | ช่วย (633) — named in the prompt line | "help, assist" in formal wording; the bank says More formal than ช่วย |
| 1203 | ภาพถ่าย | phâap-thàai | photograph | formal | รูปถ่าย (1207) — named in the prompt line | "photograph" in formal wording; the bank says More formal than รูป, the everyday word is รูปถ่าย |
| 1215 | กระทั่ง | grà-thâng | until | formal | จน (1212) — named in the prompt line | "until" in written and formal wording; the bank says formal, everyday is จน |
| 1220 | ผู้สูงอายุ | phûu-sǔung-aa-yú | elderly, senior citizen | formal | คนแก่ — not in the bank, not named in the line | the polite / official term for an elderly person; คนแก่ is blunt |
| 1229 | ปัจจุบันนี้ | bpàt-jù-ban-níi | nowadays, these days | formal | ทุกวันนี้ (1288) — named in the prompt line | "at present, nowadays" in written and formal wording; the bank says formal |
| 1273 | เสียชีวิต | sǐia-chii-wít | pass away, die (formal) | formal | ตาย (606) — named in the prompt line | "pass away" in news, notices and condolences; the bank says formal, everyday is ตาย |
| 1284 | ภายนอก | paai-nâawk | exterior | formal | ข้างนอก (412) — named in the prompt line | "exterior, outside" in written wording; the bank says More formal than ข้างนอก |
| 1305 | ผลิตภัณฑ์ | phà-lìt-dtà-bpan | product | formal | — | "product" in commercial and official wording; the bank says More formal than ของ |
| 1319 | รับประทาน | ráp-bprà-thaan | eat (formal) | formal | กิน (51) — named in the prompt line | the most formal "eat" (to guests, in writing); the bank says very formal, polite is ทาน, everyday is กิน |
| 1350 | กล่าวหา | glàao-hǎa | accuse | formal | หาว่า (1395) — named in the prompt line | "accuse" in legal and formal wording; the bank says More formal than หาว่า |
| 1358 | สมควร | sǒm-khuuan | should, appropriately | formal | — | "appropriate, deserving" in formal wording; the bank says More formal than ควร |
| 1386 | ดำเนิน | dam-nooen | proceed, carry on, conduct | formal | — | "proceed, conduct" as in ดำเนินการ, ดำเนินคดี: official and written |
| 1400 | อรุณสวัสดิ์ | à-run-sà-wàt | good morning (formal) | formal | — | formal "good morning" of TV, cards and announcements |
| 1416 | ราตรีสวัสดิ์ | raa-dtrii-sà-wàt | good night (formal) | formal | ฝันดี (1417) — named in the prompt line | formal "good night" of TV sign-offs; in conversation ฝันดี |
| 1442 | พบ | phóp | meet, encounter (formal) | formal | เจอ (881) — named in the prompt line | "meet, encounter" in written or formal wording; the bank says formal, everyday is เจอ |
| 1452 | สามารถ | sǎa-mâat | be able to (formal) | formal | — | "be able to" in formal wording (สามารถ...ได้); the bank says formal |
| 1458 | ดังนั้น | dang-nán | therefore/so | formal | ก็เลย — not in the bank, not named in the line | "therefore" in written or formal wording; the bank says formal |
| 1460 | แม้ | máae | even/although | formal | — | "even though" in written or formal wording; the bank says formal |
| 1482 | สามี | sǎa-mii | husband | formal | — | "husband" on forms and in polite or official speech; the bank says formal |
| 1602 | สัปดาห์ | sàp-daa | week | formal | อาทิตย์ (870) — named in the prompt line | "week" in news, notices and schedules; the bank says formal, อาทิตย์ is the everyday word |
| 1641 | สัปดาห์หน้า | sàp-daa-nâa | next week | formal | อาทิตย์ (870) — pair not exact, not named in the line | "next week" with the formal word สัปดาห์ (notices, schedules); everyday is อาทิตย์หน้า |
| 1642 | สัปดาห์ที่แล้ว | sàp-daa-thîi-láaeo | last week | formal | อาทิตย์ (870) — pair not exact, not named in the line | "last week" with the formal word สัปดาห์ (reports, notices); everyday is อาทิตย์ที่แล้ว |
| 6036 | โทรทัศน์ | thoo-rá-thát | television | formal | ทีวี (1470) — named in the prompt line | full word for "television" in news and written wording; the everyday word is ทีวี |
| 6059 | อาศัย | aa-sǎi | live / reside | formal | อยู่ (36) — named in the prompt line | "reside, live (somewhere)" in forms and written wording; the everyday word is อยู่ |
| 6158 | บริเวณ | baaw-rí-ween | area / vicinity | formal | แถว (798) — named in the prompt line | "area, vicinity" in notices and announcements (บริเวณทางเข้า); everyday is แถว |
| 6189 | ขออนุญาต | khǎaw-à-nú-yâat | ask permission | formal | — | "ask permission" said politely to someone senior or in an official setting (ขออนุญาต) |
| 6221 | ธนบัตร | thá-ná-bàt | banknote | formal | แบงก์ (6314) — named in the prompt line | "banknote" in official and written wording; the everyday word is แบงก์ |
| 6268 | อาเจียน | aa-jiian | vomit | formal | อ้วก — not in the bank, not named in the line | "vomit" as the polite / medical word; the casual word is อ้วก |
| 6272 | อย่างไรก็ตาม | yàang-rai-gâw-dtaam | however | formal | — | "however" as a written or formal connective |
| 6273 | นอกจากนี้ | nâawk-jàak-níi | in addition | formal | — | "in addition" as a written or formal connective |
| 6275 | ขณะที่ | khà-nà-thîi | while | formal | — | "while" as a written or news-style connective |
| 6281 | พิจารณา | phí-jaa-rá-naa | consider | formal | — | "consider, deliberate" in official and business wording |
| 6290 | ล่วงเวลา | lûuang-wee-laa | overtime | formal | โอที (6297) — named in the prompt line | "overtime" as the official / legal term; everyday is โอที |
| 6313 | ชำระ | cham-rá | pay / settle | formal | จ่าย (62) — named in the prompt line | "pay, settle" in written and official wording (ชำระเงิน); everyday is จ่าย |
| 6407 | แจ้ง | jâaeng | inform / report | formal | บอก (48) — named in the prompt line | "inform, notify, report" in official and service wording; everyday is บอก |
| 6408 | ร้องเรียน | ráawng-riian | complain / file a complaint | formal | — | "file a complaint" with an authority; official wording |
| 6413 | ที่ว่าการอำเภอ | thîi-wâa-gaan-am-phooe | district office | formal | — | official name of the district office |
| 6433 | วันหยุดนักขัตฤกษ์ | wan-yùt-nák-khàt-dtà-rôoek | public holiday | formal | — | official term on calendars and announcements for a public holiday |
| 6453 | อุปกรณ์รับประทานอาหาร | ùp-bpà-gaawn-ráp-bprà-thaan-aa-hǎan | eating utensils | formal | — | "eating utensils" in written / notice wording, built on the formal verb รับประทาน |
| 6475 | ทานได้ไม่อั้น | thaan-dâai-mâi-ân | all-you-can-eat | formal | — | "all-you-can-eat" in menu and shop-sign wording, built on the polite verb ทาน |
| 6579 | วิตก | wí-dtòk | anxious / worried | formal | — | "anxious, worried" as a bookish word (ไม่ต้องวิตก); everyday talk uses กังวล / เป็นห่วง |
| 6580 | กำหนดการ | gam-nòt-gaan | schedule / itinerary | formal | — | "schedule, itinerary" of an event or official programme (กำหนดการ) |
| 6632 | งานล่วงเวลา | ngaan-lûuang-wee-laa | overtime work | formal | โอที (6297) — named in the prompt line | "overtime work" with the official word ล่วงเวลา; everyday is งานโอที |
| 6646 | การแลกเปลี่ยนเงินตราต่างประเทศ | gaan-lâaek-bplìian-ngooen-dtraa-dtàang-bprà-thêet | foreign exchange | formal | — | "foreign exchange" in official and financial wording (เงินตราต่างประเทศ) |
| 6698 | ชรา | chá-raa | elderly / old | formal | แก่ (719) — named in the prompt line | "aged, elderly" as a polite / literary word; แก่ is the blunt everyday one |
| 6810 | นาง | naang | Mrs. | formal | — | title "Mrs." on forms, in documents and announcements (in speech คุณ is used) |
| 6830 | ผายลม | phǎai-lom | pass gas | formal | ตด (6725) — named in the prompt line | "pass gas" as the polite / formal word; the crude everyday word is ตด |
| 6871 | พลเมืองอาวุโส | phon-lá-mueang-aa-wú-sǒo | senior citizen | formal | — | "senior citizen" in official and announcement wording |
| 6883 | กรุณาช้ากว่านี้ | gà-rú-naa-cháa-gwàa-níi | please speak more slowly | formal | — | polite request built on กรุณา ("please speak more slowly") |
| 6906 | ผู้อยู่ใต้บังคับบัญชา | phûu-yùu-dtâi-bang-kháp-ban-chaa | subordinate | formal | — | "subordinate" in official and business wording |
| 6938 | ถ่ายปัสสาวะ | thàai-bpàt-sǎa-wá | urinate | formal | ฉี่ (1258) — named in the prompt line | "urinate" as the polite / medical word; the casual word is ฉี่ |
| 6962 | สำเนาถูกต้อง | sǎm-nao-thùuk-dtâawng | certified true copy | formal | — | stamp wording on an official document ("certified true copy") |
| 7004 | เว้นแต่ | wén-dtàae | unless / except | formal | — | "unless, except" as a written or formal connective |
| 7007 | มิฉะนั้น | mí-chà-nán | otherwise | formal | ไม่งั้น — not in the bank, not named in the line | "otherwise" as a written or formal connective; spoken is ไม่งั้น |
| 7008 | ในขณะเดียวกัน | nai-khà-nà-diiao-gan | meanwhile | formal | — | "meanwhile" as a written or formal connective |
| 7009 | ในทางกลับกัน | nai-thaang-glàp-gan | conversely | formal | — | "conversely" as a written or formal connective |
| 7016 | สามเณร | sǎam-neen | novice monk | formal | เณร (217) — named in the prompt line | "novice monk" as the standard formal term; spoken is เณร |
| 7017 | โดยสิ้นเชิง | dooi-sîn-chooeng | completely | formal | — | "completely" as a written or formal adverb |
| 7019 | แม้กระทั่ง | máae-grà-thâng | even / even including | formal | แม้แต่ — not in the bank, not named in the line | "even, even including" as a written or formal connective; spoken is แม้แต่ |
| 7020 | อีกทั้ง | ìik-tháng | moreover | formal | — | "moreover" as a written or formal connective |
| 7021 | ยิ่งไปกว่านั้น | yîng-bpai-gwàa-nán | furthermore | formal | — | "furthermore" as a written or formal connective |
| 7049 | ตระหนัก | dtrà-nàk | realise / be aware | formal | — | "realise, be aware" as a bookish verb (everyday: รู้) |
| 7056 | อภิปราย | à-phí-bpraai | discuss formally | formal | — | "discuss formally" (a debate, a meeting, parliament); the gloss says formally |
| 7059 | สนทนา | sǒn-thá-naa | converse | formal | คุย (1103) — named in the prompt line | "converse" in formal or written wording; the casual word is คุย |
| 7060 | เจรจา | jee-rá-jaa | negotiate | formal | — | "negotiate" in business and diplomatic wording |
| 7061 | ชี้แจง | chíi-jaaeng | clarify / explain | formal | — | "clarify, explain officially" to an authority, a meeting or the press |
| 7063 | แจ้งให้ทราบ | jâaeng-hâi-sâap | inform / notify | formal | — | "inform, notify" in notices and official letters, built on ทราบ |
| 7070 | หารือ | hǎa-ruue | discuss / consult formally | formal | — | "discuss, consult" formally between officials or in a meeting |
| 7076 | ขออภัย | khǎaw-à-phai | apologise, formal | formal | ขอโทษ (99) — named in the prompt line | "apologise" in formal and written wording; the bank says formal, everyday is ขอโทษ |
| 7080 | ไว้วางใจ | wái-waang-jai | trust | formal | ไว้ใจ (223) — named in the prompt line | "trust, entrust" in formal wording (ขอบคุณที่ไว้วางใจ); everyday is ไว้ใจ |
| 7104 | วาระประชุม | waa-rá-bprà-chum | meeting agenda | formal | — | "meeting agenda" in formal meetings and business wording |
| 7105 | มติ | má-dtì | resolution / decision | formal | — | "resolution, vote of a meeting" in formal and official wording |
| 7129 | ชำรุด | cham-rút | damaged / defective | formal | — | "damaged, defective" in notices and official wording |
| 7221 | ล่าช้า | lâa-cháa | delayed | formal | — | "delayed" in announcements and official wording |
| 7287 | ดำเนินการ | dam-nooen-gaan | carry out / proceed | formal | — | "carry out, proceed with" as in ดำเนินการ: official and written |
| 7301 | จำหน่าย | jam-nàai | distribute / sell | formal | ขาย (61) — named in the prompt line | "distribute, sell" in commercial and official wording; everyday is ขาย |
| 7302 | บริโภค | baaw-rí-phôok | consume | formal | — | "consume" in formal and written wording |
| 7307 | ตรวจรับ | dtrùuat-ráp | inspect and accept | formal | — | "inspect and accept" in procurement and official wording |
| 7314 | อนุมัติ | à-nú-mát | approve | formal | — | "approve" in official and business wording |
| 7321 | ระงับ | rá-ngáp | suspend | formal | — | "suspend" in official wording |
| 7325 | อุทธรณ์ | ùt-thaawn | appeal | formal | — | "appeal" in a legal or official procedure |
| 7326 | ร้องทุกข์ | ráawng-thúk | lodge a grievance | formal | — | "lodge a grievance" in an official procedure |
| 7331 | ปฏิบัติตาม | bpà-dtì-bàt-dtaam | comply with | formal | — | "comply with" a rule or an order, in official wording |
| 7372 | เพียงพอ | phiiang-phaaw | sufficient | formal | พอ (563) — named in the prompt line | "sufficient" in written or formal wording; everyday is พอ |
| 7392 | กล่าวถึง | glàao-thǔeng | mention | formal | พูดถึง (6056) — named in the prompt line | "mention" with กล่าว, the formal "say, speak"; everyday is พูดถึง |
| 7393 | อ้างถึง | âang-thǔeng | refer to | formal | — | "refer to" in official letters and written wording (อ้างถึง) |
| 7403 | สันนิษฐาน | sǎn-nít-thǎan | assume / infer | formal | — | "assume, infer" as a bookish verb |
| 7422 | บรรลุ | ban-lú | achieve | formal | — | "achieve, reach (a goal)" as a written or formal verb |

### 2b. Respectful (17)

| id | Thai | sound | gloss | class | casual counterpart in the bank | one-line reason |
|---|---|---|---|---|---|---|
| 181 | ถวาย | thà-wǎai | offer | respectful | — | offering something to a monk, to the Buddha or to royalty; the everyday "give" is ให้ but not said to a monk |
| 335 | คุณแม่ | khun-mâae | mother | respectful | แม่ (1481) — named in the prompt line | polite title for a mother (someone else's, or one's own politely); แม่ is the plain word |
| 364 | ท่าน | thâan | you (formal) | respectful | — | "you / he / she" for an elder, an official, a person of high rank; the bank says very formally |
| 516 | เชิญ | chəən | please (invitation: come in / go ahead) | respectful | — | polite invitation by a host or staff to a guest (เชิญนั่ง = please sit); the everyday go-ahead is เอาเลย |
| 631 | คุณพ่อ | khun-phɔ̂ɔ | father | respectful | พ่อ (1480) — named in the prompt line | polite title for a father (someone else's, or one's own politely); พ่อ is the plain word |
| 779 | ทานกันเลย | thaan-gan-looei | let's eat | respectful | — | contains ทาน, the polite "eat" (ทานกันเลย = please, let's eat) |
| 813 | ทุกท่าน | thúk-thâan | everyone | respectful | ทุกคน (5001) — named in the prompt line | "everyone" addressed respectfully (ผู้โดยสารทุกท่าน); ทุกคน is the plain word |
| 816 | เชิญนั่ง | chəən-nâng | please sit | respectful | — | polite invitation by a host to a guest (เชิญนั่ง = please sit) |
| 835 | ทาน | thaan | eat (polite) | respectful | กิน (51) — named in the prompt line | "eat" said politely to or about someone you respect; the bank says polite; everyday is กิน |
| 1241 | พวกท่าน | phûuak-thâan | they (formal) | respectful | พวกคุณ (787) — named in the prompt line | "you all / they" very formally, for people you respect (the plural of ท่าน) |
| 5002 | ขอบพระคุณ | khàawp-phrá-khun | thank you (respectfully) | respectful | ขอบคุณ (98) — named in the prompt line | "thank you" said with respect to parents, elders, teachers and guests; the bank says respectful, everyday is ขอบคุณ |
| 6144 | คุณตา | khun-dtaa | maternal grandfather | respectful | ตา (434) — pair not exact, not named in the line | polite title for a maternal grandfather (someone else's, or one's own politely) |
| 6282 | กราบ | gràap | bow/prostrate respectfully | respectful | — | "bow, prostrate" in respect to a monk, an elder, a parent or a king |
| 6291 | ครับผม | khráp-phǒm | yes sir / acknowledged | respectful | — | "yes sir" said respectfully to a superior or an official |
| 6387 | ฝากเนื้อฝากตัว | fàak-núea-fàak-dtuua | ask for guidance/support | respectful | — | humble set phrase said to a senior or a new group when asking for their guidance |
| 7082 | ผู้มีพระคุณ | phûu-mii-phrá-khun | benefactor / person owed gratitude | respectful | — | "benefactor" with พระคุณ: said with respect of a parent, teacher or helper |
| 7454 | หลวงพ่อ | lǔuang-phâaw | respected monk / venerable father | respectful | — | title of respect for a senior monk (หลวงพ่อ), said to or about him |

## 3. Casual, slang or impolite (d): 51 words (report only, nothing changed in the prompt)

| id | Thai | sound | gloss | note |
|---|---|---|---|---|
| 245 | เปล่า | bplào | no (not really); plain, empty | เปล่า: casual denial (bank register casual) |
| 298 | จัง | jang | so / really (casual intensifier) | จัง: casual intensifier (bank register casual) |
| 381 | ไอติม | ai-dtim | ice cream | ไอติม: spoken form of ไอศกรีม |
| 385 | จริงเหรอ | jing-rǒoe | really? | จริงเหรอ: เหรอ is the casual question particle |
| 393 | รึเปล่า | rúe-bplào | or not? (question particle) | รึเปล่า: spoken short form of หรือเปล่า |
| 492 | มั้ย | mái | question particle | มั้ย: spoken spelling of ไหม (the bank says casual) |
| 515 | เมืองไทย | mueang-thai | Thailand | เมืองไทย: casual / warm name for Thailand (the bank says casual) |
| 607 | ควาย | khwaai | buffalo | ควาย: also a common insult ("stupid"), the bank says recognise it, do not use it |
| 735 | เหรอ | rǒoe | really? | เหรอ: casual question particle (the polite form is หรือ) |
| 755 | เยอะ | yə́ | many | เยอะ: casual "a lot" (the bank says casual) |
| 905 | จ้ะ | jâ | (soft, familiar particle) yes, okay | จ้ะ: familiar particle to friends, children, partners |
| 906 | จ๊ะ | já | (soft, familiar question particle) | จ๊ะ: familiar question particle to close people |
| 909 | ขอบใจ | khàawp-jai | thanks (casual, to friends or juniors) | ขอบใจ: casual thanks to friends or juniors (the bank register says formal, which is wrong) |
| 910 | หวัดดี | wàt-dii | hi (casual) | หวัดดี: casual short form of สวัสดี |
| 918 | ป่าว | bpàao | no, not really (casual) | ป่าว: casual spoken form of เปล่า |
| 920 | รึ | rúe | or? (casual question particle) | รึ: casual spoken form of หรือ |
| 939 | จ่ายตังค์ | jàai-dtang | to pay money | จ่ายตังค์: ตังค์ is the colloquial word for money |
| 949 | มึง | mueng | you (impolite) | มึง: rude "you", only between close friends |
| 950 | กู | guu | I (impolite) | กู: rude "I", only between close friends |
| 952 | วะ | wá | impolite ending | วะ: impolite sentence ending |
| 954 | โคตร | khôot | very, damn (vulgar intensifier) | โคตร: vulgar intensifier |
| 958 | ไอ้ | âi | (derogatory prefix for a man or thing) | ไอ้: derogatory prefix |
| 959 | อี | ii | (derogatory prefix for a woman) | อี: derogatory prefix |
| 964 | ป๊ะ | bpá | casual yes / no question particle | ป๊ะ: slangy question particle |
| 965 | เวอร์ | wôoe | overreacting, overly | เวอร์: slang "over the top" |
| 968 | ชัวร์ | chuua | surely, certainly | ชัวร์: borrowed colloquial "sure" |
| 986 | เริด | rôoet | fabulous | เริด: slang "fabulous" |
| 1020 | กิ๊ก | gík | casual lover | กิ๊ก: slang for a casual lover |
| 1067 | เด็ดๆ | dèt-dèt | excellent, top-notch | เด็ดๆ: colloquial "excellent" |
| 1101 | แป๊บนึง | bpáaep-nueng | just a moment | แป๊บนึง: casual "just a moment" |
| 1102 | เซ็ง | seng | get bored | เซ็ง: slangy "fed up, bored" |
| 1115 | ปวดอึ | bpùuat-ùe | to have to defecate | ปวดอึ: crude / childlike word for needing to defecate |
| 1116 | ปวดฉี่ | bpùuat-chìi | to have to urinate | ปวดฉี่: colloquial word for needing to urinate |
| 1258 | ฉี่ | chìi | to urinate | ฉี่: colloquial / childlike word for urinate |
| 1260 | แก | gaae | you (very informal, to a peer) | แก: very informal "you" between close peers |
| 1333 | ช่างเถอะ | châang-thòe | never mind, forget it | ช่างเถอะ: casual "forget it", blunt to a senior |
| 1382 | โง่ | ngôo | stupid | โง่: "stupid", impolite to say to someone |
| 1490 | จ้า | jâa | warm friendly particle | จ้า: warm familiar particle |
| 1491 | เนอะ | nóe | right?/isn't it? | เนอะ: casual particle |
| 6003 | เนี่ย | nîia | spoken focus/discourse marker | เนี่ย: spoken focus particle |
| 6314 | แบงก์ | baaeng | banknote, colloquial | แบงก์: colloquial word for a banknote (the bank says colloquial) |
| 6702 | ยากจัง | yâak-jang | that's difficult / so hard | ยากจัง: casual with the intensifier จัง |
| 6725 | ตด | dtòt | fart | ตด: crude everyday word for "fart" (the polite word is ผายลม) |
| 7062 | สายมู | sǎai-muu | spiritual/superstitious lifestyle | สายมู: modern slang for a superstitious lifestyle |
| 7200 | ช่างมัน | châang-man | never mind / forget it | ช่างมัน: casual "forget it", blunt to a senior |
| 7206 | ฟิน | fin | blissfully satisfied, colloquial | ฟิน: colloquial / slang "blissfully satisfied" (the bank says colloquial) |
| 7360 | เจ๊ | jé | familiar address for an older woman/shopkeeper | เจ๊: familiar address for an older woman or shopkeeper |
| 7365 | เฮีย | hiia | familiar address for an older male businessman | เฮีย: familiar address for an older man |
| 7382 | มั้ง | máng | probably / I guess | มั้ง: casual "I guess" |
| 7391 | ละกัน | lá-gan | then / let's settle on that | ละกัน: casual "then, let's settle on that" |
| 7399 | เว้ย | wóoei | strong casual emphatic particle | เว้ย: strong casual / rough emphatic particle |

Ids only: 245, 298, 381, 385, 393, 492, 515, 607, 735, 755, 905, 906, 909, 910, 918, 920, 939, 949, 950, 952, 954, 958, 959, 964, 965, 968, 986, 1020, 1067, 1101, 1102, 1115, 1116, 1258, 1260, 1333, 1382, 1490, 1491, 6003, 6314, 6702, 6725, 7062, 7200, 7206, 7360, 7365, 7382, 7391, 7399

## 4. Words the old keyword rule marked that I think are wrong

The v783 rule marked 40 words. I kept 37 of them (ท่าน 364 and พวกท่าน 1241 move from formal to respectful: they are the pronoun "you / they" for people you respect) and removed **3**:

| id | Thai | gloss in the bank | bank note | why it is wrong |
|---|---|---|---|---|
| 714 | ประเทศไทย | Thailand | Thailand, formal | ประเทศไทย is the standard name of the country, used in speech and in writing alike (เมืองไทย is the warmer, more casual one). The note "Thailand, formal" is at most a comparison with เมืองไทย. |
| 1136 | รับประกัน | to guarantee | guaranteeing formally | The note "guaranteeing formally" says how the guarantee is given, not that the word is formal. รับประกัน is the ordinary word for "to guarantee" in shops and in speech. |
| 1162 | โปรด | favourite; please (formal, on signs) | favourite, as a description | The taught sense is "favourite" (ของโปรด, note "favourite, as a description"); the "please (formal, on signs)" part of the gloss is the other sense. A register line on the favourite sense would mislead the writer. The bank's conversationNote does call the "please" use "More formal"; if the owner wants that use to carry the line, add id 1162 to the table. |

The seven words v783 already left out stay out: อาทิตย์ 870 ("Casual week. Formal is สัปดาห์"), ขอบใจ 909 ("Polite is ขอบคุณ"), ลา 1091 ("Leave formally or say goodbye"; unsure, section 5), เป็นทางการ 6431 (the word "formal / official" itself), กศน. 6656 ("non-formal education"), การเขียน 6969 ("written composition") and แก 1260 (very informal "you"). None is in the table.

Two things I noticed and did **not** change (the text is arguable, and the new mechanism no longer depends on it): the notes "Thailand, formal" (714) and "guaranteeing formally" (1136) are still printed in the writer prompt as the usage note, as before.

## 5. Unsure (86 words, left everyday)

These are the words where I am not certain. Most are `การ-` / `ความ-` nouns and written connectives that the bank calls "More formal" but that people also say; a few have two senses. To mark one, add its id to `THAI_REGISTER_TABLE`; nothing else needs to change.

| id | Thai | gloss | why unsure |
|---|---|---|---|
| 101 | โดย | by | โดย "by": written-leaning but also used in speech |
| 178 | การเดินทาง | travel | การเดินทาง: the bank says More formal, but the noun is common in speech |
| 240 | นักเดินทาง | traveler | นักเดินทาง "traveler": the bank says More formal than นักท่องเที่ยว (an EXCLUDE entry); near-synonyms, and I am not certain it needs a formal setting |
| 252 | ภาพ | picture | ภาพ "picture": the bank says More formal than รูป, but ภาพ is also common in speech |
| 356 | การตัดสินใจ | decision | การตัดสินใจ: the bank says More formal; the noun is also normal in speech |
| 592 | นับถือ | respect; follow (a religion) | นับถือ: respect / follow a faith; neutral in the sense taught, polite in the sense "respect" |
| 647 | การศึกษา | education | การศึกษา: the bank says More formal, but it is simply the word for education |
| 697 | เช่นกัน | also | เช่นกัน "likewise": probably more formal than เหมือนกัน, not certain |
| 700 | เมื่อ | when (conjunction, not a question) | เมื่อ "when" as a conjunction: written-leaning, not certain |
| 724 | องศาเซลเซียส | degree Celsius | องศาเซลเซียส: the full unit name; a technical form rather than a register |
| 759 | ฤดู | season | ฤดู: the bank says More formal than หน้า..., but ฤดูร้อน is also normal speech |
| 824 | ชม | admire / appreciate | ชม: formal-leaning "view / admire", not certain |
| 851 | ถ้าอย่างนั้น | if so | ถ้าอย่างนั้น: probably more formal than ถ้างั้น, not certain |
| 1028 | พืช | plants, vegetation | พืช: the bank says More formal than ต้นไม้ but it is a different word (plants, not trees) |
| 1046 | ปิดบัง | to hide, to conceal | ปิดบัง: the bank says More formal than ซ่อน, but "conceal" is common in emotional speech too |
| 1058 | การประชุม | meeting | การประชุม: the bank says More formal; the noun is normal in speech |
| 1068 | คำแนะนำ | suggestion, advice | คำแนะนำ: the bank says More formal; a plain noun |
| 1069 | มักจะ | usually, tend to | มักจะ "usually, tend to": the bank says More formal than ส่วนใหญ่, but มักจะ is common in speech |
| 1074 | บาดเจ็บ | be injured | บาดเจ็บ: the bank says More formal; it is the standard word for "injured" |
| 1091 | ลา | take leave; say goodbye | ลา "take leave; say goodbye": the bank register field says formal and the note says "leave formally", but ลาก่อน and ลางาน are everyday; v783 left it out too |
| 1097 | การจราจร | traffic | การจราจร: the bank says More formal; it is the normal word for traffic in general |
| 1159 | ง่ายดาย | easily | ง่ายดาย: the bank says More formal; a plain everyday adverb |
| 1192 | การติดต่อ | contact, getting in touch | การติดต่อ: the bank says More formal; the noun is normal in speech |
| 1232 | ฝ่าฝืน | to violate, to disobey | ฝ่าฝืน: legal-leaning "violate", not certain it is formal only |
| 1268 | ตัวแสดง | actor | ตัวแสดง: the bank says More formal than นักแสดง but it is a different word |
| 1286 | ความระมัดระวัง | caution, carefulness | ความระมัดระวัง: the bank says More formal; a plain noun |
| 1321 | รับรอง | to guarantee, to assure | รับรอง: "guarantee, assure", formal-leaning, not certain |
| 1445 | พูดคุย | talk/chat | พูดคุย: the bank says More formal, but it is common in speech |
| 5049 | แม้ว่า | although, even though | แม้ว่า: written-leaning like แม้, but common in speech |
| 6045 | ร่วม | join / together | ร่วม "join, together": formal-leaning in ร่วมงาน / ร่วมประชุม, plain in other uses |
| 6163 | ความแตกต่าง | difference | ความแตกต่าง: the noun "difference", plain and common; its root แตกต่าง is bookish |
| 6168 | ตรวจสอบ | inspect / verify | ตรวจสอบ: official-leaning but common in service talk |
| 6274 | อันที่จริง | actually / in fact | อันที่จริง: probably more formal than ที่จริง, not certain |
| 6278 | คาดว่า | expect | คาดว่า: news style, but also spoken |
| 6284 | นัดหมาย | arrange / appointment | นัดหมาย: more formal than นัด, not certain it is formal-only |
| 6288 | กำหนด | set / determine | กำหนด: official-leaning, common in กำหนดส่ง |
| 6428 | ถาวร | permanent | ถาวร: written-leaning, not certain |
| 6434 | เพลิดเพลิน | enjoy | เพลิดเพลิน: literary-leaning "enjoy" |
| 6479 | หัวหน้าบริกร | head waiter | หัวหน้าบริกร: บริกร is a formal word for waiter, but the job title is plain |
| 6480 | บริการตนเอง | self-service | บริการตนเอง: sign wording, not a register that changes the setting |
| 6550 | ช่องท้อง | abdomen | ช่องท้อง: a medical term rather than a register |
| 6644 | ผู้ชนะเลิศ | champion / winner | ผู้ชนะเลิศ: ceremonial-leaning, not certain |
| 6908 | ควบคุมดูแล | supervise | ควบคุมดูแล: official-leaning "supervise", not certain |
| 6972 | เยาวชน | youth | เยาวชน: official-leaning "youth", not certain |
| 6978 | ภาษีมูลค่าเพิ่ม | VAT | ภาษีมูลค่าเพิ่ม: the official name of VAT, spoken is แวต |
| 7003 | ถึงแม้ | even though | ถึงแม้: written-leaning but common in speech |
| 7005 | ตราบใดที่ | as long as | ตราบใดที่: semi-formal, not certain |
| 7012 | โดยปกติ | normally | โดยปกติ: written-leaning adverb, but common in speech |
| 7015 | โดยเฉลี่ย | on average | โดยเฉลี่ย: statistical wording, not certain |
| 7022 | โดยรวม | overall | โดยรวม: written-leaning, not certain |
| 7024 | ตามที่ | as / according to | ตามที่: official-leaning, not certain |
| 7025 | เกี่ยวข้อง | be related / involved | เกี่ยวข้อง: formal-leaning, not certain |
| 7026 | สอดคล้อง | correspond / be consistent | สอดคล้อง: academic-leaning, not certain |
| 7043 | จุดประสงค์ | purpose / objective | จุดประสงค์: formal-leaning "purpose", also common in school talk |
| 7045 | วิเคราะห์ | analyse | วิเคราะห์: academic word |
| 7047 | ประเมิน | evaluate | ประเมิน: formal-leaning "evaluate" |
| 7051 | อธิบายเพิ่มเติม | explain further | อธิบายเพิ่มเติม: เพิ่มเติม is formal-leaning |
| 7065 | เผยแพร่ | publish / disseminate | เผยแพร่: official-leaning, also used in speech |
| 7067 | เสนอแนะ | suggest / recommend | เสนอแนะ: written-leaning, not certain |
| 7069 | ขอคำแนะนำ | ask for advice | ขอคำแนะนำ: polite request, not certain it is formal-only |
| 7072 | ชมเชย | praise | ชมเชย: formal-leaning, not certain |
| 7073 | ตำหนิ | criticise / blame | ตำหนิ: written-leaning, not certain |
| 7077 | ซาบซึ้ง | deeply touched / grateful | ซาบซึ้ง: literary-leaning |
| 7106 | บันทึกการประชุม | meeting minutes | บันทึกการประชุม: a document name, not a register |
| 7116 | ยอดคงเหลือ | remaining balance | ยอดคงเหลือ: banking wording, not certain |
| 7186 | ความดันโลหิต | blood pressure | ความดันโลหิต: medical term; everyday is ความดัน |
| 7211 | สุขุม | composed | สุขุม: literary-leaning |
| 7303 | จัดส่ง | deliver | จัดส่ง: commercial wording, not certain |
| 7305 | จัดเก็บ | store / keep | จัดเก็บ: official-leaning, not certain |
| 7306 | จัดเตรียม | prepare | จัดเตรียม: formal-leaning, not certain |
| 7308 | ส่งมอบ | hand over / deliver | ส่งมอบ: formal-leaning, not certain |
| 7310 | ดูแลรักษา | maintain / care for | ดูแลรักษา: formal-leaning, not certain |
| 7312 | ซ่อมบำรุง | maintain / service | ซ่อมบำรุง: technical wording |
| 7320 | ครบกำหนด | become due | ครบกำหนด: official-leaning, not certain |
| 7322 | ยกเว้น | exempt / except | ยกเว้น: formal-leaning, not certain |
| 7324 | คัดค้าน | object | คัดค้าน: formal-leaning, not certain |
| 7333 | ข้อกำหนด | requirement | ข้อกำหนด: official-leaning, not certain |
| 7380 | ครบถ้วน | complete | ครบถ้วน: official-leaning, not certain |
| 7397 | บ่งบอก | indicate | บ่งบอก: formal-leaning, not certain |
| 7402 | คาดหมาย | expect | คาดหมาย: formal-leaning, not certain |
| 7407 | โต้แย้ง | dispute / argue | โต้แย้ง: written-leaning, not certain |
| 7413 | ไกล่เกลี่ย | mediate | ไกล่เกลี่ย: official-leaning, not certain |
| 7419 | มุ่งหมาย | aim / intend | มุ่งหมาย: literary-leaning |
| 7426 | สนอง | fulfil / respond to | สนอง: literary-leaning |
| 7441 | จำแนก | classify / differentiate | จำแนก: academic-leaning |
| 7478 | อนุโมทนา | rejoice in someone's merit | อนุโมทนา: religious wording said by monks or about merit |

Bank entries whose text says formal / polite / honorific / respectful but that are not in the table: 33 (20 are in the unsure list above). The other 13 are everyday on purpose: ครับ 21, ค่ะ 22, คะ 876 ("polite particle" is their ordinary meaning, not a register), สุภาพ 6175 (the word "polite"), รู้จัก 547 (its note only compares it with ทราบ), อาทิตย์ 870, ขอบใจ 909, เป็นทางการ 6431, กศน. 6656, แก 1260 and ป๊ะ 964 (casual or only mention the word, section 4), and ประเทศไทย 714 and โปรด 1162 (removed from the old rule, section 4).

## 6. Bank text changed

**None.** No `note`, `e` or other field of `RAW_VOCAB` was edited, so `THAI_GLOSS_CORRECTIONS` is unchanged (852, 1090, 1134). The only note candidate was ประเทศไทย 714 ("Thailand, formal"); I left it because it is not clearly wrong (see section 4) and an edit would change the recorded v782 prompt text for that word.

**One bank error found and not changed (the owner should decide):** ขอบใจ 909 ("thanks (casual, to friends or juniors)") carries the field `register: "formal"`. The older v655 hint (`thaiRegisterHintLine`) reads that field, so when ขอบใจ is a target the scene guide says `REGISTER: "ขอบใจ" is polite spoken Thai — use it where a polite speaker naturally would (to a customer, a stranger, an older person), not as casual chat`, the opposite of what the word is. It is a `register` field, not a `note` or gloss (outside what I was asked to edit), and changing it changes how that word is graded (FORMAL_SPOKEN to casual), so I left it. The fix is `register: "casual"` on id 909. The other 15 entries with `register: "formal"` (160, 167, 503, 743, 745, 757, 835, 842, 1076, 1156, 1273, 1319, 1442, 1452, and 1091 ลา) are formal in my review too, apart from ลา, which is in the unsure list.

## 7. How the prompt changed

* `thaiTargetSenseInfo` builds the register line from `THAI_REGISTER_TABLE` (id → `'formal'` or `'respectful'`) instead of searching the gloss and note for the word "formal".
* Formal: `REGISTER: formal — write the line in a formal or polite setting (a notice, an announcement, a service counter, speaking to a stranger or someone senior), not casual talk between friends.` (unchanged text).
* Respectful: `REGISTER: respectful — use it when speaking to or about someone you respect (an elder, a guest, a monk, an official), not to a friend or a child.`
* For an exact pair the line adds: `The everyday word for this is X (the target is the formal one; do not swap X in).` 52 words have one (`THAI_REGISTER_EVERYDAY`); the everyday word is always itself a bank word and never a table word.
* The word's own note stays in front of the line. The line reaches the writer prompt ("INTENDED SENSE of …") and the naturalness judge through `targetUsageNote`, as in v783.
* Switch: `thaiFormalRegisterSetEnabled(false)` takes both lines and the everyday-word sentence away; the prompt text of all 3304 words is then byte-for-byte the v782 text (`dev/fixtures/thai-register-v782-reference.json`, checked by `tests125.js` D1 and D2). `thaiFormalRegisterOn()` reads it. Default is on.
* Removed: the keyword regex, `THAI_FORMAL_REGISTER_NOT`. Kept: `thaiFormalRegisterIds()` (now the table's formal ids, `tests124.js` B4 still uses it) and `thaiIsFormalRegister(id)`. Added: `THAI_RESPECTFUL_REGISTER_LINE`, `thaiRegisterOf(id)`, `thaiRegisterLine(id)`.
* One thing to know: an older, separate hint, `thaiRegisterHintLine` (v655), already prints its own `REGISTER: "X" is polite / formal spoken Thai ...` line into the scene guide for words the metadata grades FORMAL_SPOKEN. For those words the writer can now see two REGISTER lines (the older one in the scene guide, the new one in INTENDED SENSE). They say the same thing; I left the older one alone because it is outside this task.

## 8. Other languages (report only, no code changed)

### Japanese
* The register is a **track setting**, three styles in `JAPANESE_REGISTER_RULES`: polite (です・ます), natural (the default: mostly plain forms, です/ます only where the situation asks), very casual. It is a hard constraint on the writer prompt (`japaneseRegisterContract`) and a check on the finished line (`jaValidateRegisterFit`, `analyseJapaneseRegister`).
* Polite style forbids heavy keigo (尊敬語 / 謙譲語), hotel and customer-service register (ございます, いたします, おっしゃいます) "unless a target word teaches it". Natural and very casual flag keigo (`JA_KEIGO`) and です/ます between friends.
* A target that is itself a fixed polite expression or a keigo word is cut out of the sentence before those checks, so teaching it does not fail the line; any other keigo in the same sentence still counts. The relationship of the scene (customer, stranger, teacher, boss) switches the check off for service scenes.
* What is missing, compared with the new Thai line: the conversation prompt (`buildJapaneseConvoPrompt`) lists a target only as `japanese=english` (I did not read every Japanese prompt path). The bank gloss carries the register in brackets for 70 of 3085 entries ((humble) 5, (honorific) 5, (formal) 13, (polite) 13, (colloquial) 27, (casual) 6, (literary) 1), so the model sees it in the gloss, but there is no instruction to write the line in a polite setting for a keigo word. Formal-only words in the bank: 下さる 766, いらっしゃる 770, おっしゃる 767, なさる 1848, ご存知 1453 (honorific); 頂く 271, 申す 768, 申し上げる 1844, おる 1849, 者 2784 (humble); 失礼します 9010, 本日 2444, 昨年 2890, 昨晩 2699, 祖父 2142, 祖母 2143, 友人 2813, 時刻 2819, 常に 2848, 医師 2873, 与える 2930, 女性 1523, 良い 2097 (formal / written form); 我々 3021 (literary). Not in the bank: 召し上がる, 伺う, 参る, 拝見, いたす, お客様, and ございます on its own (ありがとうございます 9018 is).
* Risk to look at: in the Natural (default) style a line for 770 いらっしゃる between friends is allowed by the check (the target is cut out) but is not natural; a one-line "use it to a customer, a guest or someone senior" in the writer prompt, as for Thai, would fix that.

### Mandarin
* One register only, `MANDARIN_REGISTER` ("casual-polite"): 你 rather than 您, softeners such as 不好意思、麻烦、请、谢谢 allowed, and "do not write formal written Chinese, literary Chinese, business or customer-service language, excessive honorifics".
* Two deterministic checks (`MANDARIN_REGISTER.tooFormal`, in `validateMandarinPair` and `runMandarinQualityCheckCore`) reject a line with 您, 贵姓, 敬请, 尊敬, 本人 and similar as "register too formal", with **no exemption for a target word** (read from the code; I did not run it end to end). The bank has 您 (293, "you (polite)"), 您好 (9004), 本人 (2094) and 尊重 / 敬老 words, so a line written for 您 itself would be refused by the check. The Mandarin framing lines are tested to be 你, never 您 (`tests77.js` F6).
* Bank words marked in the gloss: 您 293 (polite), 您好 9004 (polite), 予以 2929 (formal), 乃 2921 (literary), 老公 630 and 老婆 631 (casual); also 位 596 ("polite measure word") and 道 2486 ("say (written)"). 请问 528 and 麻烦 77 carry no mark. Only 6 of 3271 entries have a bracketed register word.

### Cantonese
* The lines are written from fixed modules (no model writes them), so the written-versus-spoken choice (係 / 嘅 / 唔 / 冇 / 佢 / 乜嘢 against 是 / 的 / 不 / 没有 / 他 / 什么) is made by the module data, not by a prompt. The word bank uses the spoken forms; 是, 的, 不, 没有, 他, 什么 are not bank words.
* Register is judged only by a separate model review, a second opinion after the structure check (`yueReviewPrompt`): item 1 flags Mandarin and "stiff written Chinese that nobody says aloud", item 5 flags a register that does not suit "a friendly everyday conversation: not rude, not formal, not old-fashioned". There is no deterministic register check (`yueLineProblems` checks Yale, segments and punctuation only).
* Only 3 of 2500 bank entries carry a bracketed register mark ((polite) 位 136, (colloquial) 睇 147 and 歪 367); a few more say "informal" in the gloss (叔叔 1491, 嫲嫲 1499, 爺爺 1506, 隨便 862). Words that read as polite or written in tone, such as 請問 3074, 手續 1296, 尊敬 2082 and 尊重 1669, carry no mark (whether they need one is for a Cantonese speaker to say). The review prompt tells the reviewer each target's meaning but not its register, so its "not formal" item could flag a line that is right for such a target; I did not test this.

## 9. What I could not verify

* I am not a native speaker; every class is my judgement from the bank text and my knowledge of Thai usage. The unsure list is where I would most welcome a second reader, and the table is easy to correct (one id per line).
* The sound column is the bank's `ph` field as it is; I did not re-check it.
* The effect on the live writer and judge (does the model now write ทราบ in a formal setting?) needs a real generation run with an API key; the tests check the prompt text, not the model's output.
* The Japanese, Mandarin and Cantonese findings come from reading the code and the banks; I did not run a generation for them.
