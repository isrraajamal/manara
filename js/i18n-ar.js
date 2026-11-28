/* Arabic dictionary for Manara. Only used when Arabic is selected.
   T = exact strings, R = patterns for strings that contain numbers / names. */
(function () {
  'use strict';
  if (!window.I18N || !I18N.isAr) return;
  var T = I18N.T, R = I18N.R;
  var tr = function (s) { return I18N.tr(s); };
  var cur = function (c) { return c === 'EGP' ? 'ج.م' : c; };
  var N = function (n, one, two, few, many) { n = +n; return n === 1 ? one : n === 2 ? two : (n >= 3 && n <= 10) ? n + ' ' + few : n + ' ' + many; };

  I18N.SUBJECTS = { Math: 'الرياضيات', English: 'اللغة الإنجليزية', Science: 'العلوم', Physics: 'الفيزياء', Chemistry: 'الكيمياء', Biology: 'الأحياء', Arabic: 'اللغة العربية', History: 'التاريخ', Geography: 'الجغرافيا', Computer: 'الحاسب', French: 'الفرنسية', German: 'الألمانية', Music: 'الموسيقى', Art: 'الفنون' };

  var D = {
    /* navigation & common */
    'Manara – Private Tutor Manager': 'Manara – مدير المدرس الخاص',
    'Home': 'الرئيسية', 'Schedule': 'الجدول', 'Courses': 'الكورسات', 'Lessons': 'الدروس', 'Students': 'الطلاب', 'Payments': 'المدفوعات', 'Settings': 'الإعدادات',
    'Main navigation': 'التنقل الرئيسي', 'Your account': 'حسابك', 'Log out': 'تسجيل الخروج', 'Close (Esc)': 'إغلاق (Esc)', 'Close': 'إغلاق',
    'Previous': 'السابق', 'Next': 'التالي', 'Full screen': 'ملء الشاشة', 'Edit lesson': 'تعديل الدرس', 'Delete lesson': 'حذف الدرس',
    'Save': 'حفظ', 'Cancel': 'إلغاء', 'Delete': 'حذف', 'Edit': 'تعديل', 'Add': 'إضافة', 'Copy': 'نسخ', 'Send': 'إرسال', 'Confirm': 'تأكيد', 'Reject': 'رفض', 'All': 'الكل', 'Open': 'فتح', 'Notes': 'ملاحظات', 'Today': 'اليوم', 'Date': 'التاريخ',
    'Method': 'الطريقة', 'Note': 'ملاحظة', 'Amount': 'المبلغ', 'Status': 'الحالة', 'Grade': 'الصف', 'Phone': 'الهاتف', 'Email': 'البريد الإلكتروني', 'Message': 'الرسالة',

    /* login */
    'Teach with': 'درّس', 'confidence': 'بثقة',
    'Lessons, students, schedule and payments, all in one calm place.': 'الدروس والطلاب والجدول والمدفوعات، كلها في مكان واحد هادئ.',
    'Plan every lesson': 'خطّط لكل حصة', 'Track attendance': 'تابع الحضور', 'Materials': 'المواد', 'Explain from PDFs & images': 'اشرح من ملفات PDF والصور', 'Know who has paid': 'اعرف من دفع',
    'Teacher': 'مدرس', 'Student': 'طالب', 'Teacher login': 'دخول المدرس', 'Student login': 'دخول الطالب', 'Welcome': 'مرحبًا',
    'Manage your students, lessons and payments.': 'أدِر طلابك ودروسك ومدفوعاتك.',
    'See your lessons, materials and payments. Use the username and password your teacher gave you.': 'شاهد دروسك ومواردك ومدفوعاتك. استخدم اسم المستخدم وكلمة المرور اللذين أعطاك إياهما مدرّسك.',
    'Password': 'كلمة المرور', 'Show password': 'إظهار كلمة المرور', 'Log in': 'تسجيل الدخول', 'Username': 'اسم المستخدم',
    'Wrong username or password.': 'اسم المستخدم أو كلمة المرور غير صحيحة.', 'Wrong email or password.': 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
    'Create your account': 'أنشئ حسابك', 'First time here. Choose a password to protect your teaching data.': 'أول مرة هنا. اختر كلمة مرور لحماية بيانات تدريسك.',
    'Your name': 'اسمك', 'Email (your login)': 'البريد الإلكتروني (للدخول)', 'Password (min. 6 characters)': 'كلمة المرور (6 أحرف على الأقل)', 'Repeat password': 'أعد كتابة كلمة المرور', 'Create account': 'إنشاء حساب',
    'Please enter your name and email.': 'من فضلك أدخل اسمك وبريدك الإلكتروني.', 'Password must be at least 6 characters.': 'يجب أن تتكون كلمة المرور من 6 أحرف على الأقل.',
    'The two passwords do not match.': 'كلمتا المرور غير متطابقتين.', 'Too many attempts. Please wait 30 seconds.': 'محاولات كثيرة. انتظر 30 ثانية.',

    /* dashboard */
    'Brief for today': 'ملخص اليوم', 'lessons today': 'حصص اليوم', 'lesson today': 'حصة اليوم', 'Next:': 'التالية:', 'at': 'الساعة', 'still owed by': 'لا يزال مستحقًا على', 'students': 'طلاب', 'student': 'طالب',
    'View schedule': 'عرض الجدول', "Today's timeline": 'جدول اليوم', 'Schedule lesson': 'جدولة حصة', 'Needs attendance': 'بحاجة لتسجيل الحضور', 'Attendance': 'الحضور',
    'This week': 'هذا الأسبوع', 'Open calendar': 'فتح التقويم', 'Insights': 'مؤشرات', 'Attendance rate': 'نسبة الحضور', 'No completed lessons yet': 'لا توجد حصص مكتملة بعد',
    'Fees collected': 'الرسوم المحصّلة', 'Nothing has been charged yet': 'لم تُحتسب أي رسوم بعد', 'Your courses': 'كورساتك', 'New course': 'كورس جديد',
    'Teaching hours': 'ساعات التدريس', 'Last 6 months': 'آخر 6 أشهر', 'No lessons yet': 'لا توجد حصص بعد', '💪 Keep going': '💪 استمر', '👍 Great result!': '👍 نتيجة رائعة!',
    'Recent payments': 'أحدث المدفوعات', 'Needs attention': 'يحتاج متابعة', 'Not paid yet': 'لم يدفع بعد', 'Partly paid': 'دفع جزئيًا', 'Record a payment': 'تسجيل دفعة',
    'No payments recorded yet.': 'لا توجد مدفوعات مسجّلة بعد.', 'Everyone is paid up ✓': 'الجميع سدّد ✓', 'Enjoy the free time!': 'استمتع بوقت الفراغ!',
    "All of today's lessons are done or cancelled.": 'كل حصص اليوم انتهت أو أُلغيت.', 'No lessons today. Enjoy the free time!': 'لا توجد حصص اليوم. استمتع بوقت الفراغ!', 'No lessons today.': 'لا توجد حصص اليوم.',
    'Nothing scheduled for the next 7 days.': 'لا شيء مجدول خلال الأيام السبعة القادمة.', 'No courses here yet.': 'لا توجد كورسات هنا بعد.', 'Nothing coming up.': 'لا شيء قادم.',
    'Private tutor': 'مدرس خاص', 'University': 'جامعي', 'Adults': 'بالغون',

    /* lessons & schedule */
    'Done': 'تم', 'Cancelled': 'ملغاة', 'Scheduled': 'مجدولة', 'Completed': 'مكتملة', 'Online': 'أونلاين', 'Online meeting': 'اجتماع أونلاين', 'Online (Zoom)': 'أونلاين (Zoom)', 'No location': 'بدون مكان',
    'Join the meeting': 'انضم إلى الاجتماع', 'Join': 'انضم', 'Upcoming lessons': 'الحصص القادمة', 'Nothing scheduled this day.': 'لا شيء مجدول في هذا اليوم.', 'No upcoming lessons.': 'لا توجد حصص قادمة.',
    'Send invite (WhatsApp / copy link)': 'إرسال دعوة (واتساب / نسخ الرابط)', 'Mark attendance & complete': 'تسجيل الحضور وإنهاء الحصة',
    'Edit course': 'تعديل الكورس', 'Course / subject name': 'اسم الكورس / المادة', 'Card colour': 'لون البطاقة', 'Enrolled students': 'الطلاب المسجّلون', 'Add students first.': 'أضف طلابًا أولًا.',
    'Course': 'الكورس', 'Start time': 'وقت البدء', 'Duration (min)': 'المدة (دقيقة)', 'Meeting link or place': 'رابط الاجتماع أو المكان', 'New free online room': 'غرفة أونلاين مجانية جديدة', 'Use my Zoom link': 'استخدم رابط Zoom الخاص بي',
    'Lesson notes / homework': 'ملاحظات الحصة / الواجب', 'Present': 'حاضر', 'Absent': 'غائب', 'Cancel lesson': 'إلغاء الحصة', 'Complete lesson': 'إنهاء الحصة',
    'No students are enrolled in this course.': 'لا يوجد طلاب مسجّلون في هذا الكورس.',
    'Send lesson invite': 'إرسال دعوة الحصة', 'Copy message': 'نسخ الرسالة', 'Copy link only': 'نسخ الرابط فقط', 'Send on WhatsApp to': 'إرسال على واتساب إلى', 'No phone number': 'لا يوجد رقم هاتف',
    'Generate meeting link': 'إنشاء رابط اجتماع', 'This lesson has no meeting link yet.': 'ليس لهذه الحصة رابط اجتماع بعد.',
    'Add your Zoom link in Settings, or let Manara create a free online room for this lesson.': 'أضف رابط Zoom في الإعدادات، أو دع Manara ينشئ غرفة أونلاين مجانية لهذه الحصة.',
    'Join the online lesson: ': 'انضم للحصة أونلاين: ',

    /* library */
    'library': 'والمواد', 'New lesson': 'درس جديد', 'No lessons here yet. Add a lesson with notes, PDFs or images to explain from.': 'لا توجد دروس هنا بعد. أضف درسًا بملاحظات وملفات PDF أو صور لتشرح منها.',
    'Lesson title': 'عنوان الدرس', 'Notes (what you want to explain, steps, homework)': 'ملاحظات (ما تريد شرحه، الخطوات، الواجب)', 'PDFs and images': 'ملفات PDF وصور', 'Click to choose files': 'اضغط لاختيار الملفات',
    'or drag them here': 'أو اسحبها هنا', 'PDF, JPG, PNG (up to 50 MB each)': 'PDF أو JPG أو PNG (حتى 50 ميجابايت للملف)',
    'Let students download and print these files': 'اسمح للطلاب بتنزيل هذه الملفات وطباعتها', 'Save lesson': 'حفظ الدرس', 'e.g. Solving linear equations': 'مثال: حل المعادلات الخطية',
    'Loading…': 'جارٍ التحميل…', 'Loading pages…': 'جارٍ تحميل الصفحات…', 'This lesson has no notes or files yet.': 'لا توجد ملاحظات أو ملفات لهذا الدرس بعد.', 'Add content': 'إضافة محتوى',
    'Zoom out': 'تصغير', 'Zoom in': 'تكبير', 'Fit to width': 'ملاءمة العرض', 'Fit whole page': 'ملاءمة الصفحة كاملة', 'Go to page': 'اذهب إلى صفحة', 'Exit full screen (Esc)': 'إنهاء ملء الشاشة (Esc)',
    'Download the file': 'تنزيل الملف', 'Print': 'طباعة', 'Click to zoom': 'اضغط للتكبير', 'This file is no longer available on this device.': 'لم يعد هذا الملف متاحًا على هذا الجهاز.', 'Edit the lesson and upload it again.': 'عدّل الدرس وارفع الملف مرة أخرى.',

    /* students */
    'Group': 'المجموعة', 'All grades': 'كل الصفوف', 'All groups': 'كل المجموعات', 'Clear filters': 'مسح الفلاتر', 'Group name (optional, e.g. Group A)': 'اسم المجموعة (اختياري، مثل: مجموعة أ)', 'Showing': 'عرض', 'students': 'طلاب',
    'Already have an account?': 'لديك حساب بالفعل؟', 'New here?': 'جديد هنا؟', 'No account found on this device yet. Please create one first.': 'لا يوجد حساب على هذا الجهاز بعد. أنشئ حسابًا أولًا.',
    'Demo workspace': 'نسخة تجريبية', 'This browser blocks storage, so the demo workspace cannot be opened.': 'هذا المتصفح يمنع التخزين، لذلك تعذّر فتح النسخة التجريبية.',
    'Lesson notes': 'ملاحظات الدرس', 'Goal': 'الهدف', 'Homework': 'الواجب',
    'Lessons library': 'مكتبة الدروس', 'Lesson materials': 'مواد الدروس',
    'Delete course': 'حذف الكورس', 'Course deleted': 'تم حذف الكورس',
    'Delete student': 'حذف الطالب', 'Student deleted': 'تم حذف الطالب',
    'Add student': 'إضافة طالب', 'Edit student': 'تعديل الطالب', 'Contact': 'التواصل', 'Balance': 'الرصيد', 'Search students': 'ابحث عن طالب', 'No students found.': 'لا يوجد طلاب.',
    'Parent / guardian': 'ولي الأمر', 'Student login username': 'اسم مستخدم دخول الطالب', 'Login password': 'كلمة مرور الدخول', 'New password (empty = keep)': 'كلمة مرور جديدة (اتركها فارغة للإبقاء على الحالية)',
    'Leave': 'اترك', 'Previous balance': 'الرصيد السابق', 'empty for a new student. Fill it if they already owe money from before you started using Manara. Monthly lesson fees are added automatically after each attended month.': 'فارغًا للطالب الجديد. املأه إذا كان عليه مبلغ من قبل أن تبدأ باستخدام Manara. تُضاف رسوم الدروس الشهرية تلقائيًا بعد كل شهر يحضره.',
    'Lesson fees are added automatically for every month the student attends. Record payments from the Payments page.': 'تُضاف رسوم الدروس تلقائيًا عن كل شهر يحضره الطالب. سجّل المدفوعات من صفحة المدفوعات.',
    'Paid in full': 'مدفوع بالكامل', 'No charges yet': 'لا رسوم بعد', 'Paid so far': 'المدفوع حتى الآن', 'Still owed': 'المتبقي', 'Charged': 'المحتسب',
    'Paid': 'مدفوع', 'Partial': 'جزئي', 'Unpaid': 'غير مدفوع',

    /* payments */
    'Record payment': 'تسجيل دفعة', 'Edit payment': 'تعديل الدفعة', 'Received this month': 'المستلم هذا الشهر', 'Total received': 'إجمالي المستلم', 'Outstanding': 'المتبقي', 'Students by payment status': 'الطلاب حسب حالة الدفع',
    'Your payment accounts': 'حسابات الدفع الخاصة بك', '(shown to your students)': '(تظهر لطلابك)', 'Not set yet': 'غير محدد بعد', 'InstaPay': 'إنستا باي', 'Vodafone Cash': 'فودافون كاش', 'Open InstaPay': 'فتح إنستا باي',
    'Student balances': 'أرصدة الطلاب', '(monthly fee for each month a student attended − payments)': '(الرسوم الشهرية عن كل شهر حضره الطالب − المدفوعات)', 'Payment history': 'سجل المدفوعات',
    'Cash': 'نقدًا', 'Card': 'بطاقة', 'Bank transfer': 'تحويل بنكي', 'Other': 'أخرى',
    'Payment reports from students': 'بلاغات الدفع من الطلاب', 'Full payment · the balance will be settled ✓': 'دفعة كاملة · سيتم تسديد الرصيد ✓',

    /* settings */
    'Profile': 'الملف الشخصي', 'Full name': 'الاسم الكامل', 'Your subject (specialty)': 'مادتك (تخصصك)', 'e.g. Math, English, Physics': 'مثال: رياضيات، إنجليزي، فيزياء', 'Your Zoom meeting link': 'رابط اجتماع Zoom الخاص بك',
    'Optional. If you leave it empty, Manara creates a free private online room for every lesson (no account needed, works any time). If you fill it, that Zoom link is used instead.': 'اختياري. إذا تركته فارغًا ينشئ Manara غرفة أونلاين خاصة ومجانية لكل حصة (بدون حساب، وتعمل في أي وقت). وإذا ملأته يُستخدم رابط Zoom هذا بدلًا منها.',
    'Create meeting links for all upcoming lessons': 'إنشاء روابط اجتماع لكل الحصص القادمة', 'upcoming lessons have a meeting link ✓': 'حصة قادمة لها رابط اجتماع ✓', 'upcoming lessons have a meeting link': 'حصة قادمة لها رابط اجتماع',
    'Copy link': 'نسخ الرابط', 'Phone country code (for WhatsApp)': 'مفتاح الدولة للهاتف (للواتساب)', 'InstaPay username': 'اسم مستخدم إنستا باي', 'InstaPay payment link (optional)': 'رابط الدفع عبر إنستا باي (اختياري)',
    'Create it in the InstaPay app (payment link), so students can open it directly. Shown to your students with your username.': 'أنشئه من تطبيق إنستا باي (رابط الدفع) ليتمكن الطلاب من فتحه مباشرة. يظهر لطلابك مع اسم المستخدم.',
    'Vodafone Cash number': 'رقم فودافون كاش', 'Currency symbol': 'رمز العملة', 'Save profile': 'حفظ الملف الشخصي',
    'Account': 'الحساب', 'Current password': 'كلمة المرور الحالية', 'New password': 'كلمة المرور الجديدة', 'Repeat new password': 'أعد كتابة كلمة المرور الجديدة', 'Change password': 'تغيير كلمة المرور', 'Signed in as': 'تم الدخول باسم', 'Language': 'اللغة',
    'Your data': 'بياناتك', 'Download Excel report': 'تنزيل تقرير Excel', 'A readable file you can open in Excel: students, courses, lessons, attendance and payments, each on its own sheet. Good for printing or sharing.': 'ملف مقروء يمكنك فتحه في Excel: الطلاب والكورسات والدروس والحضور والمدفوعات، كل منها في ورقة مستقلة. مناسب للطباعة أو المشاركة.',
    'Download report': 'تنزيل التقرير', 'Backup & restore': 'نسخ احتياطي واستعادة',
    "Everything is saved only on this computer's browser. (Backups include lessons and notes, but not the attached PDFs and images.) Save a backup file now and then, so you can bring your data back if you change computer or clear your browser.": 'كل شيء محفوظ فقط في متصفح هذا الجهاز. (النسخ الاحتياطية تتضمن الدروس والملاحظات، لكن لا تتضمن ملفات PDF والصور المرفقة.) احفظ ملف نسخة احتياطية من وقت لآخر لتستعيد بياناتك إذا غيّرت الجهاز أو مسحت المتصفح.',
    'Save backup file': 'حفظ ملف النسخ الاحتياطي', 'Restore from backup': 'استعادة من نسخة احتياطية', 'Start over': 'البدء من جديد', 'Remove the sample data, or put it back.': 'احذف البيانات التجريبية أو أعدها.', 'Load sample data': 'تحميل بيانات تجريبية', 'Delete everything': 'حذف كل شيء',
    'username': 'اسم المستخدم', 'Message sent': 'تم الإرسال',

    /* student portal */
    'welcome back': 'أهلًا بعودتك', 'Part of your fees is still unpaid': 'جزء من رسومك لم يُدفع بعد', 'You have fees to pay': 'عليك رسوم مستحقة', 'Pay now': 'ادفع الآن', 'Next lessons': 'الحصص القادمة', 'My courses': 'كورساتي',
    'Latest lesson materials': 'أحدث مواد الدروس', 'See all': 'عرض الكل', 'Attended': 'حضر', 'Upcoming': 'القادمة', 'To pay:': 'المطلوب دفعه:', 'Payments up to date': 'المدفوعات محدّثة', 'Up next': 'التالي',
    'My schedule': 'جدولي', 'Past lessons': 'الحصص السابقة', 'Lesson': 'مواد', 'materials': 'الدروس', 'No materials yet.': 'لا توجد مواد بعد.', 'Your teacher has not shared materials yet.': 'لم يشارك مدرّسك مواد بعد.',
    'You are not enrolled in any course yet.': 'أنت غير مسجّل في أي كورس بعد.', 'No upcoming lessons right now.': 'لا توجد حصص قادمة حاليًا.', 'No past lessons yet.': 'لا توجد حصص سابقة بعد.', 'Nothing scheduled.': 'لا شيء مجدول.',
    'My payments': 'مدفوعاتي', 'Total charged': 'إجمالي المحتسب', 'Total paid': 'إجمالي المدفوع', 'Still to pay': 'المتبقي للدفع',
    'Send the amount to your teacher with one of these, then tap': 'أرسل المبلغ إلى مدرّسك بإحدى هذه الطرق، ثم اضغط', "I've paid": 'لقد دفعت', 'so they can confirm it.': 'ليؤكّد ذلك.',
    'How much are you paying?': 'كم ستدفع؟', 'I paid with': 'دفعت عن طريق', 'Partial payments are fine. The balance updates after your teacher confirms.': 'الدفع الجزئي مقبول. يتحدّث الرصيد بعد أن يؤكد مدرّسك.',
    'Transaction reference (optional)': 'رقم العملية (اختياري)', 'Waiting for confirmation': 'بانتظار التأكيد', 'Pending': 'قيد الانتظار', 'Ask your teacher for their payment details.': 'اطلب من مدرّسك بيانات الدفع.',

    /* toasts & dialogs */
    'Add a student first': 'أضف طالبًا أولًا', 'Create a course first': 'أنشئ كورسًا أولًا', 'All data cleared': 'تم مسح كل البيانات', 'Backup file saved': 'تم حفظ ملف النسخ الاحتياطي',
    'Backup restored (attached PDFs and images are not part of a backup)': 'تمت استعادة النسخة الاحتياطية (ملفات PDF والصور المرفقة ليست جزءًا من النسخة)', 'Copied ✓': 'تم النسخ ✓', 'Could not copy': 'تعذّر النسخ',
    'Could not open the print dialog': 'تعذّر فتح نافذة الطباعة', 'Could not store the files in this browser': 'تعذّر حفظ الملفات في هذا المتصفح', 'Course saved': 'تم حفظ الكورس', 'Current password is wrong': 'كلمة المرور الحالية غير صحيحة',
    'Deleted': 'تم الحذف', 'Enter the amount you paid': 'أدخل المبلغ الذي دفعته', 'Full screen is not available': 'وضع ملء الشاشة غير متاح', 'Invalid backup file': 'ملف النسخ الاحتياطي غير صالح',
    'Lesson cancelled': 'تم إلغاء الحصة', 'Lesson completed': 'تم إنهاء الحصة', 'Lesson deleted': 'تم حذف الدرس', 'Lesson saved': 'تم حفظ الدرس', 'Link copied ✓': 'تم نسخ الرابط ✓',
    'Could not copy. Select the link in the lesson instead.': 'تعذّر النسخ. حدّد الرابط من الحصة بدلًا من ذلك.', 'Meeting link created': 'تم إنشاء رابط الاجتماع', 'Password changed': 'تم تغيير كلمة المرور',
    'Payment confirmed and recorded': 'تم تأكيد الدفعة وتسجيلها', 'Payment saved': 'تم حفظ الدفعة', 'Profile saved': 'تم حفظ الملف الشخصي', 'Report downloaded': 'تم تنزيل التقرير', 'Report removed': 'تم حذف البلاغ',
    'Sample data restored': 'تمت استعادة البيانات التجريبية', 'Sent to your teacher for confirmation': 'تم إرساله لمدرّسك للتأكيد', 'Student saved': 'تم حفظ الطالب', 'The new passwords do not match': 'كلمتا المرور الجديدتان غير متطابقتين',
    'All upcoming lessons already have a link': 'كل الحصص القادمة لها رابط بالفعل',
    'Delete ALL students, courses, lessons and payments?': 'هل تريد حذف كل الطلاب والكورسات والدروس والمدفوعات؟', 'Delete this item? This cannot be undone.': 'هل تريد حذف هذا العنصر؟ لا يمكن التراجع عن ذلك.',
    'Delete this lesson and its files?': 'هل تريد حذف هذا الدرس وملفاته؟', 'Replace all data with the demo data?': 'هل تريد استبدال كل البيانات بالبيانات التجريبية؟'
  };
  Object.keys(D).forEach(function (k) { T[k] = D[k]; });

  /* grades 1-12 */
  var money = function (s) { return s; };
  var P = function (re, fn) { R.push([re, fn]); };
  P(/^of$/, function () { return 'من'; });
  P(/^Good (morning|afternoon|evening), (.+)$/, function (m, p, n) { return (p === 'morning' ? 'صباح الخير' : 'مساء الخير') + '، ' + n; });
  P(/^Delete the student "(.+)"(?: and (d+) recorded payments?)? They are removed from all courses. This cannot be undone.$/, function (m, n, p) { return 'هل تريد حذف الطالب "' + n + '" و' + p + ' من المدفوعات المسجلة؟ سيُحذف من كل الكورسات. لا يمكن التراجع.'; });
  P(/^Hello, (.+), welcome back$/, function (m, n) { return 'أهلًا بعودتك، ' + n; });
  P(/^Hello, (.+)$/, function (m, n) { return 'أهلًا، ' + n; });
  P(/^(\d+) students?$/, function (m, n) { return N(n, 'طالب واحد', 'طالبان', 'طلاب', 'طالبًا'); });
  P(/^(\d+) lessons?$/, function (m, n) { return N(n, 'حصة واحدة', 'حصتان', 'حصص', 'حصة'); });
  P(/^(\d+) pages?$/, function (m, n) { return N(n, 'صفحة واحدة', 'صفحتان', 'صفحات', 'صفحة'); });
  P(/^(\d+) min$/, function (m, n) { return n + ' دقيقة'; });
  P(/^in (\d+) h(?: (\d+) min)?$/, function (m, h, mm) { return 'بعد ' + h + ' ساعة' + (mm ? ' و' + mm + ' دقيقة' : ''); });
  P(/^in (\d+) min$/, function (m, n) { return 'بعد ' + n + ' دقيقة'; });
  P(/^Next · (.+)$/, function (m, r) { return 'التالية · ' + tr(r); });
  P(/^Grade (\d+)$/, function (m, n) { return 'الصف ' + n; });
  P(/^(.+) teacher$/, function (m, s) { return 'مدرس ' + (I18N.SUBJECTS[s] || s); });
  P(/^Parent: (.+)$/, function (m, n) { return 'ولي الأمر: ' + n; });
  P(/^Student login: (.+)$/, function (m, n) { return 'دخول الطالب: ' + n; });
  P(/^Attendance · (.+)$/, function (m, n) { return 'الحضور · ' + n; });
  P(/^(\d+) present · (\d+) absent$/, function (m, a, b) { return a + ' حاضر · ' + b + ' غائب'; });
  P(/^(\d+)\/(\d+) attended$/, function (m, a, b) { return a + '/' + b + ' حضروا'; });
  P(/^Partial · (.+) left$/, function (m, x) { return 'جزئي · متبقي ' + x; });
  P(/^Unpaid · (.+)$/, function (m, x) { return 'غير مدفوع · ' + x; });
  P(/^Credit (.+)$/, function (m, x) { return 'رصيد دائن ' + x; });
  P(/^Owes (.+)$/, function (m, x) { return 'مدين بـ ' + x; });
  P(/^(.+)\/month$/, function (m, x) { return x + ' / شهريًا'; });
  P(/^(Amount|Price per month|Previous balance owed) \((.+)\)$/, function (m, w, c) { return ({ 'Amount': 'المبلغ', 'Price per month': 'السعر شهريًا', 'Previous balance owed': 'رصيد سابق مستحق' })[w] + ' (' + cur(c) + ')'; });
  P(/^Full balance · (.+)$/, function (m, x) { return 'كامل المتبقي · ' + x; });
  P(/^Full · (.+)$/, function (m, x) { return 'الكل · ' + x; });
  P(/^Half · (.+)$/, function (m, x) { return 'النصف · ' + x; });
  P(/^Partial payment · (.+) will still be owed\.$/, function (m, x) { return 'دفعة جزئية · سيبقى ' + x + ' مستحقًا.'; });
  P(/^Overpayment · (.+) will be kept as credit\.$/, function (m, x) { return 'دفعة زائدة · سيُحتفظ بـ ' + x + ' كرصيد دائن.'; });
  P(/^Nothing was owed, so this is kept as credit \((.+)\)\.$/, function (m, x) { return 'لم يكن هناك مبلغ مستحق، لذلك يُحتفظ بها كرصيد دائن (' + x + ').'; });
  P(/^incl\. (.+) previous$/, function (m, x) { return 'شامل ' + x + ' سابقة'; });
  P(/^(\d+)% paid$/, function (m, n) { return 'مدفوع ' + n + '%'; });
  P(/^(\d+) of (\d+)$/, function (m, a, b) { return a + ' من ' + b; });
  P(/^(.+) of (.+)$/, function (m, a, b) { return /\d/.test(a) && /\d/.test(b) ? a + ' من ' + b : null; });
  P(/^Next: (.+)$/, function (m, r) { return 'التالية: ' + tr(r); });
  P(/^(.+) is due\. You can pay all of it or just a part\.$/, function (m, x) { return x + ' مستحق. يمكنك دفعه كله أو جزءًا منه.'; });
  P(/^Ref (.+)$/, function (m, x) { return 'المرجع ' + x; });
  P(/^Page (\d+)$/, function (m, n) { return 'صفحة ' + n; });
  P(/^(\d+(?:\.\d+)?)h$/, function (m, n) { return n + ' س'; });
  P(/^(.+): (\d+(?:\.\d+)?)h$/, function (m, a, n) { return a + ': ' + n + ' س'; });
  P(/^Downloading (.+)$/, function (m, x) { return 'جارٍ تنزيل ' + x; });
  P(/^Delete the lesson "(.+)" and all its notes and files\?$/, function (m, x) { return 'هل تريد حذف الدرس "' + x + '" وكل ملاحظاته وملفاته؟'; });
  P(/^(.+) is larger than 50 MB$/, function (m, x) { return x + ' أكبر من 50 ميجابايت'; });
  P(/^(.+): only PDF and images are supported$/, function (m, x) { return x + ': الملفات المدعومة هي PDF والصور فقط'; });
  P(/^New password must be at least (\d+) characters$/, function (m, n) { return 'يجب ألا تقل كلمة المرور الجديدة عن ' + n + ' أحرف'; });
  P(/^Too many attempts\. Try again in (\d+) seconds\.$/, function (m, n) { return 'محاولات كثيرة. حاول مرة أخرى بعد ' + n + ' ثانية.'; });
  P(/^Meeting links added to (\d+) lessons?$/, function (m, n) { return 'تمت إضافة روابط اجتماع إلى ' + N(n, 'حصة واحدة', 'حصتين', 'حصص', 'حصة'); });
  P(/^\+ (\d+) more \(open the Schedule to see them\)$/, function (m, n) { return '+ ' + n + ' أخرى (افتح الجدول لمشاهدتها)'; });
  P(/^(.+) · (\d+) min\. Saving marks the lesson as completed; present students are billed the course's monthly fee for this month\.$/, function (m, pre, n) { return pre + ' · ' + n + ' دقيقة. عند الحفظ تُسجَّل الحصة كمكتملة، ويُحتسب على الطلاب الحاضرين الرسم الشهري للكورس عن هذا الشهر.'; });
  void money;
})();
