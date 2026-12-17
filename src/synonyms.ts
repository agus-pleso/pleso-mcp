/**
 * Plain-language phrases people (and assistants) use for each Pleso taxonomy code,
 * keyed by the code's last segment ("issue.personal.anxiety_fear" → "anxiety_fear").
 *
 * English first, then Ukrainian, Russian (many clients in the UA region write in it),
 * Polish and Romanian. Phrases are matched after `normalize()`, which lower-cases and
 * strips diacritics, so "lęk" and "lek" are the same phrase here.
 *
 * A phrase may appear under several codes on purpose: regions publish different
 * lists (the English site has "mood_disorders", the others have "depression"), and
 * only the codes a region actually offers are ever considered.
 */
export const SYNONYMS: Record<string, string[]> = {
  // ----------------------------------------------------------------- individual concerns
  anxiety_fear: [
    'anxiety', 'anxious', 'worry', 'worries', 'worrying', 'fear', 'nervous', 'overthinking', 'gad',
    'тривога', 'тривожність', 'тривожний', 'страх', 'хвилювання', 'неспокій',
    'тревога', 'тревожность', 'беспокойство',
    'lęk', 'lęki', 'niepokój', 'strach', 'stany lękowe', 'nerwica',
    'anxietate', 'frică', 'teamă', 'neliniște', 'îngrijorare',
  ],
  mood_disorders: ['depression', 'depressed', 'depressive', 'bipolar', 'low mood', 'sadness', 'seasonal affective', 'sad'],
  depression: [
    'depression', 'depressed', 'depressive', 'low mood', 'sadness',
    'депресія', 'депресивний', 'пригнічений настрій', 'смуток',
    'депрессия', 'подавленность', 'грусть',
    'depresja', 'obniżony nastrój', 'smutek',
    'depresie', 'depresia', 'tristețe',
  ],
  apathy: [
    'apathy', 'no energy', 'unmotivated', 'numb', 'emptiness',
    'апатія', 'пригніченість', 'немає сил', 'порожнеча',
    'апатия', 'нет сил', 'пустота',
    'apatia', 'przygnębienie', 'brak energii', 'pustka',
    'apatie', 'lipsă de energie',
  ],
  stress_related_disorders: ['ptsd', 'post-traumatic', 'post traumatic', 'acute stress', 'flashbacks', 'cptsd'],
  ptsd: [
    'ptsd', 'post-traumatic', 'post traumatic', 'flashbacks', 'cptsd',
    'птср', 'посттравматичний', 'флешбеки', 'посттравматический',
    'zespół stresu pourazowego', 'stres pourazowy',
    'stres post-traumatic', 'stres posttraumatic',
  ],
  stress_reaction: [
    'acute stress', 'shock', 'гостра реакція на стрес', 'шок', 'острая реакция на стресс',
    'ostra reakcja na stres', 'szok', 'stres acut', 'șoc',
  ],
  traumatic_events: [
    'trauma', 'childhood trauma', 'past trauma', 'traumatic', 'childhood',
    'травма', 'дитяча травма', 'травматичний досвід', 'детская травма',
    'trauma z dzieciństwa', 'traumatyczne', 'dzieciństwo',
    'traumă', 'trauma din copilărie', 'copilărie',
  ],
  work_life_balance: ['burnout', 'burn out', 'burned out', 'exhaustion', 'exhausted', 'overwork', 'work-life', 'work life balance'],
  emotional_burnout: [
    'burnout', 'burn out', 'burned out', 'exhaustion', 'exhausted', 'overwork',
    'вигорання', 'емоційне вигорання', 'виснаження', 'перевтома',
    'выгорание', 'истощение', 'переутомление',
    'wypalenie', 'wypalenie zawodowe', 'wyczerpanie', 'przemęczenie',
    'epuizare', 'burnout', 'surmenaj', 'oboseală cronică',
  ],
  motivation: [
    'motivation', 'unmotivated', 'no motivation',
    'мотивація', 'втрата мотивації', 'немає мотивації', 'мотивация', 'нет мотивации',
    'motywacja', 'brak motywacji', 'motivație', 'lipsă de motivație',
  ],
  stress: [
    'stress', 'stressed', 'pressure', 'tension',
    'стрес', 'напруга', 'стресс', 'напряжение',
    'stres', 'napięcie', 'presja', 'tensiune', 'presiune',
  ],
  relationships_partner: [
    'relationship', 'relationships', 'partner', 'boyfriend', 'girlfriend', 'husband', 'wife', 'marriage', 'romantic',
    'стосунки', 'відносини', 'партнер', 'чоловік', 'дружина', 'шлюб', 'кохання',
    'отношения', 'муж', 'жена', 'брак',
    'związek', 'związki', 'relacja', 'relacje', 'partnerka', 'mąż', 'żona', 'małżeństwo',
    'relație', 'relații', 'soț', 'soție', 'căsnicie', 'cuplu',
  ],
  partner_search: [
    'dating', 'single', 'finding a partner', 'looking for love',
    'пошук партнера', 'знайомства', 'поиск партнера', 'знакомства',
    'szukanie partnera', 'randki', 'căutarea unui partener', 'întâlniri',
  ],
  loss_grief: [
    'grief', 'grieving', 'bereavement', 'loss', 'death', 'mourning', 'lost someone',
    'втрата', 'горе', 'горювання', 'смерть', 'втрата близької людини', 'жалоба',
    'утрата', 'потеря', 'горевание', 'потеря близкого',
    'żałoba', 'strata', 'utrata', 'śmierć', 'strata bliskiej osoby',
    'doliu', 'pierdere', 'moarte', 'pierderea cuiva drag',
  ],
  self_esteem: [
    'self-esteem', 'self esteem', 'confidence', 'self-worth', 'self worth', 'insecurity', 'insecure',
    'imposter syndrome', 'impostor syndrome', 'imposter', 'impostor',
    'самооцінка', 'невпевненість', 'синдром самозванця', 'самооценка', 'неуверенность',
    'samoocena', 'niska samoocena', 'brak pewności siebie', 'syndrom oszusta',
    'stimă de sine', 'încredere în sine', 'nesiguranță', 'sindromul impostorului',
  ],
  perfectionism: ['perfectionism', 'perfectionist', 'imposter syndrome', 'impostor syndrome'],
  sleep: [
    'insomnia', 'sleep', 'nightmares', "can't sleep",
    'сон', 'безсоння', 'проблеми зі сном', 'бессонница',
    'sen', 'bezsenność', 'problemy ze snem', 'koszmary',
    'somn', 'insomnie', 'coșmaruri',
  ],
  addiction: [
    'alcohol', 'drinking', 'drugs', 'smoking', 'substance', 'addiction', 'addicted',
    'залежність', 'алкоголь', 'наркотики', 'зависимость',
    'uzależnienie', 'uzależnienia', 'alkohol', 'narkotyki',
    'dependență', 'alcool', 'droguri',
  ],
  addiction_gaming: [
    'gambling', 'gaming', 'porn', 'pornography', 'behavioral addiction', 'behavioural addiction',
    'gaming addiction', 'game addiction', 'video game addiction', 'gambling addiction', 'porn addiction', 'internet addiction',
    'phone addiction', 'social media addiction', 'ігрова залежність', 'игровая зависимость',
    'hazard', 'gry komputerowe', 'uzależnienie od gier', 'jocuri de noroc', 'dependență de jocuri',
  ],
  addiction_family: ['alcoholic parent', 'addicted partner', 'family addiction'],
  behavioural_disorders: ['eating disorder', 'anorexia', 'bulimia', 'binge eating', 'self-harm', 'self harm', 'tourette'],
  eating_disorders: [
    'eating disorder', 'anorexia', 'bulimia', 'binge eating', 'overeating',
    'рхп', 'розлад харчової поведінки', 'анорексія', 'булімія', 'переїдання',
    'рпп', 'анорексия', 'булимия', 'переедание',
    'zaburzenia odżywiania', 'anoreksja', 'bulimia', 'objadanie się',
    'tulburări de alimentație', 'anorexie', 'bulimie',
  ],
  selfharm: [
    'self-harm', 'self harm', 'cutting',
    'селфхарм', 'самоушкодження', 'самоповреждение',
    'samookaleczanie', 'autoagresja', 'autoagresiune', 'automutilare',
  ],
  neurodiversity: ['autism', 'autistic', 'asd', 'asperger', 'neurodivergent'],
  adhd: ['adhd', 'attention deficit', 'hyperactivity'],
  divorce: [
    'breakup', 'break-up', 'break up', 'divorce', 'separation', 'separated',
    'розлучення', 'розставання', 'розрив', 'развод', 'расставание', 'разрыв',
    'rozwód', 'rozstanie', 'separacja', 'divorț', 'despărțire', 'separare',
  ],
  emigration: [
    'immigration', 'emigration', 'moving abroad', 'expat', 'migrant',
    'еміграція', 'переїзд', 'біженець', 'эмиграция', 'переезд', 'беженец',
    'emigracja', 'przeprowadzka', 'uchodźca', 'emigrație', 'mutare', 'refugiat',
  ],
  adaptation: [
    'adapting', 'adjusting', 'new country', 'relocation', 'relocating', 'life change',
    'адаптація', 'нова країна', 'адаптация', 'новая страна',
    'adaptacja', 'nowy kraj', 'adaptare', 'țară nouă',
  ],
  loneliness: [
    'lonely', 'loneliness', 'isolation', 'isolated', 'no friends',
    'самотність', 'самотній', 'одиночество', 'одинокий',
    'samotność', 'samotny', 'izolacja', 'singurătate', 'singur', 'izolare',
  ],
  anger: [
    'anger', 'angry', 'rage', 'irritability', 'temper',
    'гнів', 'агресія', 'дратівливість', 'злість', 'гнев', 'агрессия', 'раздражительность', 'злость',
    'gniew', 'złość', 'agresja', 'drażliwość', 'furie', 'agresivitate', 'iritabilitate',
  ],
  panic_attacks: [
    'panic', 'panic attack', 'panic attacks',
    'панічні атаки', 'панічна атака', 'паніка', 'панические атаки', 'паника',
    'ataki paniki', 'atak paniki', 'panika', 'atacuri de panică', 'atac de panică', 'panică',
  ],
  phobias: [
    'phobia', 'phobias', 'fear of flying', 'social phobia',
    'фобія', 'фобії', 'фобия', 'фобии', 'fobia', 'fobie',
  ],
  obsessive_compulsive_disorder: [
    'ocd', 'obsessive', 'compulsive', 'intrusive thoughts',
    'окр', 'нав\'язливі думки', 'навязчивые мысли',
    'natręctwa', 'myśli natrętne', 'nerwica natręctw', 'toc', 'gânduri obsesive',
  ],
  procrastination: [
    'procrastination', 'procrastinate', 'putting things off',
    'прокрастинація', 'відкладання', 'прокрастинация', 'prokrastynacja', 'odkładanie', 'procrastinare', 'amânare',
  ],
  guilt_shame: [
    'guilt', 'shame', 'ashamed', 'guilty',
    'провина', 'сором', 'почуття провини', 'вина', 'стыд', 'чувство вины',
    'wina', 'wstyd', 'poczucie winy', 'vinovăție', 'rușine',
  ],
  codependency: [
    'codependency', 'codependent', 'co-dependency',
    'співзалежність', 'созависимость', 'współzależność', 'codependență',
  ],
  personal_boundaries: [
    'boundaries', 'people pleasing', 'people-pleasing', "can't say no",
    'особисті межі', 'кордони', 'межі', 'личные границы', 'границы',
    'granice', 'stawianie granic', 'limite personale', 'limite',
  ],
  communication: [
    'conflict', 'arguments', 'communication',
    'комунікація', 'спілкування', 'конфлікти', 'сварки', 'общение', 'конфликты', 'ссоры',
    'komunikacja', 'konflikty', 'kłótnie', 'comunicare', 'conflicte', 'certuri',
  ],
  parenting_pregnancy: [
    'pregnancy', 'pregnant', 'postpartum', 'postnatal', 'parenting', 'new parent', 'baby', 'motherhood', 'fatherhood',
    'вагітність', 'батьківство', 'материнство', 'післяпологова депресія', 'діти',
    'беременность', 'родительство', 'послеродовая депрессия',
    'ciąża', 'rodzicielstwo', 'macierzyństwo', 'depresja poporodowa',
    'sarcină', 'părinți', 'maternitate', 'depresie postnatală',
  ],
  child_loss: [
    'miscarriage', 'abortion', 'stillbirth', 'child loss', 'lost a child',
    'викидень', 'аборт', 'втрата дитини', 'выкидыш', 'потеря ребенка',
    'poronienie', 'aborcja', 'utrata dziecka', 'avort', 'pierderea unei sarcini', 'pierderea copilului',
  ],
  involuntary_childlessness: ['infertility', 'ivf', 'childlessness', "can't have children"],
  intimate_life: [
    'sex', 'sexual', 'intimacy', 'libido',
    'секс', 'інтимне життя', 'інтимність', 'лібідо', 'интимная жизнь', 'либидо',
    'seks', 'życie intymne', 'intymność', 'viață intimă', 'intimitate',
  ],
  gender_identity: [
    'transgender', 'trans', 'non-binary', 'nonbinary', 'gender identity', 'gender dysphoria',
    'гендерна ідентичність', 'трансгендер', 'гендерная идентичность',
    'tożsamość płciowa', 'transpłciowość', 'identitate de gen',
  ],
  career_development_management: ['career', 'work problems', 'job', 'leadership'],
  career_development: [
    'career', 'career growth', 'кар\'єра', 'кар\'єрний розвиток', 'карьера', 'kariera', 'rozwój kariery', 'carieră', 'dezvoltare profesională',
  ],
  career_uncertainty: [
    'career change', 'career uncertainty', 'what to do with my career',
    'зміна професії', 'кар\'єрна невизначеність', 'смена профессии', 'zmiana zawodu', 'niepewność kariery', 'schimbare de carieră',
  ],
  career_management: [
    'leadership', 'managing a team', 'manager', 'лідерство', 'керування командою', 'лидерство', 'przywództwo', 'zarządzanie zespołem', 'leadership', 'management',
  ],
  career_communication: [
    'colleagues', 'coworkers', 'workplace conflict', 'колеги', 'конфлікт на роботі', 'коллеги', 'współpracownicy', 'konflikt w pracy', 'colegi', 'conflict la muncă',
  ],
  career_adaptation: ['new job', 'нова робота', 'новая работа', 'nowa praca', 'loc de muncă nou'],
  career_skills: ['public speaking', 'presentation', 'stage fright', 'interview'],
  public_speaking: [
    'public speaking', 'stage fright', 'presentation',
    'публічні виступи', 'страх виступів', 'публичные выступления', 'wystąpienia publiczne', 'trema', 'vorbit în public',
  ],
  dismissal_and_job_search: [
    'job loss', 'lost my job', 'fired', 'laid off', 'layoff', 'unemployed', 'unemployment', 'job search',
    'звільнення', 'втрата роботи', 'пошук роботи', 'безробіття', 'увольнение', 'потеря работы', 'поиск работы',
    'zwolnienie', 'utrata pracy', 'szukanie pracy', 'bezrobocie', 'concediere', 'șomaj', 'căutarea unui loc de muncă',
  ],
  finances: [
    'money', 'debt', 'financial', 'finances',
    'гроші', 'борги', 'фінанси', 'деньги', 'долги', 'финансы', 'pieniądze', 'długi', 'finanse', 'bani', 'datorii', 'finanțe',
  ],
  psychosomatics: [
    'psychosomatic', 'somatic', 'chronic pain', 'body symptoms',
    'психосоматика', 'хронічний біль', 'хроническая боль', 'psychosomatyka', 'ból przewlekły', 'psihosomatică', 'durere cronică',
  ],
  serious_diseases: [
    'cancer', 'oncology', 'chronic illness', 'serious illness', 'diagnosis',
    'рак', 'онкологія', 'тяжка хвороба', 'онкология', 'тяжелая болезнь',
    'nowotwór', 'onkologia', 'ciężka choroba', 'choroba przewlekła', 'cancer', 'oncologie', 'boală gravă',
  ],
  life_meaning: [
    'meaning', 'purpose', 'existential', 'meaningless', 'loss of meaning', 'lost meaning', 'no meaning', 'lost purpose', 'loss of purpose',
    'сенс життя', 'втрата сенсу', 'смысл жизни', 'потеря смысла', 'sens życia', 'brak sensu', 'sensul vieții',
  ],
  self_reflection: [
    'personal growth', 'self-development', 'self development', 'self-discovery', 'self discovery', 'self-awareness',
    'саморозвиток', 'самопізнання', 'саморазвитие', 'самопознание', 'rozwój osobisty', 'samopoznanie', 'dezvoltare personală', 'autocunoaștere',
  ],
  emotional_confusion: [
    'overwhelmed', 'emotional turmoil', 'confused', 'mixed feelings',
    'емоції', 'не розумію своїх емоцій', 'эмоции', 'emocje', 'trudne emocje', 'emoții',
  ],
  age_crisis: [
    'midlife crisis', 'mid-life', 'quarter-life', 'age crisis', 'ageing', 'aging',
    'криза середнього віку', 'вікова криза', 'кризис среднего возраста', 'kryzys wieku średniego', 'criza vârstei mijlocii',
  ],
  trust: ['trust', 'trust issues', 'довіра', 'недовіра', 'доверие', 'zaufanie', 'brak zaufania', 'încredere'],
  jealousy: ['jealousy', 'jealous'],
  betrayal: [
    'infidelity', 'cheating', 'cheated', 'affair', 'betrayal', 'betrayed',
    'зрада', 'невірність', 'измена', 'предательство', 'zdrada', 'niewierność', 'infidelitate', 'trădare', 'înșelat',
  ],
  abuse: [
    'abuse', 'violence', 'assault', 'rape', 'sexual abuse', 'domestic abuse',
    'насильство', 'насилля', 'зґвалтування', 'насилие', 'изнасилование',
    'przemoc', 'gwałt', 'molestowanie', 'abuz', 'violență', 'viol',
  ],
  relationships_abuse: [
    'abusive relationship', 'domestic violence', 'toxic relationship', 'narcissist', 'narcissistic', 'gaslighting',
    'аб\'юз', 'абюз', 'токсичні стосунки', 'домашнє насильство', 'нарцис', 'газлайтинг',
    'абьюз', 'токсичные отношения', 'домашнее насилие', 'нарцисс',
    'toksyczny związek', 'przemoc domowa', 'narcyz', 'relație toxică', 'violență domestică', 'narcisist',
  ],
  bullying: [
    'bullying', 'bullied', 'harassment', 'mobbing',
    'булінг', 'цькування', 'травля', 'буллинг', 'mobbing', 'nękanie', 'hărțuire',
  ],
  stalking: ['stalking', 'stalker', 'сталкінг', 'переслідування', 'сталкинг', 'преследование', 'urmărire'],
  memory_concentration: [
    'focus', 'concentration', 'memory', 'brain fog',
    'концентрація', 'пам\'ять', 'увага', 'концентрация', 'память', 'внимание', 'koncentracja', 'pamięć', 'uwaga', 'concentrare', 'memorie',
  ],
  learning_difficulties: ['dyslexia', 'learning difficulties', 'learning disability'],
  personality_disorders: ['bpd', 'borderline', 'personality disorder', 'npd'],
  paranoia: ['paranoia', 'paranoid'],
  race_culture: ['racism', 'race', 'cultural identity', 'ethnicity', 'discrimination'],
  faith_spirituality: ['religion', 'religious', 'faith', 'spiritual', 'spirituality'],
  relationships_family: [
    'family', 'parents', 'mother', 'father', 'siblings', 'in-laws', 'children',
    'родина', 'сім\'я', 'батьки', 'мама', 'тато', 'семья', 'родители', 'отец',
    'rodzina', 'rodzice', 'matka', 'ojciec', 'teściowie', 'familie', 'părinți', 'mamă', 'tată',
  ],
  war_occupation: [
    'loved one at war', 'partner at the front', 'family under occupation',
    'близькі на війні', 'чоловік на фронті', 'окупація', 'близкие на войне', 'оккупация',
  ],
  career_ethical_dilemmas: ['ethical dilemma', 'ethics at work', 'етична дилема', 'dylemat etyczny', 'dilemă etică'],

  // ----------------------------------------------------------------- couple concerns (issue.pair.*)
  // `trust`, `betrayal`, `communication`, `codependency`, `divorce`, `intimate_life` and
  // `personal_boundaries` share their suffix with the individual codes above.
  brink_divorce: [
    'on the brink', 'considering divorce', 'thinking about divorce', 'save our marriage', 'save the relationship',
    'на межі розлучення', 'зберегти шлюб', 'на грани развода', 'сохранить брак',
    'na progu rozwodu', 'ratować małżeństwo', 'uratować związek',
  ],
  conflict: [
    'fighting', 'fights', 'arguments', 'arguing', 'conflict', 'conflicts', 'misunderstanding', 'jealousy', 'jealous',
    'сварки', 'конфлікти', 'непорозуміння', 'ревнощі', 'ссоры', 'конфликты', 'ревность',
    'kłótnie', 'konflikty', 'nieporozumienia', 'zazdrość',
  ],
  long_distance: ['long distance', 'long-distance', 'стосунки на відстані', 'отношения на расстоянии', 'związek na odległość'],
  child_lose: [
    'miscarriage', 'child loss', 'lost a child', 'викидень', 'втрата дитини', 'выкидыш', 'потеря ребенка', 'poronienie', 'utrata dziecka',
  ],
  parenting: ['parenting', 'children', 'raising kids', 'батьківство', 'виховання дітей', 'воспитание детей', 'rodzicielstwo', 'wychowanie dzieci'],
  pregnancy: ['pregnancy', 'pregnant', 'expecting', 'вагітність', 'беременность', 'ciąża'],

  // ----------------------------------------------------------------- methods
  cbt: [
    'cbt', 'cognitive behavioral', 'cognitive behavioural', 'кпт', 'когнітивно-поведінкова', 'когнитивно-поведенческая',
    'terapia poznawczo-behawioralna', 'poznawczo-behawioralna', 'tcc', 'cognitiv-comportamentală',
  ],
  behavioural_therapy: ['dbt', 'dialectical'],
  emdr: ['emdr'],
  trauma_therapy: ['trauma therapy', 'trauma-focused', 'травматерапія', 'травматерапия', 'psychotraumatologia', 'terapia traumei'],
  ifs: ['ifs', 'internal family systems', 'parts work'],
  systemic_therapy: ['family therapy', 'systemic', 'системна терапія', 'сімейна терапія', 'системная терапия', 'terapia systemowa', 'terapia rodzinna', 'terapie sistemică'],
  psychoanalysis: ['psychoanalysis', 'psychoanalytic', 'analyst', 'психоаналіз', 'психоанализ', 'psychoanaliza', 'psihanaliză'],
  psychodynamics: ['psychodynamic', 'психодинамічна', 'психодинамическая', 'psychodynamiczna', 'psihodinamică'],
  person_centered_therapy: ['person-centred', 'person-centered', 'humanistic', 'rogerian', 'клієнт-центрована', 'клиент-центрированная'],
  gestalt_therapy: ['gestalt', 'гештальт', 'geștalt'],
  guided_imagery: ['symboldrama', 'guided imagery', 'katathym', 'символдрама', 'simboldramă'],
  existential_therapy: ['existential', 'logotherapy', 'логотерапія', 'екзистенційна', 'логотерапия', 'logoterapia', 'logoterapie'],
  art_therapy: ['art therapy', 'арт-терапія', 'арт-терапия', 'arteterapia', 'art-terapie'],
  schema_therapy: ['schema therapy', 'schema'],
  sexology: ['sex therapy', 'sexology', 'psychosexual'],
  ppt: ['positive psychotherapy', 'позитивна психотерапія', 'позитивная психотерапия'],
  transactional_analysis: ['transactional analysis', 'транзактний аналіз', 'транзактный анализ', 'analiza transakcyjna'],
  mindfulness: ['mindfulness', 'meditation'],
  coaching: ['coaching', 'coach'],

  // ----------------------------------------------------------------- client groups
  lgbt: ['lgbt', 'lgbtq', 'lgbtq+', 'gay', 'lesbian', 'bisexual', 'queer', 'trans', 'лгбт', 'лгбт+'],
  relationships_lgbt: ['lgbt', 'lgbtq', 'gay', 'lesbian', 'same-sex', 'queer', 'лгбт'],
  veterans: [
    'veteran', 'veterans', 'military', 'soldier', 'service member',
    'ветеран', 'військовий', 'учасник бойових дій', 'военный', 'żołnierz', 'weteran', 'militar',
  ],
  war: ['war', 'veteran partner', 'війна', 'война', 'wojna'],
  war_persecution_displacement: ['war', 'refugee', 'displaced', 'persecution'],
  immigrants_expats: ['expat', 'expats', 'immigrant', 'immigrants', 'migrant'],
  students_young_adults: ['student', 'students', 'young adult', 'university', 'college'],
  elderly: ['older adult', 'senior', 'elderly', 'retired', 'літні люди', 'пожилые', 'osoby starsze', 'vârstnici'],
  pregnant_women_mothers: ['pregnant', 'new mother', 'new parent', 'expecting', 'вагітні', 'беременные', 'kobiety w ciąży', 'însărcinate'],
  parents_caregivers: ['parent', 'caregiver', 'carer'],
  disabilities: ['disability', 'disabled', 'інвалідність', 'инвалидность', 'niepełnosprawność', 'dizabilitate'],
  psychiatric_diseases: ['psychiatric diagnosis', 'mental illness', 'психіатричний діагноз', 'психиатрический диагноз', 'choroba psychiczna', 'boală mintală'],
  suicidal_thoughts: [
    'suicidal', 'suicide', 'self-harm', 'self harm',
    'суїцидальні думки', 'суицидальные мысли', 'myśli samobójcze', 'gânduri sinucigașe',
  ],
};

/**
 * English names for codes the English site does not publish (so pleso.me gives us only
 * a local-language label), plus clearer names for labels that read badly out of context.
 */
export const ENGLISH_LABELS: Record<string, string> = {
  'issue.personal.depression': 'Depression',
  'issue.personal.emotional_burnout': 'Emotional Burnout',
  'issue.personal.motivation': 'Loss of Motivation',
  'issue.personal.ptsd': 'PTSD',
  'issue.personal.stress_reaction': 'Acute Stress Reaction',
  'issue.personal.eating_disorders': 'Eating Disorders',
  'issue.personal.selfharm': 'Self-Harm',
  'issue.personal.public_speaking': 'Fear of Public Speaking',
  'issue.personal.career_adaptation': 'Settling Into a New Job',
  'issue.personal.career_communication': 'Communication at Work',
  'issue.personal.career_development': 'Career Development',
  'issue.personal.career_management': 'Leadership and Team Management',
  'issue.personal.career_uncertainty': 'Career Uncertainty',
  'issue.personal.war_occupation': 'A Loved One in a War Zone or Under Occupation',
  'issue.pair.betrayal': 'Infidelity and Betrayal',
  'issue.pair.brink_divorce': 'Couple on the Brink of Divorce',
  'issue.pair.child_lose': 'Pregnancy Loss or Loss of a Child',
  'issue.pair.codependency': 'Codependency',
  'issue.pair.communication': 'Communication Problems',
  'issue.pair.conflict': 'Conflicts, Misunderstandings, Lack of Compromise',
  'issue.pair.divorce': 'Divorce',
  'issue.pair.intimate_life': 'Problems in Intimate Life',
  'issue.pair.long_distance': 'Long-Distance Relationship',
  'issue.pair.parenting': 'Parenting',
  'issue.pair.personal_boundaries': 'Personal Boundaries',
  'issue.pair.pregnancy': 'Pregnancy',
  'issue.pair.trust': 'Trust Issues',
  'modality.personal.guided_imagery': 'Guided Affective Imagery (Symboldrama)',
  'group.pair.relationships_lgbt': 'LGBTQ+ Couples',
  'group.pair.war': 'A Partner Who Served in Combat',
};

/** Labels that pleso.me phrases as an intake question; shown as a client group instead. */
export const LABEL_OVERRIDES: Record<string, string> = {
  'group.personal.suicidal_thoughts': 'People with Suicidal Thoughts or Self-Harm',
};

/** The same fix for the regions' own wording of that label. */
export const LOCAL_LABEL_OVERRIDES: Record<string, Record<string, string>> = {
  ua: { 'group.personal.suicidal_thoughts': 'Люди із суїцидальними думками' },
  pl: { 'group.personal.suicidal_thoughts': 'Osoby z myślami samobójczymi' },
  ro: { 'group.personal.suicidal_thoughts': 'Persoane cu gânduri sinucigașe' },
};

/**
 * When one term matches both a specific code and a broader one, keep the specific one.
 * Key and values are code suffixes: "burnout" in Ukraine means `emotional_burnout`, not also `work_life_balance`.
 */
export const SUPERSEDES: Record<string, string[]> = {
  emotional_burnout: ['work_life_balance', 'apathy'],
  depression: ['apathy', 'mood_disorders'],
  ptsd: ['stress_reaction', 'traumatic_events'],
  eating_disorders: ['behavioural_disorders'],
  selfharm: ['behavioural_disorders'],
  addiction_gaming: ['addiction'],
  brink_divorce: ['divorce'],
};

/** Words that signal possible risk to life. Matched on the normalised term (lower case, no diacritics). */
export const RISK_PATTERNS: RegExp[] = [
  /suicid/, /kill (my|him|her|them)sel/, /end (it all|my life)/, /self[- ]?harm/, /want to die/, /overdose/,
  /суицид/, /суіцид/, /самогуб/, /самоуби/, /покінчити/, /покончить/, /не хочу жити/, /не хочу жить/, /селфхарм/, /самоушкодж/, /самоповрежд/,
  /samoboj/, /samookalecz/, /odebrac sobie zycie/, /nie chce zyc/,
  /sinuci/, /automutilare/, /nu mai vreau sa traiesc/,
  /^(in )?(a )?crisis$/, /^криза$/, /^кризис$/, /^kryzys$/, /^criza$/, /^emergency$/,
];

/** Words that say the client is under 18. Pleso is a service for adults. */
export const MINOR_PATTERNS: RegExp[] = [
  /\bteen/, /\bchild(ren)?\b/, /\bkids?\b/, /\bminor/, /adolescen/, /under 18/, /\b1[0-7][- ]year[- ]old/, /school ?(boy|girl|child)/,
  /підліт/, /дитин/, /дитяч/, /подрост/, /ребен/, /ребён/, /детск/,
  /nastolat/, /dzieck/, /dzieci\b/, /mlodziez/, /copil/, /copii/, /minor/,
];
