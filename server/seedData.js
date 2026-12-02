/* بيانات البداية — تُستخدم في seed وفي إعادة تعيين البيانات التجريبية.
   الحسابات كلمة مرورها الافتراضية 123456 ويمكن تغييرها من الإعدادات. */

const DEMO_PASSWORD = process.env.SEED_PASSWORD || '123456';

const ENTITIES = [
  { id: 'dawa', name: 'الإدارة المركزية للدعوة والإعلام الديني', short: 'الدعوة والإعلام الديني', icon: 'mosque', tone: 'emerald' },
  { id: 'culture', name: 'الإدارة المركزية للثقافة الإسلامية', short: 'الثقافة الإسلامية', icon: 'book', tone: 'gold' },
  { id: 'committee', name: 'الإدارة المركزية للجنة العليا للدعوة', short: 'اللجنة العليا للدعوة', icon: 'users', tone: 'teal' },
  { id: 'council', name: 'الإدارة العامة لشئون مجلس المجمع ولجانه', short: 'مجلس المجمع ولجانه', icon: 'building', tone: 'indigo' },
  { id: 'library', name: 'الإدارة المركزية لمكتبة الأزهر الشريف', short: 'مكتبة الأزهر الشريف', icon: 'library', tone: 'emerald' },
  { id: 'astronomy', name: 'مركز الأزهر العالمي للفلك الشرعي وعلوم الفضاء', short: 'الفلك الشرعي وعلوم الفضاء', icon: 'star', tone: 'gold' },
  { id: 'research', name: 'الإدارة المركزية للبحوث الإسلامية', short: 'البحوث الإسلامية', icon: 'search', tone: 'teal' },
  { id: 'secretary-office', name: 'الإدارة العامة لمكتب الأمين العام', short: 'مكتب الأمين العام', icon: 'briefcase', tone: 'indigo' },
  { id: 'media-center', name: 'أعمال خاصة بالمركز الإعلامي', short: 'المركز الإعلامي', icon: 'aperture', tone: 'plum' },
  { id: 'conferences', name: 'مؤتمرات وتغطيات خارجية', short: 'مؤتمرات وتغطيات خارجية', icon: 'globe', tone: 'blue' }
];

const USERS = [
  { username: 'ameen', name: 'فضيلة الأمين العام ا.د محمد عبدالدايم الجندي', role: 'secretary', specialty: null, title: 'الأمين العام لمجمع البحوث الإسلامية' },
  { username: 'director', name: 'مدير المركز الإعلامي ا.د محمد ورداني', role: 'director', specialty: null, title: 'مدير المركز الإعلامي' },
  { username: 'tech', name: 'مشرف التقنية عبدالسلام سرحان', role: 'supervisor', specialty: null, title: 'مشرف التقنية' },
  { username: 'tarek', name: 'طارق الأشهب', role: 'member', specialty: 'design', title: 'عضو المركز الإعلامي' },
  { username: 'khaled', name: 'خالد عبادة', role: 'member', specialty: 'editor', title: 'عضو المركز الإعلامي' },
  { username: 'abdel-salam-member', name: 'عبدالسلام سرحان', role: 'member', specialty: 'montage', title: 'عضو المركز الإعلامي' },
  { username: 'mahmoud', name: 'محمود جمال', role: 'member', specialty: 'translation', title: 'عضو المركز الإعلامي' },
  { username: 'ahmed', name: 'أحمد أبوزيد', role: 'member', specialty: 'dev', title: 'عضو المركز الإعلامي' },
  { username: 'kholoud', name: 'خلود مختار', role: 'member', specialty: 'montage', title: 'عضو المركز الإعلامي' }
];

const TASKS = [
  { title: 'تغطية مصورة لندوة «الوسطية في الخطاب الدعوي»', entity: 'dawa', assignee: 'tarek', assignedBy: 'director', assignedAt: '2026-11-20', dueDate: '2026-11-22', priority: 'high', status: 'done', description: 'تصوير فعاليات الندوة وتغطية كواليسها، وتسليم مجموعة صور معتمدة خلال 48 ساعة.' },
  { title: 'مونتاج فيديو تعريفي بجناح المجمع في معرض الكتاب', entity: 'culture', assignee: 'abdel-salam-member', assignedBy: 'director', assignedAt: '2026-11-10', dueDate: '2026-11-18', priority: 'high', status: 'done', description: 'فيديو مدته دقيقتان يبرز إصدارات المجمع وأنشطته داخل المعرض.' },
  { title: 'تصميم بوسترات الحملة الدعوية لشهر رجب', entity: 'dawa', assignee: 'tarek', assignedBy: 'ameen', assignedAt: '2026-11-25', dueDate: '2026-12-05', priority: 'high', status: 'inprogress', description: 'تصميم ثلاث نسخ متوافقة مع منصات التواصل الاجتماعي والطباعة.' },
  { title: 'تحرير خبر افتتاح مؤتمر البحوث الإسلامية', entity: 'research', assignee: 'khaled', assignedBy: 'director', assignedAt: '2026-11-28', dueDate: '2026-12-01', priority: 'urgent', status: 'done', description: 'خبر صحفي بصياغة مؤسسية مع صور من الافتتاح وتصريحات رؤساء الجلسات.' },
  { title: 'بث مباشر لصلاة الجمعة من الجامع الأزهر', entity: 'dawa', assignee: 'kholoud', assignedBy: 'tech', assignedAt: '2026-11-27', dueDate: '2026-11-27', priority: 'urgent', status: 'done', description: 'تشغيل البث المباشر على الصفحات الرسمية ومراقبة جودة الإشارة.' },
  { title: 'ترجمة بيان المجمع حول قضايا الأسرة إلى الإنجليزية', entity: 'secretary-office', assignee: 'mahmoud', assignedBy: 'ameen', assignedAt: '2026-11-26', dueDate: '2026-12-04', priority: 'high', status: 'inprogress', description: 'ترجمة معتمدة مع مراجعة المصطلحات الشرعية والقانونية.' },
  { title: 'تطوير صفحة المكتبة على موقع المجمع', entity: 'library', assignee: 'ahmed', assignedBy: 'tech', assignedAt: '2026-11-15', dueDate: '2026-12-10', priority: 'normal', status: 'inprogress', description: 'تحسين البحث والفهرسة وسرعة تحميل صفحة المكتبة.' },
  { title: 'إعداد تقرير إعلامي عن أنشطة اللجنة العليا للدعوة', entity: 'committee', assignee: 'khaled', assignedBy: 'director', assignedAt: '2026-11-01', dueDate: '2026-11-12', priority: 'normal', status: 'done', description: 'تقرير شهري يوثق الأنشطة والزيارات والمطبوعات.' },
  { title: 'تصوير فعاليات اليوم العالمي للغة العربية', entity: 'culture', assignee: 'tarek', assignedBy: 'director', assignedAt: '2026-11-18', dueDate: '2026-12-18', priority: 'normal', status: 'new', description: 'تغطية الجلسات والفعاليات الجانبية وتجهيز أرشيف صور منظم.' },
  { title: 'مونتاج حلقة تلفزيونية عن رؤية الهلال', entity: 'astronomy', assignee: 'abdel-salam-member', assignedBy: 'tech', assignedAt: '2026-11-30', dueDate: '2026-12-08', priority: 'high', status: 'inprogress', description: 'مونتاج حلقة علمية مبسطة عن رؤية الهلال وأدوات الرصد.' },
  { title: 'تغطية اجتماع مجلس المجمع', entity: 'council', assignee: 'kholoud', assignedBy: 'ameen', assignedAt: '2026-11-24', dueDate: '2026-11-26', priority: 'high', status: 'done', description: 'تغطية إعلامية شاملة مع ملخص للمخرجات والقرارات.' },
  { title: 'تصميم الهوية البصرية لملتقى الشباب', entity: 'conferences', assignee: 'tarek', assignedBy: 'director', assignedAt: '2026-11-05', dueDate: '2026-11-20', priority: 'high', status: 'done', description: 'شعار الملتقى وبطاقات المتحدثين وخلفيات الشاشات.' },
  { title: 'تحرير ملف صحفي عن إصدارات المجمع الجديدة', entity: 'research', assignee: 'khaled', assignedBy: 'director', assignedAt: '2026-12-01', dueDate: '2026-12-09', priority: 'normal', status: 'inprogress', description: 'ملف موسع عن أحدث الإصدارات العلمية وآلية الحصول عليها.' },
  { title: 'مراجعة ترجمة الموقع الإنجليزي', entity: 'secretary-office', assignee: 'mahmoud', assignedBy: 'tech', assignedAt: '2026-11-29', dueDate: '2026-12-12', priority: 'normal', status: 'inprogress', description: 'مراجعة لغوية وتوحيد المصطلحات في الصفحات الرئيسية.' },
  { title: 'تحديث أرشيف الصور المركزي', entity: 'media-center', assignee: 'tarek', assignedBy: 'tech', assignedAt: '2026-11-10', dueDate: '2026-12-15', priority: 'normal', status: 'inprogress', description: 'ترتيب الصور حسب الإدارة والتاريخ وإضافة بيانات وصفية.' },
  { title: 'إنتاج فيديو قصير عن مكتبة الأزهر', entity: 'library', assignee: 'abdel-salam-member', assignedBy: 'director', assignedAt: '2026-11-22', dueDate: '2026-12-06', priority: 'normal', status: 'new', description: 'فيديو أفقي وعمودي للاستخدام على يوتيوب ومنصات التواصل.' },
  { title: 'تغطية ندوة الفلك الشرعي', entity: 'astronomy', assignee: 'kholoud', assignedBy: 'tech', assignedAt: '2026-11-16', dueDate: '2026-11-19', priority: 'normal', status: 'done', description: 'تصوير الندوة وتجهيز مادة قصيرة للنشر.' },
  { title: 'تصميم تقرير الإنجاز السنوي', entity: 'media-center', assignee: 'tarek', assignedBy: 'ameen', assignedAt: '2026-12-02', dueDate: '2026-12-20', priority: 'high', status: 'new', description: 'إخراج بصري للتقرير السنوي بما يتوافق مع هوية المجمع.' },
  { title: 'إعداد محتوى سوشيال ميديا للحملة التوعوية', entity: 'dawa', assignee: 'kholoud', assignedBy: 'director', assignedAt: '2026-11-21', dueDate: '2026-11-30', priority: 'high', status: 'inprogress', description: 'كتابة منشورات الحملة وجدولة نشرها على المنصات الرسمية.' },
  { title: 'تصوير مؤتمر الدراسات الإسلامية', entity: 'conferences', assignee: 'tarek', assignedBy: 'director', assignedAt: '2026-12-05', dueDate: '2026-12-07', priority: 'high', status: 'new', description: 'تغطية المؤتمر على مدار يومين مع تسليم ألبوم صور معتمد.' },
  { title: 'مونتاج تقرير مصور عن أنشطة نوفمبر', entity: 'media-center', assignee: 'abdel-salam-member', assignedBy: 'director', assignedAt: '2026-11-28', dueDate: '2026-12-03', priority: 'high', status: 'inprogress', description: 'تجميع لقطات الأنشطة في تقرير مصور مدته ثلاث دقائق.' },
  { title: 'تحرير دليل إرشادي للزوار', entity: 'library', assignee: 'khaled', assignedBy: 'tech', assignedAt: '2026-11-12', dueDate: '2026-11-25', priority: 'normal', status: 'done', description: 'دليل مختصر لخدمات المكتبة ومواعيد الزيارة.' },
  { title: 'ترجمة ملخص التقرير الشهري', entity: 'research', assignee: 'mahmoud', assignedBy: 'ameen', assignedAt: '2026-11-23', dueDate: '2026-12-02', priority: 'high', status: 'done', description: 'ترجمة الملخص التنفيذي إلى الإنجليزية للنشر الدولي.' },
  { title: 'تطوير نظام أرشفة الملفات المرئية', entity: 'media-center', assignee: 'ahmed', assignedBy: 'tech', assignedAt: '2026-11-18', dueDate: '2026-12-22', priority: 'normal', status: 'inprogress', description: 'نظام بحث ووسم للملفات المرئية مع نسخ احتياطي دوري.' },
  { title: 'تغطية احتفالية المولد النبوي', entity: 'dawa', assignee: 'kholoud', assignedBy: 'director', assignedAt: '2026-11-14', dueDate: '2026-11-16', priority: 'urgent', status: 'done', description: 'تغطية شاملة للاحتفالية وبث مباشر للفقرات الرئيسية.' },
  { title: 'تصميم لوحات معرض الكتاب', entity: 'culture', assignee: 'tarek', assignedBy: 'director', assignedAt: '2026-11-08', dueDate: '2026-11-15', priority: 'normal', status: 'done', description: 'لوحات تعريفية بأجنحة المجمع وإصداراته.' },
  { title: 'إعداد نشرة أخبار المجمع الأسبوعية', entity: 'secretary-office', assignee: 'khaled', assignedBy: 'ameen', assignedAt: '2026-12-01', dueDate: '2026-12-04', priority: 'high', status: 'inprogress', description: 'تجميع أخبار الأسبوع وتحريرها في نشرة موحدة.' },
  { title: 'تصوير لقاء تلفزيوني مع الأمين العام', entity: 'secretary-office', assignee: 'tarek', assignedBy: 'director', assignedAt: '2026-12-03', dueDate: '2026-12-03', priority: 'urgent', status: 'new', description: 'تصوير اللقاء بإضاءة استوديو وتسليم المادة الخام فوراً.' },
  { title: 'مونتاج فيديو تعريفي بمركز الفلك', entity: 'astronomy', assignee: 'abdel-salam-member', assignedBy: 'tech', assignedAt: '2026-11-25', dueDate: '2026-12-01', priority: 'normal', status: 'done', description: 'فيديو تعريفي بخدمات المركز ومعامل الرصد.' },
  { title: 'مراجعة المحتوى الإنجليزي لصفحة المؤتمرات', entity: 'conferences', assignee: 'mahmoud', assignedBy: 'tech', assignedAt: '2026-12-04', dueDate: '2026-12-14', priority: 'normal', status: 'new', description: 'تدقيق الترجمة وتحديث بيانات المؤتمرات القادمة.' },
  { title: 'أرشفة تسجيلات ندوات اللجنة العليا', entity: 'committee', assignee: 'ahmed', assignedBy: 'ameen', assignedAt: '2026-11-20', dueDate: '2026-12-05', priority: 'normal', status: 'inprogress', description: 'رفع التسجيلات على الخادم الداخلي مع فهرستها.' },
  { title: 'إعداد خطة التغطية الإعلامية للربع الأول', entity: 'media-center', assignee: 'khaled', assignedBy: 'director', assignedAt: '2026-12-02', dueDate: '2026-12-25', priority: 'high', status: 'new', description: 'خطة تشمل الفعاليات المتوقعة والموارد المطلوبة.' }
];

const SETTINGS = {
  key: 'main',
  centerName: 'المركز الإعلامي لمجمع البحوث الإسلامية',
  logoData: null,
};

module.exports = {
  DEMO_PASSWORD,
  ENTITIES,
  USERS,
  TASKS,
  SETTINGS,
};
