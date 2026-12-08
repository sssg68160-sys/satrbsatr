export default function Privacy() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <p className="text-sm font-medium text-teal-700">سطر بسطر</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">سياسة الخصوصية</h1>
      <p className="mt-3 text-sm text-zinc-500">آخر تحديث: 8 ديسمبر 2026</p>

      <div className="mt-8 space-y-8 leading-8 text-zinc-700">
        <section>
          <h2 className="text-lg font-semibold text-zinc-900">ما هذا الموقع؟</h2>
          <p className="mt-2">«سطر بسطر» موقع مجاني لتعلّم اللغة الإنجليزية بكتابة القصص والحوارات سطرًا بسطر. تصف هذه الصفحة بصدق ما يجمعه الموقع من بيانات ولماذا، وكيف يمكنك التحكم بها.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-zinc-900">البيانات التي نجمعها</h2>
          <ul className="mt-2 list-disc space-y-2 pr-5">
            <li><strong>بيانات الحساب (اختياري):</strong> إذا أنشأت حسابًا نجمع بريدك الإلكتروني. وإذا سجّلت الدخول بحساب Google نتلقى من Google اسمك وبريدك وصورة ملفك الشخصي لغرض إنشاء حسابك وتسجيل دخولك فقط.</li>
            <li><strong>بيانات التعلّم:</strong> القصص التي أكملتها، الكلمات التي حفظتها، نتائج المراجعات والاختبارات، هدفك اليومي وسلسلة أيامك، ومحاولات الكتابة. هذه البيانات هي جوهر عمل الموقع: بها نتابع تقدمك.</li>
            <li><strong>أين تُحفظ؟</strong> كزائر، يُحفظ تقدمك على جهازك فقط داخل متصفحك. وإذا سجّلت الدخول، يُزامَن تقدمك إلى قاعدة بياناتنا (المستضافة لدى Supabase) ليتابعك عبر أجهزتك.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-zinc-900">ما لا نفعله</h2>
          <ul className="mt-2 list-disc space-y-2 pr-5">
            <li>لا نبيع بياناتك ولا نشاركها مع أي طرف لأغراض تسويقية.</li>
            <li>لا توجد إعلانات ولا أدوات تتبّع إعلانية في الموقع.</li>
            <li>نطق الجمل يعمل بصوت متصفحك نفسه على جهازك؛ لا تُرسل تسجيلات صوتية منك إلى أي خادم.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-zinc-900">خدمات خارجية نعتمد عليها</h2>
          <ul className="mt-2 list-disc space-y-2 pr-5">
            <li><strong>Supabase:</strong> لاستضافة الحسابات وقاعدة بيانات التقدّم.</li>
            <li><strong>Google:</strong> فقط إذا اخترت «المتابعة بحساب Google» لتسجيل الدخول.</li>
            <li><strong>Google Fonts:</strong> تُحمَّل خطوط الموقع من خوادم Google.</li>
            <li><strong>Cloudflare:</strong> لاستضافة صفحات الموقع وتقديمها.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-zinc-900">حقوقك وحذف بياناتك</h2>
          <p className="mt-2">يمكنك في أي وقت حذف تقدمك المحلي من صفحة المراجعة داخل الموقع. ولحذف حسابك وكل بياناتك المزامنة نهائيًا، راسلنا على البريد التالي وسننفّذ الحذف: <a className="font-medium text-teal-700 underline" href="mailto:sssg68160@gmail.com" dir="ltr">sssg68160@gmail.com</a></p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-zinc-900">تعديلات هذه السياسة</h2>
          <p className="mt-2">إذا غيّرنا هذه السياسة سنحدّث هذه الصفحة ونغيّر تاريخ «آخر تحديث» أعلاه.</p>
        </section>
      </div>
    </div>
  )
}
