-- (c) Insert all 12 pronunciation pairs. The table has no unique constraint on
--     the pair, so each insert is guarded by WHERE NOT EXISTS.
insert into public.pronunciation_exercises (word_a, word_b, a_ar, b_ar, focus, focus_ar)
select 'park', 'bark', 'حديقة / يركن', 'ينبح / لحاء', 'p / b', 'صوت /p/ بهواء من الفم، و /b/ باهتزاز صوتي'
where not exists (select 1 from public.pronunciation_exercises pe where pe.word_a = 'park' and pe.word_b = 'bark');
insert into public.pronunciation_exercises (word_a, word_b, a_ar, b_ar, focus, focus_ar)
select 'pat', 'bat', 'يربّت', 'مضرب / خفاش', 'p / b', 'لا تنطق p مثل b في أول الكلمة'
where not exists (select 1 from public.pronunciation_exercises pe where pe.word_a = 'pat' and pe.word_b = 'bat');
insert into public.pronunciation_exercises (word_a, word_b, a_ar, b_ar, focus, focus_ar)
select 'very', 'ferry', 'جدًا', 'عبّارة', 'v / f', 'في /v/ تلمس أسنانك العليا شفتك السفلى مع اهتزاز'
where not exists (select 1 from public.pronunciation_exercises pe where pe.word_a = 'very' and pe.word_b = 'ferry');
insert into public.pronunciation_exercises (word_a, word_b, a_ar, b_ar, focus, focus_ar)
select 'van', 'fan', 'شاحنة صغيرة', 'مروحة / معجب', 'v / f', 'الفرق الوحيد هو اهتزاز الحبلين الصوتيين'
where not exists (select 1 from public.pronunciation_exercises pe where pe.word_a = 'van' and pe.word_b = 'fan');
insert into public.pronunciation_exercises (word_a, word_b, a_ar, b_ar, focus, focus_ar)
select 'think', 'sink', 'يفكر', 'حوض / يغرق', 'th / s', 'في /θ/ يخرج طرف اللسان بين الأسنان'
where not exists (select 1 from public.pronunciation_exercises pe where pe.word_a = 'think' and pe.word_b = 'sink');
insert into public.pronunciation_exercises (word_a, word_b, a_ar, b_ar, focus, focus_ar)
select 'three', 'tree', 'ثلاثة', 'شجرة', 'th / t', 'لا تنطق three مثل tree'
where not exists (select 1 from public.pronunciation_exercises pe where pe.word_a = 'three' and pe.word_b = 'tree');
insert into public.pronunciation_exercises (word_a, word_b, a_ar, b_ar, focus, focus_ar)
select 'ship', 'sheep', 'سفينة', 'خروف', 'short / long vowel', '/ɪ/ قصيرة في ship و /iː/ طويلة في sheep'
where not exists (select 1 from public.pronunciation_exercises pe where pe.word_a = 'ship' and pe.word_b = 'sheep');
insert into public.pronunciation_exercises (word_a, word_b, a_ar, b_ar, focus, focus_ar)
select 'live', 'leave', 'يعيش', 'يغادر', 'short / long vowel', 'طول الصوت المتحرك يغيّر المعنى تمامًا'
where not exists (select 1 from public.pronunciation_exercises pe where pe.word_a = 'live' and pe.word_b = 'leave');
insert into public.pronunciation_exercises (word_a, word_b, a_ar, b_ar, focus, focus_ar)
select 'cheap', 'sheep', 'رخيص', 'خروف', 'ch / sh', 'صوت /tʃ/ في cheap قصير وحادّ بانفجار هوائي، و /ʃ/ في sheep ناعم وممتدّ'
where not exists (select 1 from public.pronunciation_exercises pe where pe.word_a = 'cheap' and pe.word_b = 'sheep');
insert into public.pronunciation_exercises (word_a, word_b, a_ar, b_ar, focus, focus_ar)
select 'bad', 'bed', 'سيئ', 'سرير', 'æ / e', 'في /æ/ ينفتح الفم أكثر وينزل الفكّ، بينما /e/ أقصر وأعلى'
where not exists (select 1 from public.pronunciation_exercises pe where pe.word_a = 'bad' and pe.word_b = 'bed');
insert into public.pronunciation_exercises (word_a, word_b, a_ar, b_ar, focus, focus_ar)
select 'full', 'fool', 'ممتلئ', 'أحمق', 'ʊ / uː', '/ʊ/ قصيرة ومرتخية في full، و /uː/ طويلة ومشدودة في fool'
where not exists (select 1 from public.pronunciation_exercises pe where pe.word_a = 'full' and pe.word_b = 'fool');
insert into public.pronunciation_exercises (word_a, word_b, a_ar, b_ar, focus, focus_ar)
select 'day', 'they', 'يوم', 'هم', 'd / ð', 'في /ð/ يخرج طرف اللسان بين الأسنان مع اهتزاز، و /d/ خلف الأسنان العليا بلا لسان ظاهر'
where not exists (select 1 from public.pronunciation_exercises pe where pe.word_a = 'day' and pe.word_b = 'they');