export interface WordEntry { en: string; ar: string; ipa: string; pos: string }
export interface Line { en: string; ar: string; words: WordEntry[]; note: string }
export interface Story {
  id: string; kind: 'story' | 'dialogue'; titleEn: string; titleAr: string;
  level: 'A1' | 'A2' | 'B1'; situation?: string; minutes: number; lines: Line[]
}
export interface MinimalPair { a: string; b: string; aAr: string; bAr: string; focus: string; focusAr: string }

const w = (en: string, ar: string, ipa: string, pos: string): WordEntry => ({ en, ar, ipa, pos })

export const STORIES: Story[] = [
  {
    id: 'lost-key', kind: 'story', titleEn: 'The Lost Key', titleAr: 'المفتاح المفقود', level: 'A1', minutes: 4,
    lines: [
      { en: 'Sara leaves her house early every morning.', ar: 'تغادر سارة منزلها باكرًا كل صباح.', words: [w('leave', 'يغادر', '/liːv/', 'verb'), w('house', 'منزل', '/haʊs/', 'noun'), w('early', 'باكرًا', '/ˈɜːrli/', 'adverb'), w('every', 'كل', '/ˈevri/', 'determiner'), w('morning', 'صباح', '/ˈmɔːrnɪŋ/', 'noun')], note: 'لاحظ: الفعل leaves ينتهي بـ s لأن الفاعل مفرد غائب (Sara = she).' },
      { en: 'Today she cannot find her small key.', ar: 'اليوم لا تستطيع أن تجد مفتاحها الصغير.', words: [w('today', 'اليوم', '/təˈdeɪ/', 'adverb'), w('find', 'يجد', '/faɪnd/', 'verb'), w('small', 'صغير', '/smɔːl/', 'adjective'), w('key', 'مفتاح', '/kiː/', 'noun')], note: 'لاحظ: cannot تُكتب كلمة واحدة، وتأتي قبل الفعل الأساسي find.' },
      { en: 'She looks under the table and the chair.', ar: 'تبحث تحت الطاولة والكرسي.', words: [w('look', 'يبحث / ينظر', '/lʊk/', 'verb'), w('under', 'تحت', '/ˈʌndər/', 'preposition'), w('table', 'طاولة', '/ˈteɪbl/', 'noun'), w('chair', 'كرسي', '/tʃeər/', 'noun')], note: 'لاحظ: أداة التعريف the تُستخدم قبل أسماء نعرفها من السياق، ولا مقابل مباشر لها في العربية.' },
      { en: 'Her brother Omar helps her look everywhere.', ar: 'يساعدها أخوها عمر في البحث في كل مكان.', words: [w('help', 'يساعد', '/help/', 'verb'), w('brother', 'أخ', '/ˈbrʌðər/', 'noun'), w('everywhere', 'في كل مكان', '/ˈevriweər/', 'adverb')], note: 'لاحظ نطق p في helps: صوت /p/ لا يوجد في العربية، فلا تنطقه /b/.' },
      { en: 'The key is in her blue coat pocket.', ar: 'المفتاح في جيب معطفها الأزرق.', words: [w('key', 'مفتاح', '/kiː/', 'noun'), w('coat', 'معطف', '/koʊt/', 'noun'), w('pocket', 'جيب', '/ˈpɑːkɪt/', 'noun'), w('blue', 'أزرق', '/bluː/', 'adjective')], note: 'لاحظ: الصفة blue تأتي قبل الاسم coat في الإنجليزية، عكس العربية.' },
      { en: 'Sara smiles and puts it in her bag.', ar: 'تبتسم سارة وتضعه في حقيبتها.', words: [w('smile', 'يبتسم', '/smaɪl/', 'verb'), w('put', 'يضع', '/pʊt/', 'verb'), w('bag', 'حقيبة', '/bæɡ/', 'noun')], note: 'لاحظ: smiles و puts تنتهيان بـ s مع الفاعل المفرد الغائب.' },
    ],
  },
  {
    id: 'first-job', kind: 'story', titleEn: 'A Rainy Day at the Market', titleAr: 'يوم ممطر في السوق', level: 'A2', minutes: 5,
    lines: [
      { en: 'The rain started just after we left home.', ar: 'بدأ المطر بعد مغادرتنا المنزل مباشرة.', words: [w('rain', 'مطر', '/reɪn/', 'noun'), w('start', 'يبدأ', '/stɑːrt/', 'verb'), w('just', 'مباشرة / فقط', '/dʒʌst/', 'adverb'), w('after', 'بعد', '/ˈæftər/', 'preposition'), w('left', 'غادر (ماضي leave)', '/left/', 'verb'), w('home', 'منزل', '/hoʊm/', 'noun')], note: 'لاحظ: started و left في الماضي، لأن القصة تحكي حدثًا انتهى.' },
      { en: 'Vendors were closing their shops very quickly.', ar: 'كان الباعة يغلقون محلاتهم بسرعة كبيرة.', words: [w('vendor', 'بائع', '/ˈvendər/', 'noun'), w('close', 'يغلق', '/kloʊz/', 'verb'), w('quickly', 'بسرعة', '/ˈkwɪkli/', 'adverb'), w('shop', 'محل', '/ʃɑːp/', 'noun')], note: 'لاحظ صوت /v/ في vendors: أسنانك العليا تلمس شفتك السفلى، بخلاف /f/.' },
      { en: 'An old man offered us his big umbrella.', ar: 'عرض علينا رجل مسنّ مظلته الكبيرة.', words: [w('old', 'مسنّ / قديم', '/oʊld/', 'adjective'), w('man', 'رجل', '/mæn/', 'noun'), w('offer', 'يعرض', '/ˈɔːfər/', 'verb'), w('big', 'كبير', '/bɪɡ/', 'adjective'), w('umbrella', 'مظلة', '/ʌmˈbrelə/', 'noun')], note: 'لاحظ: an وليس a قبل umbrella لأنها تبدأ بصوت متحرك.' },
      { en: 'We walked together through the narrow streets.', ar: 'مشينا معًا عبر الشوارع الضيقة.', words: [w('walk', 'يمشي', '/wɔːk/', 'verb'), w('together', 'معًا', '/təˈɡeðər/', 'adverb'), w('through', 'عبر / خلال', '/θruː/', 'preposition'), w('narrow', 'ضيّق', '/ˈnæroʊ/', 'adjective'), w('street', 'شارع', '/striːt/', 'noun')], note: 'لاحظ: حرف l في walked صامت، فلا تنطقه.' },
      { en: 'He told us stories about the old city.', ar: 'حدثنا بقصص عن المدينة القديمة.', words: [w('tell', 'يخبر / يروي', '/tel/', 'verb'), w('story', 'قصة', '/ˈstɔːri/', 'noun'), w('about', 'عن / حول', '/əˈbaʊt/', 'preposition'), w('city', 'مدينة', '/ˈsɪti/', 'noun')], note: 'لاحظ: told هو ماضي tell الشاذ، ولا يأخذ ed.' },
      { en: 'The sun came out before we reached home.', ar: 'ظهرت الشمس قبل أن نصل إلى المنزل.', words: [w('sun', 'شمس', '/sʌn/', 'noun'), w('come', 'يأتي', '/kʌm/', 'verb'), w('reach', 'يصل', '/riːtʃ/', 'verb'), w('before', 'قبل', '/bɪˈfɔːr/', 'preposition'), w('home', 'منزل', '/hoʊm/', 'noun')], note: 'لاحظ: came هو ماضي come، و reached ماضي منتظم ينتهي بـ ed.' },
    ],
  },
  {
    id: 'night-train', kind: 'story', titleEn: 'The Night Train', titleAr: 'قطار الليل', level: 'B1', minutes: 6,
    lines: [
      { en: 'The night train was supposed to leave at nine.', ar: 'كان من المفترض أن يغادر قطار الليل في التاسعة.', words: [w('night', 'ليل', '/naɪt/', 'noun'), w('train', 'قطار', '/treɪn/', 'noun'), w('supposed', 'من المفترض', '/səˈpoʊzd/', 'adjective'), w('leave', 'يغادر', '/liːv/', 'verb'), w('nine', 'تسعة', '/naɪn/', 'noun')], note: 'لاحظ: was supposed to تعبّر عن توقّع أو ترتيب لم يحدث بالضرورة.' },
      { en: 'A delay of two hours was announced quietly.', ar: 'أُعلن عن تأخير لمدة ساعتين بهدوء.', words: [w('delay', 'تأخير', '/dɪˈleɪ/', 'noun'), w('hour', 'ساعة', '/aʊər/', 'noun'), w('announce', 'يُعلن', '/əˈnaʊns/', 'verb'), w('quietly', 'بهدوء', '/ˈkwaɪətli/', 'adverb')], note: 'لاحظ المبني للمجهول was announced: التركيز على الحدث لا على من أعلنه.' },
      { en: 'Passengers who had tickets waited near the platform.', ar: 'انتظر المسافرون الذين لديهم تذاكر قرب الرصيف.', words: [w('passenger', 'مسافر', '/ˈpæsɪndʒər/', 'noun'), w('ticket', 'تذكرة', '/ˈtɪkɪt/', 'noun'), w('wait', 'ينتظر', '/weɪt/', 'verb'), w('near', 'قرب / بالقرب من', '/nɪər/', 'preposition'), w('platform', 'رصيف المحطة', '/ˈplætfɔːrm/', 'noun')], note: 'لاحظ: who تصل جملة الوصف بالاسم passengers، ولا تُحذف هنا.' },
      { en: 'Layla had bought her ticket the week before.', ar: 'كانت ليلى قد اشترت تذكرتها في الأسبوع السابق.', words: [w('buy', 'يشتري', '/baɪ/', 'verb'), w('bought', 'اشترى (ماضي)', '/bɔːt/', 'verb'), w('ticket', 'تذكرة', '/ˈtɪkɪt/', 'noun'), w('week', 'أسبوع', '/wiːk/', 'noun'), w('before', 'قبل / سابقًا', '/bɪˈfɔːr/', 'adverb')], note: 'لاحظ الماضي التام had bought: حدث وقع قبل حدث ماضٍ آخر.' },
      { en: 'If the train arrives late, she will miss class.', ar: 'إذا وصل القطار متأخرًا، فستفوتها الحصة.', words: [w('train', 'قطار', '/treɪn/', 'noun'), w('arrive', 'يصل', '/əˈraɪv/', 'verb'), w('late', 'متأخر', '/leɪt/', 'adjective'), w('miss', 'يفوّت / يفتقد', '/mɪs/', 'verb'), w('class', 'حصة / صف', '/klæs/', 'noun')], note: 'لاحظ الشرط الأول: If + present simple، ثم will في الجملة الرئيسية.' },
      { en: 'Fortunately, the train finally arrived at ten thirty.', ar: 'لحسن الحظ، وصل القطار أخيرًا في العاشرة والنصف.', words: [w('fortunately', 'لحسن الحظ', '/ˈfɔːrtʃənətli/', 'adverb'), w('finally', 'أخيرًا', '/ˈfaɪnəli/', 'adverb'), w('arrive', 'يصل', '/əˈraɪv/', 'verb')], note: 'لاحظ: finally تعني «في النهاية بعد انتظار»، وليست مرادفًا دائمًا لـ at last في كل سياق.' },
    ],
  },
  {
    id: 'at-the-airport', kind: 'dialogue', titleEn: 'At the Airport', titleAr: 'في المطار', level: 'A1', situation: 'المطار', minutes: 4,
    lines: [
      { en: 'Good morning. Can I see your passport, please?', ar: 'صباح الخير. هل يمكنني رؤية جواز سفرك من فضلك؟', words: [w('good', 'جيد / طيّب', '/ɡʊd/', 'adjective'), w('morning', 'صباح', '/ˈmɔːrnɪŋ/', 'noun'), w('see', 'يرى', '/siː/', 'verb'), w('passport', 'جواز سفر', '/ˈpæspɔːrt/', 'noun'), w('please', 'من فضلك', '/pliːz/', 'adverb')], note: 'لاحظ صوت /p/ المزدوج في passport: انفجار هوائي خفيف، لا تنطقه /b/.' },
      { en: 'Here you are. My flight leaves at noon.', ar: 'تفضل. رحلتي تغادر عند الظهر.', words: [w('flight', 'رحلة طيران', '/flaɪt/', 'noun'), w('leave', 'يغادر', '/liːv/', 'verb'), w('noon', 'الظهر', '/nuːn/', 'noun')], note: 'لاحظ: leaves تنتهي بـ s لأن flight فاعل مفرد.' },
      { en: 'Would you like a window or aisle seat?', ar: 'هل تفضل مقعدًا بجانب النافذة أم الممر؟', words: [w('like', 'يودّ / يفضّل', '/laɪk/', 'verb'), w('window', 'نافذة', '/ˈwɪndoʊ/', 'noun'), w('aisle', 'ممر', '/aɪl/', 'noun'), w('seat', 'مقعد', '/siːt/', 'noun')], note: 'لاحظ: حرف s في aisle صامت، وتُنطق الكلمة /aɪl/.' },
      { en: 'A window seat, please. I love the view.', ar: 'مقعد بجانب النافذة من فضلك. أحب المنظر.', words: [w('view', 'منظر', '/vjuː/', 'noun'), w('love', 'يحب كثيرًا', '/lʌv/', 'verb')], note: 'لاحظ صوت /v/ في view و love: بخلاف /f/ يهتز معه الحبلان الصوتيان.' },
      { en: 'Your gate is B7. Boarding starts at eleven.', ar: 'بوابتك B7. يبدأ الصعود إلى الطائرة في الحادية عشرة.', words: [w('gate', 'بوابة', '/ɡeɪt/', 'noun'), w('boarding', 'الصعود للطائرة', '/ˈbɔːrdɪŋ/', 'noun'), w('start', 'يبدأ', '/stɑːrt/', 'verb')], note: 'لاحظ: starts تنتهي بـ s، و at تأتي قبل الساعات: at eleven.' },
      { en: 'Thank you very much for your help.', ar: 'شكرًا جزيلًا لك على مساعدتك.', words: [w('help', 'مساعدة', '/help/', 'noun'), w('thank', 'يشكر', '/θæŋk/', 'verb')], note: 'لاحظ صوت /θ/ في thank: طرف اللسان بين الأسنان، لا تنطقه /s/ أو /t/.' },
    ],
  },
  {
    id: 'at-the-restaurant', kind: 'dialogue', titleEn: 'At the Restaurant', titleAr: 'في المطعم', level: 'A2', situation: 'المطعم', minutes: 4,
    lines: [
      { en: 'We have booked a table for two tonight.', ar: 'لقد حجزنا طاولة لشخصين الليلة.', words: [w('book', 'يحجز', '/bʊk/', 'verb'), w('table', 'طاولة', '/ˈteɪbl/', 'noun'), w('tonight', 'الليلة', '/təˈnaɪt/', 'adverb')], note: 'لاحظ: have booked مضارع تام يربط الحجز الماضي بالحاضر.' },
      { en: 'Could we see the menu, please?', ar: 'هل يمكننا رؤية القائمة من فضلك؟', words: [w('see', 'يرى', '/siː/', 'verb'), w('menu', 'قائمة طعام', '/ˈmenjuː/', 'noun'), w('could', 'هل يمكن (بأدب)', '/kʊd/', 'modal')], note: 'لاحظ: Could we...? أسلوب مهذب للطلب، وحرف l في could صامت.' },
      { en: 'I would like the grilled fish with rice.', ar: 'أودّ السمك المشوي مع الأرز.', words: [w('grilled', 'مشوي', '/ɡrɪld/', 'adjective'), w('fish', 'سمك', '/fɪʃ/', 'noun'), w('rice', 'أرز', '/raɪs/', 'noun')], note: 'لاحظ: I would like أرقى من I want عند الطلب.' },
      { en: 'Would you like still or sparkling water?', ar: 'هل تفضل ماءً عاديًا أم غازيًا؟', words: [w('like', 'يودّ / يفضّل', '/laɪk/', 'verb'), w('still', 'عادي (غير غازي)', '/stɪl/', 'adjective'), w('sparkling', 'غازي / فوّار', '/ˈspɑːrklɪŋ/', 'adjective'), w('water', 'ماء', '/ˈwɔːtər/', 'noun')], note: 'لاحظ: water اسم لا يُعدّ، فلا نقول a water في هذا السياق الرسمي.' },
      { en: 'The food was delicious, especially the dessert.', ar: 'كان الطعام لذيذًا، وخاصة الحلوى.', words: [w('food', 'طعام', '/fuːd/', 'noun'), w('delicious', 'لذيذ', '/dɪˈlɪʃəs/', 'adjective'), w('especially', 'خاصة', '/ɪˈspeʃəli/', 'adverb'), w('dessert', 'حلوى', '/dɪˈzɜːrt/', 'noun')], note: 'لاحظ الفرق: dessert (حلوى، s مزدوجة) و desert (صحراء).' },
      { en: 'Could we have the bill, please?', ar: 'هل يمكننا الحصول على الفاتورة من فضلك؟', words: [w('bill', 'فاتورة', '/bɪl/', 'noun'), w('have', 'يحصل على', '/hæv/', 'verb')], note: 'لاحظ: the bill لأنها فاتورة محددة تخص طاولتكم.' },
    ],
  },
  {
    id: 'job-interview', kind: 'dialogue', titleEn: 'A Job Interview', titleAr: 'مقابلة عمل', level: 'B1', situation: 'مقابلة العمل', minutes: 5,
    lines: [
      { en: 'Please tell me a little about yourself.', ar: 'من فضلك حدثني قليلًا عن نفسك.', words: [w('tell', 'يخبر / يروي', '/tel/', 'verb'), w('little', 'قليل', '/ˈlɪtl/', 'adjective'), w('about', 'عن / حول', '/əˈbaʊt/', 'preposition'), w('yourself', 'نفسك', '/jɔːrˈself/', 'pronoun')], note: 'لاحظ: a little قبل الأسماء التي لا تُعدّ تعني «قليلًا» بنبرة إيجابية.' },
      { en: 'I have worked in sales for five years.', ar: 'عملت في المبيعات لمدة خمس سنوات.', words: [w('work', 'يعمل', '/wɜːrk/', 'verb'), w('sales', 'مبيعات', '/seɪlz/', 'noun'), w('year', 'سنة / عام', '/jɪər/', 'noun')], note: 'لاحظ: have worked + for five years لفترة بدأت في الماضي وما زالت مستمرة.' },
      { en: 'I am good at solving problems under pressure.', ar: 'أنا جيد في حل المشكلات تحت الضغط.', words: [w('good', 'جيد / طيّب', '/ɡʊd/', 'adjective'), w('solve', 'يحل', '/sɑːlv/', 'verb'), w('problem', 'مشكلة', '/ˈprɑːbləm/', 'noun'), w('under', 'تحت', '/ˈʌndər/', 'preposition'), w('pressure', 'ضغط', '/ˈpreʃər/', 'noun')], note: 'لاحظ: good at + verb-ing، وليس good in solving.' },
      { en: 'Why do you want to join our team?', ar: 'لماذا تريد الانضمام إلى فريقنا؟', words: [w('want', 'يريد', '/wɑːnt/', 'verb'), w('join', 'ينضم', '/dʒɔɪn/', 'verb'), w('team', 'فريق', '/tiːm/', 'noun')], note: 'لاحظ: do you want — فعل مساعد do في السؤال بالمضارع البسيط.' },
      { en: 'Your company values quality, and so do I.', ar: 'شركتكم تقدّر الجودة، وأنا كذلك.', words: [w('value', 'يقدّر / قيمة', '/ˈvæljuː/', 'verb'), w('quality', 'جودة', '/ˈkwɑːləti/', 'noun'), w('company', 'شركة', '/ˈkʌmpəni/', 'noun')], note: 'لاحظ صوت /v/ في values، وبنية so do I للموافقة المختصرة.' },
      { en: 'We will contact you by email next week.', ar: 'سنتواصل معك عبر البريد الإلكتروني الأسبوع المقبل.', words: [w('contact', 'يتواصل مع', '/ˈkɑːntækt/', 'verb'), w('email', 'بريد إلكتروني', '/ˈiːmeɪl/', 'noun'), w('next', 'المقبل / التالي', '/nekst/', 'adjective'), w('week', 'أسبوع', '/wiːk/', 'noun')], note: 'لاحظ: contact فعل متعدٍّ مباشرة: contact you، بلا حرف جر.' },
    ],
  },
  {
    id: 'at-the-doctor', kind: 'dialogue', titleEn: 'At the Doctor', titleAr: 'عند الطبيب', level: 'A1', situation: 'الطبيب', minutes: 4,
    lines: [
      { en: 'Good morning. What is the problem today?', ar: 'صباح الخير. ما المشكلة اليوم؟', words: [w('good', 'جيد / طيّب', '/ɡʊd/', 'adjective'), w('morning', 'صباح', '/ˈmɔːrnɪŋ/', 'noun'), w('problem', 'مشكلة', '/ˈprɑːbləm/', 'noun'), w('today', 'اليوم', '/təˈdeɪ/', 'adverb')], note: 'لاحظ: What is the problem? سؤال شائع عند الطبيب بمعنى «ممَّ تشكو؟».' },
      { en: 'I have a headache and a sore throat.', ar: 'عندي صداع وألم في الحلق.', words: [w('headache', 'صداع', '/ˈhedeɪk/', 'noun'), w('sore', 'مؤلم / ملتهب', '/sɔːr/', 'adjective'), w('throat', 'حلق', '/θroʊt/', 'noun')], note: 'لاحظ: نستخدم a قبل آلام مثل a headache و a toothache، رغم أنها حالات لا تُلمس.' },
      { en: 'Do you have a fever or a cough?', ar: 'هل عندك حمّى أو سعال؟', words: [w('fever', 'حمّى', '/ˈfiːvər/', 'noun'), w('cough', 'سعال / يكحّ', '/kɔːf/', 'noun')], note: 'لاحظ: الحرفان gh في cough يُنطقان /f/، فالكلمة تُنطق /kɔːf/.' },
      { en: 'Take this medicine twice a day after food.', ar: 'خذ هذا الدواء مرتين في اليوم بعد الطعام.', words: [w('take', 'يأخذ / يتناول', '/teɪk/', 'verb'), w('medicine', 'دواء', '/ˈmedsɪn/', 'noun'), w('twice', 'مرتين', '/twaɪs/', 'adverb'), w('food', 'طعام', '/fuːd/', 'noun')], note: 'لاحظ: twice a day تعني «مرتين في اليوم»، و once تعني «مرة واحدة».' },
      { en: 'Drink a lot of water and rest at home.', ar: 'اشرب كثيرًا من الماء واسترح في البيت.', words: [w('drink', 'يشرب', '/drɪŋk/', 'verb'), w('water', 'ماء', '/ˈwɔːtər/', 'noun'), w('rest', 'يستريح', '/rest/', 'verb'), w('home', 'منزل', '/hoʊm/', 'noun')], note: 'لاحظ: a lot of تأتي قبل الأسماء المعدودة وغير المعدودة مثل water.' },
      { en: 'Thank you, doctor. When can I come back?', ar: 'شكرًا لك يا دكتور. متى أستطيع العودة؟', words: [w('thank', 'يشكر', '/θæŋk/', 'verb'), w('doctor', 'طبيب', '/ˈdɑːktər/', 'noun'), w('come', 'يأتي', '/kʌm/', 'verb'), w('back', 'عودة / مجددًا', '/bæk/', 'adverb')], note: 'لاحظ: come back فعل مركّب يعني «يعود»، وتأتي back بعد الفعل مباشرة.' },
    ],
  },
  {
    id: 'my-family', kind: 'story', titleEn: 'My Family', titleAr: 'عائلتي', level: 'A1', minutes: 4,
    lines: [
      { en: 'My family is small, but we are very happy.', ar: 'عائلتي صغيرة، لكننا سعداء جدًا.', words: [w('family', 'عائلة', '/ˈfæməli/', 'noun'), w('small', 'صغير', '/smɔːl/', 'adjective'), w('happy', 'سعيد', '/ˈhæpi/', 'adjective')], note: 'لاحظ: family تُعامل كمفرد هنا فنقول My family is، رغم أنها تضم عدة أشخاص.' },
      { en: 'My father works in a big school in our city.', ar: 'يعمل أبي في مدرسة كبيرة في مدينتنا.', words: [w('father', 'أب', '/ˈfɑːðər/', 'noun'), w('work', 'يعمل', '/wɜːrk/', 'verb'), w('big', 'كبير', '/bɪɡ/', 'adjective'), w('school', 'مدرسة', '/skuːl/', 'noun'), w('city', 'مدينة', '/ˈsɪti/', 'noun')], note: 'لاحظ صوت /ð/ في father: طرف اللسان بين الأسنان مع اهتزاز صوتي، فلا تنطقه /z/.' },
      { en: 'My mother cooks delicious food for us every day.', ar: 'تطبخ أمي طعامًا لذيذًا لنا كل يوم.', words: [w('mother', 'أم', '/ˈmʌðər/', 'noun'), w('cook', 'يطبخ', '/kʊk/', 'verb'), w('delicious', 'لذيذ', '/dɪˈlɪʃəs/', 'adjective'), w('food', 'طعام', '/fuːd/', 'noun'), w('day', 'يوم', '/deɪ/', 'noun')], note: 'لاحظ: cooks تنتهي بـ s لأن الفاعل مفرد غائب (mother = she).' },
      { en: 'I have one brother and two sisters.', ar: 'عندي أخ واحد وأختان.', words: [w('brother', 'أخ', '/ˈbrʌðər/', 'noun'), w('sister', 'أخت', '/ˈsɪstər/', 'noun')], note: 'لاحظ: sisters تنتهي بـ s للجمع، وتأتي الأعداد قبل الاسم بلا أداة تعريف.' },
      { en: 'We eat dinner together in the evening.', ar: 'نتناول العشاء معًا في المساء.', words: [w('eat', 'يأكل / يتناول', '/iːt/', 'verb'), w('dinner', 'عشاء', '/ˈdɪnər/', 'noun'), w('together', 'معًا', '/təˈɡeðər/', 'adverb'), w('evening', 'مساء', '/ˈiːvnɪŋ/', 'noun')], note: 'لاحظ: in تأتي مع أجزاء اليوم: in the morning و in the evening.' },
      { en: 'On Friday, we visit my grandmother and grandfather.', ar: 'في يوم الجمعة، نزور جدتي وجدّي.', words: [w('Friday', 'الجمعة', '/ˈfraɪdeɪ/', 'noun'), w('visit', 'يزور', '/ˈvɪzɪt/', 'verb'), w('grandmother', 'جدّة', '/ˈɡrænmʌðər/', 'noun'), w('grandfather', 'جدّ', '/ˈɡrænfɑːðər/', 'noun')], note: 'لاحظ: on تأتي قبل أيام الأسبوع (on Friday)، وأسماء الأيام تبدأ بحرف كبير.' },
    ],
  },
  {
    id: 'booking-a-hotel', kind: 'dialogue', titleEn: 'Booking a Hotel', titleAr: 'حجز فندق', level: 'A2', situation: 'السفر', minutes: 5,
    lines: [
      { en: 'Hello, I would like to book a room for three nights.', ar: 'مرحبًا، أودّ حجز غرفة لثلاث ليالٍ.', words: [w('book', 'يحجز', '/bʊk/', 'verb'), w('room', 'غرفة', '/ruːm/', 'noun'), w('night', 'ليل / ليلة', '/naɪt/', 'noun')], note: 'لاحظ: I would like to book صيغة مهذبة للحجز، وتأتي to قبل الفعل book.' },
      { en: 'Do you have any rooms with a sea view?', ar: 'هل لديكم أي غرف تطل على البحر؟', words: [w('any', 'أيّ', '/ˈeni/', 'determiner'), w('room', 'غرفة', '/ruːm/', 'noun'), w('sea', 'بحر', '/siː/', 'noun'), w('view', 'منظر / إطلالة', '/vjuː/', 'noun')], note: 'لاحظ: any تُستخدم في الأسئلة بمعنى «أيّ»، بينما some في الجمل المثبتة.' },
      { en: 'Yes, we have a double room on the second floor.', ar: 'نعم، لدينا غرفة مزدوجة في الطابق الثاني.', words: [w('double', 'مزدوج', '/ˈdʌbl/', 'adjective'), w('room', 'غرفة', '/ruːm/', 'noun'), w('second', 'الثاني', '/ˈsekənd/', 'adjective'), w('floor', 'طابق', '/flɔːr/', 'noun')], note: 'لاحظ: on تأتي مع الطوابق: on the second floor، ولا نقول in the floor.' },
      { en: 'How much is it per night, including breakfast?', ar: 'كم سعرها في الليلة الواحدة، شاملًا الفطور؟', words: [w('much', 'كم / كثير', '/mʌtʃ/', 'adverb'), w('including', 'شاملًا / بما في ذلك', '/ɪnˈkluːdɪŋ/', 'preposition'), w('breakfast', 'فطور', '/ˈbrekfəst/', 'noun')], note: 'لاحظ: How much is it? للسؤال عن السعر، و much للأسماء غير المعدودة.' },
      { en: 'Breakfast is served from seven to ten in the morning.', ar: 'يُقدَّم الفطور من الساعة السابعة إلى العاشرة صباحًا.', words: [w('breakfast', 'فطور', '/ˈbrekfəst/', 'noun'), w('serve', 'يقدّم', '/sɜːrv/', 'verb'), w('morning', 'صباح', '/ˈmɔːrnɪŋ/', 'noun')], note: 'لاحظ المبني للمجهول is served: التركيز على الفطور لا على من يقدّمه.' },
      { en: 'Great, I will take it. Can I pay by card?', ar: 'رائع، سآخذها. هل أستطيع الدفع بالبطاقة؟', words: [w('great', 'رائع', '/ɡreɪt/', 'adjective'), w('take', 'يأخذ / يتناول', '/teɪk/', 'verb'), w('pay', 'يدفع', '/peɪ/', 'verb'), w('card', 'بطاقة', '/kɑːrd/', 'noun')], note: 'لاحظ: pay by card — حرف الجر by مع وسيلة الدفع، وبدون أداة تعريف قبل card.' },
    ],
  },
  {
    id: 'the-new-job', kind: 'story', titleEn: 'The New Job', titleAr: 'الوظيفة الجديدة', level: 'A2', minutes: 5,
    lines: [
      { en: 'Last month, Karim started a new job at a bank.', ar: 'في الشهر الماضي، بدأ كريم عملًا جديدًا في أحد البنوك.', words: [w('month', 'شهر', '/mʌnθ/', 'noun'), w('start', 'يبدأ', '/stɑːrt/', 'verb'), w('new', 'جديد', '/nuː/', 'adjective'), w('job', 'وظيفة / عمل', '/dʒɑːb/', 'noun'), w('bank', 'بنك / مصرف', '/bæŋk/', 'noun')], note: 'لاحظ: last month تعني «الشهر الماضي» وتأتي مع الماضي البسيط started.' },
      { en: 'Before that, he worked in a small shop for two years.', ar: 'قبل ذلك، عمل في محل صغير لمدة سنتين.', words: [w('before', 'قبل', '/bɪˈfɔːr/', 'preposition'), w('work', 'يعمل', '/wɜːrk/', 'verb'), w('small', 'صغير', '/smɔːl/', 'adjective'), w('shop', 'محل', '/ʃɑːp/', 'noun'), w('year', 'سنة / عام', '/jɪər/', 'noun')], note: 'لاحظ: for two years تدل على طول المدة، وتُستخدم for مع المدد الزمنية.' },
      { en: 'On his first day, he felt nervous but excited.', ar: 'في يومه الأول، شعر بالتوتر لكنه كان متحمسًا في الوقت نفسه.', words: [w('first', 'الأول', '/fɜːrst/', 'adjective'), w('feel', 'يشعر', '/fiːl/', 'verb'), w('nervous', 'متوتر', '/ˈnɜːrvəs/', 'adjective'), w('excited', 'متحمس', '/ɪkˈsaɪtɪd/', 'adjective')], note: 'لاحظ: felt هو ماضي feel الشاذ، و excited تصف شعور الشخص نفسه.' },
      { en: 'His manager showed him how to use the computer.', ar: 'أراه مديره كيفية استخدام الحاسوب.', words: [w('manager', 'مدير', '/ˈmænɪdʒər/', 'noun'), w('show', 'يُري / يوضّح', '/ʃoʊ/', 'verb'), w('use', 'يستخدم', '/juːz/', 'verb'), w('computer', 'حاسوب', '/kəmˈpjuːtər/', 'noun')], note: 'لاحظ البنية showed him how to use: «أراه كيف يستخدم» وتأتي how to قبل الفعل.' },
      { en: 'Now he helps customers and answers their questions.', ar: 'الآن يساعد العملاء ويجيب عن أسئلتهم.', words: [w('help', 'يساعد', '/help/', 'verb'), w('customer', 'عميل / زبون', '/ˈkʌstəmər/', 'noun'), w('answer', 'يجيب', '/ˈænsər/', 'verb'), w('question', 'سؤال', '/ˈkwestʃən/', 'noun')], note: 'لاحظ: حرف w في answer صامت، وتُنطق الكلمة /ˈænsər/ فقط.' },
      { en: 'He enjoys his job because the team is friendly.', ar: 'يستمتع بعمله لأن الفريق ودود.', words: [w('enjoy', 'يستمتع بـ', '/ɪnˈdʒɔɪ/', 'verb'), w('job', 'وظيفة / عمل', '/dʒɑːb/', 'noun'), w('because', 'لأن', '/bɪˈkɔːz/', 'conjunction'), w('team', 'فريق', '/tiːm/', 'noun'), w('friendly', 'ودود', '/ˈfrendli/', 'adjective')], note: 'لاحظ: enjoys تنتهي بـ s مع الفاعل المفرد، و because يقدّم السبب ويتبعه جملة كاملة.' },
    ],
  },
  {
    id: 'at-the-bank', kind: 'dialogue', titleEn: 'At the Bank', titleAr: 'في البنك', level: 'B1', situation: 'البنك', minutes: 5,
    lines: [
      { en: 'Good afternoon. I need to open a new account.', ar: 'مساء الخير. أحتاج إلى فتح حساب جديد.', words: [w('afternoon', 'بعد الظهر', '/ˌæftərˈnuːn/', 'noun'), w('need', 'يحتاج', '/niːd/', 'verb'), w('open', 'يفتح', '/ˈoʊpən/', 'verb'), w('new', 'جديد', '/nuː/', 'adjective'), w('account', 'حساب', '/əˈkaʊnt/', 'noun')], note: 'لاحظ: need to + فعل بمعنى «أحتاج إلى أن»، وتأتي to قبل الفعل open.' },
      { en: 'Of course. May I see your ID and passport?', ar: 'بالطبع. هل يمكنني رؤية بطاقة هويتك وجواز سفرك؟', words: [w('course', 'بالطبع (في of course)', '/kɔːrs/', 'noun'), w('see', 'يرى', '/siː/', 'verb'), w('passport', 'جواز سفر', '/ˈpæspɔːrt/', 'noun')], note: 'لاحظ: May I...? أسلوب رسمي مهذّب لطلب الإذن، أرقى من Can I في المواقف الرسمية.' },
      { en: 'I also have a problem with my card. It does not work.', ar: 'عندي أيضًا مشكلة في بطاقتي؛ فهي لا تعمل.', words: [w('also', 'أيضًا', '/ˈɔːlsoʊ/', 'adverb'), w('problem', 'مشكلة', '/ˈprɑːbləm/', 'noun'), w('card', 'بطاقة', '/kɑːrd/', 'noun'), w('work', 'يعمل / يشتغل', '/wɜːrk/', 'verb')], note: 'لاحظ النفي does not work: في المضارع البسيط ننفي بـ does not ويبقى الفعل مجردًا.' },
      { en: 'Let me check. The card was blocked for security reasons.', ar: 'دعني أتحقق. لقد حُظرت البطاقة لأسباب أمنية.', words: [w('check', 'يتحقق / يفحص', '/tʃek/', 'verb'), w('block', 'يحظر / يوقف', '/blɑːk/', 'verb'), w('security', 'أمن', '/sɪˈkjʊrəti/', 'noun'), w('reason', 'سبب', '/ˈriːzn/', 'noun')], note: 'لاحظ المبني للمجهول was blocked: المهم هو النتيجة، لا من قام بالحظر.' },
      { en: 'We will send a new card to your address within five days.', ar: 'سنرسل بطاقة جديدة إلى عنوانك خلال خمسة أيام.', words: [w('send', 'يرسل', '/send/', 'verb'), w('new', 'جديد', '/nuː/', 'adjective'), w('card', 'بطاقة', '/kɑːrd/', 'noun'), w('address', 'عنوان', '/əˈdres/', 'noun'), w('within', 'خلال / في غضون', '/wɪˈðɪn/', 'preposition')], note: 'لاحظ: within five days تعني «خلال خمسة أيام كحد أقصى»، وهي أدق من in في الوعود الرسمية.' },
      { en: 'Thank you. Is there a fee for the new card?', ar: 'شكرًا لك. هل توجد رسوم على البطاقة الجديدة؟', words: [w('thank', 'يشكر', '/θæŋk/', 'verb'), w('fee', 'رسم / أجر', '/fiː/', 'noun'), w('new', 'جديد', '/nuː/', 'adjective'), w('card', 'بطاقة', '/kɑːrd/', 'noun')], note: 'لاحظ: Is there...? للسؤال عن وجود شيء، و fee رسم يُدفع مقابل خدمة.' },
    ],
  },
  {
    id: 'the-old-house', kind: 'story', titleEn: 'The Old House', titleAr: 'البيت القديم', level: 'B1', minutes: 6,
    lines: [
      { en: 'The old house at the end of the street had stood empty for years.', ar: 'كان البيت القديم في نهاية الشارع قائمًا خاليًا منذ سنوات.', words: [w('old', 'مسنّ / قديم', '/oʊld/', 'adjective'), w('house', 'منزل', '/haʊs/', 'noun'), w('end', 'نهاية', '/end/', 'noun'), w('street', 'شارع', '/striːt/', 'noun'), w('stand', 'يقف / يبقى قائمًا', '/stænd/', 'verb'), w('empty', 'فارغ / خالٍ', '/ˈempti/', 'adjective')], note: 'لاحظ الماضي التام had stood: حالة استمرت قائمة حتى لحظة في الماضي.' },
      { en: 'Nobody knew who owned it, and the garden was full of wild flowers.', ar: 'لم يكن أحد يعرف من يملكه، وكانت الحديقة مليئة بالزهور البرية.', words: [w('own', 'يملك', '/oʊn/', 'verb'), w('garden', 'حديقة', '/ˈɡɑːrdn/', 'noun'), w('full', 'ممتلئ', '/fʊl/', 'adjective'), w('wild', 'برّي', '/waɪld/', 'adjective'), w('flower', 'زهرة', '/ˈflaʊər/', 'noun')], note: 'لاحظ: nobody تأخذ فعلًا مفردًا (knew)، و full of تركيب ثابت بمعنى «مليء بـ».' },
      { en: 'In my opinion, old houses have a special kind of beauty.', ar: 'في رأيي، للبيوت القديمة جمال من نوع خاص.', words: [w('opinion', 'رأي', '/əˈpɪnjən/', 'noun'), w('special', 'خاص / مميز', '/ˈspeʃl/', 'adjective'), w('kind', 'نوع', '/kaɪnd/', 'noun'), w('beauty', 'جمال', '/ˈbjuːti/', 'noun')], note: 'لاحظ: In my opinion عبارة افتتاحية لإبداء الرأي، و a kind of تعني «نوع من».' },
      { en: 'Last spring, a young family decided to buy and repair it.', ar: 'في الربيع الماضي، قررت عائلة شابة أن تشتريه وتصلحه.', words: [w('spring', 'الربيع', '/sprɪŋ/', 'noun'), w('young', 'شاب / صغير السن', '/jʌŋ/', 'adjective'), w('family', 'عائلة', '/ˈfæməli/', 'noun'), w('decide', 'يقرر', '/dɪˈsaɪd/', 'verb'), w('buy', 'يشتري', '/baɪ/', 'verb'), w('repair', 'يصلح', '/rɪˈpeər/', 'verb')], note: 'لاحظ: decided to buy — الفعل decide يتبعه to + فعل آخر عند التعبير عن قرار.' },
      { en: 'They painted the walls and fixed the broken windows.', ar: 'دهنوا الجدران وأصلحوا النوافذ المكسورة.', words: [w('paint', 'يدهن / يرسم', '/peɪnt/', 'verb'), w('wall', 'جدار / حائط', '/wɔːl/', 'noun'), w('fix', 'يصلح', '/fɪks/', 'verb'), w('broken', 'مكسور', '/ˈbroʊkən/', 'adjective'), w('window', 'نافذة', '/ˈwɪndoʊ/', 'noun')], note: 'لاحظ: broken صفة مشتقة من اسم المفعول وتأتي قبل الاسم: broken windows.' },
      { en: 'Now the house looks alive again, and the neighbours love it.', ar: 'الآن يبدو البيت نابضًا بالحياة من جديد، والجيران يحبونه.', words: [w('look', 'يبدو / ينظر', '/lʊk/', 'verb'), w('alive', 'حيّ / نابض بالحياة', '/əˈlaɪv/', 'adjective'), w('again', 'مجددًا', '/əˈɡen/', 'adverb'), w('neighbour', 'جار', '/ˈneɪbər/', 'noun'), w('love', 'يحب كثيرًا', '/lʌv/', 'verb')], note: 'لاحظ: looks alive — الفعل look هنا بمعنى «يبدو» وتتبعه صفة لا حال.' },
    ],
  },
]

export const MINIMAL_PAIRS: MinimalPair[] = [
  { a: 'park', b: 'bark', aAr: 'حديقة / يركن', bAr: 'ينبح / لحاء', focus: 'p / b', focusAr: 'صوت /p/ بهواء من الفم، و /b/ باهتزاز صوتي' },
  { a: 'pat', b: 'bat', aAr: 'يربّت', bAr: 'مضرب / خفاش', focus: 'p / b', focusAr: 'لا تنطق p مثل b في أول الكلمة' },
  { a: 'very', b: 'ferry', aAr: 'جدًا', bAr: 'عبّارة', focus: 'v / f', focusAr: 'في /v/ تلمس أسنانك العليا شفتك السفلى مع اهتزاز' },
  { a: 'van', b: 'fan', aAr: 'شاحنة صغيرة', bAr: 'مروحة / معجب', focus: 'v / f', focusAr: 'الفرق الوحيد هو اهتزاز الحبلين الصوتيين' },
  { a: 'think', b: 'sink', aAr: 'يفكر', bAr: 'حوض / يغرق', focus: 'th / s', focusAr: 'في /θ/ يخرج طرف اللسان بين الأسنان' },
  { a: 'three', b: 'tree', aAr: 'ثلاثة', bAr: 'شجرة', focus: 'th / t', focusAr: 'لا تنطق three مثل tree' },
  { a: 'ship', b: 'sheep', aAr: 'سفينة', bAr: 'خروف', focus: 'short / long vowel', focusAr: '/ɪ/ قصيرة في ship و /iː/ طويلة في sheep' },
  { a: 'live', b: 'leave', aAr: 'يعيش', bAr: 'يغادر', focus: 'short / long vowel', focusAr: 'طول الصوت المتحرك يغيّر المعنى تمامًا' },
  { a: 'cheap', b: 'sheep', aAr: 'رخيص', bAr: 'خروف', focus: 'ch / sh', focusAr: 'صوت /tʃ/ في cheap قصير وحادّ بانفجار هوائي، و /ʃ/ في sheep ناعم وممتدّ' },
  { a: 'bad', b: 'bed', aAr: 'سيئ', bAr: 'سرير', focus: 'æ / e', focusAr: 'في /æ/ ينفتح الفم أكثر وينزل الفكّ، بينما /e/ أقصر وأعلى' },
  { a: 'full', b: 'fool', aAr: 'ممتلئ', bAr: 'أحمق', focus: 'ʊ / uː', focusAr: '/ʊ/ قصيرة ومرتخية في full، و /uː/ طويلة ومشدودة في fool' },
  { a: 'day', b: 'they', aAr: 'يوم', bAr: 'هم', focus: 'd / ð', focusAr: 'في /ð/ يخرج طرف اللسان بين الأسنان مع اهتزاز، و /d/ خلف الأسنان العليا بلا لسان ظاهر' },
]

export const ALL_WORDS: WordEntry[] = Array.from(
  new Map(STORIES.flatMap(s => s.lines.flatMap(l => l.words)).map(x => [x.en.toLowerCase(), x])).values(),
)
