import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import Link from '@mui/material/Link';
import type { ReactNode } from 'react';
import NavBar from '../components/NavBar';
import Footer from '../components/Footer';
import { useSEO } from '../hooks/useSEO';

const FONT = '"Noto Kufi Arabic", "Nunito Sans", sans-serif';
const GREEN = '#0F3D24';
const GOLD = '#D4A653';
const TEXT = '#4A5568';
const MUTED = '#8A96A8';

// المحتوى مطابق للوثيقة المعتمدة «منهج بذرة: المنهجيات التي بُنيت عليها المنصة»
// (27 ديسمبر 2026). لكل معلومة مصدر في الأسفل، وأرقام الدرجة من SCORE_CAPS
// في src/lib/iqScore.ts. حدّث الاثنين معاً.

const PRINCIPLES = [
  { h: 'تحقّق قبل أن تبني', p: 'جمع الدليل رخيص، والبناء مكلف.' },
  { h: 'تحدّث إلى عملاء حقيقيين', p: 'غرباء يعيشون المشكلة، لا أهل وأصدقاء يجاملونك.' },
  { h: 'اسأل عن الماضي لا عن المستقبل', p: 'ما فعله الشخص آخر مرة حقيقة، وما «سيفعله حتماً» تخمين.' },
  { h: 'طارد الألم لا المديح', p: 'وصف المشكلة بتفاصيلها كنز، و«فكرة رائعة» لا تعني شيئاً.' },
  { h: 'المال والإحالات هي الدليل', p: 'كل ما عداهما ضجيج حتى يسنده أحدهما.' },
];

const METHODS = [
  {
    name: 'الشركة الناشئة الرشيقة (Lean Startup)',
    url: 'https://en.wikipedia.org/wiki/Lean_startup',
    who: 'إريك ريس، كتاب 2011',
    idea: 'دورة «ابنِ، قِس، تعلّم»، ومنتج أصغر صالح يختبر أخطر افتراض بأقل جهد.',
    feature: 'رحلة الـ90 يوماً: مهمة أسبوعية يراها عميل حقيقي، ونتيجة مكتوبة لكل أسبوع.',
  },
  {
    name: 'تطوير العملاء (Customer Development)',
    url: 'https://www.startuplessonslearned.com/2008/11/what-is-customer-development.html',
    who: 'ستيف بلانك، كتاب «الخطوات الأربع إلى الإلهام»',
    idea: '«اخرج من المبنى»: اكتشف العميل وتحقّق منه قبل البناء.',
    feature: 'متتبّع التحقق: تسجيل المقابلات والملاحظات والتسجيلات المسبقة والطلبات المسبقة.',
  },
  {
    name: 'اختبار الأم (The Mom Test)',
    url: 'https://www.goodreads.com/quotes/10333501-talk-about-their-life-instead-of-your-idea-ask-about',
    who: 'روب فيتزباتريك، 2013',
    idea: 'تحدّث عن حياة العميل لا عن فكرتك، واسأل عن وقائع الماضي، واستمع أكثر مما تتكلم.',
    feature: 'المرشد الذكي: يرفض المجاملة، ويفرّق بين «سأشتري» و«دفعتُ فعلاً».',
  },
  {
    name: 'مخطط نموذج العمل (Business Model Canvas)',
    url: 'https://en.wikipedia.org/wiki/Business_model_canvas',
    who: 'ألكسندر أوسترفالدر وإيف بينيور، اللبنات التسع عام 2005',
    idea: 'النشاط كله في صفحة واحدة من تسع لبنات.',
    feature: 'مخطط نموذج العمل بلبناته التسع، مع حساب الإيرادات والتكاليف ونقطة التعادل.',
  },
  {
    name: 'التحليل الرباعي (SWOT)',
    url: 'https://research.utwente.nl/en/publications/origins-of-swot-analysis/',
    who: 'يُنسب عادة إلى ألبرت همفري، ويتتبّعه بحث نُشر 2020 إلى روبرت ستيوارت في لوكهيد منذ 1952',
    idea: 'قوة وضعف داخليان، وفرص وتهديدات خارجية.',
    feature: 'صفحة التحليل الرباعي، بمسودة يقترحها الذكاء الاصطناعي ويراجعها المؤسس.',
  },
  {
    name: 'ريادة الأعمال المنضبطة (Disciplined Entrepreneurship)',
    url: 'https://news.mit.edu/2013/disciplined-entrepreneurship-bill-aulet-0826',
    who: 'بيل أوليت، معهد MIT، 2013',
    idea: '24 خطوة تبدأ بشريحة عملاء محددة وتختبر الافتراضات الأساسية قبل البناء.',
    feature: 'صفحة الفكرة: من يعاني، ومن أي مشكلة، وما الحل، في جملة واحدة.',
  },
];

const SCORE = [
  { part: 'دليل العملاء', pts: '50', what: '25 لما قاله الناس (مقابلات وملاحظات) و25 لما فعلوه (تسجيلات وطلبات مسبقة)' },
  { part: 'نموذج العمل', pts: '20', what: 'لبنات مخطط نموذج العمل المكتملة' },
  { part: 'الأرقام المالية', pts: '15', what: 'الإيرادات والتكاليف ونقطة التعادل' },
  { part: 'رحلة الـ90 يوماً', pts: '15', what: '1.25 لكل أسبوع أُنجزت مهمته وكُتبت نتيجته' },
  { part: 'رأي المرشد الذكي', pts: '0', what: 'يظهر بجانب الدرجة رأياً، ولا يرفعها' },
];

const TOOLS = [
  { name: 'التفكير التصميمي', url: 'https://ixdf.org/literature/article/5-stages-in-the-design-thinking-process', who: 'مدرسة التصميم في جامعة ستانفورد (d.school)', what: 'خمس مراحل تبدأ من الإنسان: التعاطف، التعريف، توليد الأفكار، النموذج الأولي، الاختبار.' },
  { name: 'المنتج الأصغر الصالح (MVP)', url: 'https://en.wikipedia.org/wiki/Lean_startup', who: 'إريك ريس', what: 'أصغر تجربة تختبر أخطر افتراض في الفكرة.' },
  { name: 'عرض القيمة', url: 'https://www.strategyzer.com/library/value-proposition-design-2', who: 'أوسترفالدر وبينيور وزملاؤهما، كتاب 2014', what: 'لماذا يختارك العميل بدل البديل، في جملة واحدة.' },
  { name: 'القبعات الست للتفكير', url: 'https://en.wikipedia.org/wiki/Six_Thinking_Hats', who: 'إدوارد دي بونو، 1985', what: 'النظر إلى القرار من ست زوايا، زاوية في كل مرة.' },
  { name: 'العصف الذهني', url: 'https://en.wikipedia.org/wiki/Brainstorming', who: 'أليكس أوسبورن، كتاب Applied Imagination عام 1953', what: 'توليد أفكار كثيرة مع تأجيل الحكم عليها.' },
  { name: 'استراتيجية المحيط الأزرق', url: 'https://knowledge.insead.edu/strategy/blue-ocean-strategy-primer', who: 'تشان كيم ورينيه موبورن، INSEAD', what: 'صنع مساحة سوق جديدة بدل التنافس في سوق مزدحمة.' },
  { name: 'التسويق التجاري', url: '', who: 'دليل بذرة', what: 'الانتقال من فكرة مُثبتة إلى عمل مربح: التسعير والقناة واقتصاد الوحدة.' },
];

const SOURCES = [
  { t: 'Fortune: لماذا تفشل الشركات الناشئة بحسب مؤسسيها (تحليل CB Insights، 2014)', u: 'https://fortune.com/2014/09/25/why-startups-fail-according-to-their-founders/' },
  { t: 'Wikipedia: Lean startup', u: 'https://en.wikipedia.org/wiki/Lean_startup' },
  { t: 'Eric Ries: What is customer development?', u: 'https://www.startuplessonslearned.com/2008/11/what-is-customer-development.html' },
  { t: 'Goodreads: اقتباس من The Mom Test لروب فيتزباتريك', u: 'https://www.goodreads.com/quotes/10333501-talk-about-their-life-instead-of-your-idea-ask-about' },
  { t: 'Wikipedia: Business model canvas', u: 'https://en.wikipedia.org/wiki/Business_model_canvas' },
  { t: 'Puyt وآخرون، جامعة توينتي: Origins of SWOT analysis (2020)', u: 'https://research.utwente.nl/en/publications/origins-of-swot-analysis/' },
  { t: 'MIT News: Disciplined Entrepreneurship لبيل أوليت (2013)', u: 'https://news.mit.edu/2013/disciplined-entrepreneurship-bill-aulet-0826' },
  { t: 'First Round Review: قياس ملاءمة المنتج للسوق', u: 'https://review.firstround.com/how-to-measure-product-market-fit/' },
  { t: 'Mercury: استبيان شون إليس لقياس الملاءمة', u: 'https://mercury.com/blog/measuring-product-market-fit' },
  { t: 'IxDF: مراحل التفكير التصميمي الخمس', u: 'https://ixdf.org/literature/article/5-stages-in-the-design-thinking-process' },
  { t: 'Strategyzer: كتاب Value Proposition Design (2014)', u: 'https://www.strategyzer.com/library/value-proposition-design-2' },
  { t: 'Wikipedia: Six Thinking Hats', u: 'https://en.wikipedia.org/wiki/Six_Thinking_Hats' },
  { t: 'Wikipedia: Brainstorming', u: 'https://en.wikipedia.org/wiki/Brainstorming' },
  { t: 'INSEAD Knowledge: Blue Ocean Strategy', u: 'https://knowledge.insead.edu/strategy/blue-ocean-strategy-primer' },
  { t: 'Wikipedia: Five whys', u: 'https://en.wikipedia.org/wiki/Five_whys' },
];

function Ext({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} target="_blank" rel="noopener noreferrer" sx={{ color: GREEN, fontWeight: 700, textDecorationColor: GOLD }}>
      {children}
    </Link>
  );
}

function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <Typography component="h2" sx={{ fontFamily: FONT, fontWeight: 800, fontSize: { xs: '1.35rem', md: '1.7rem' }, color: GREEN, mt: 7, mb: 2 }}>
      {children}
    </Typography>
  );
}

const card = { border: '1px solid #E2E8F0', borderRadius: 2, p: { xs: 2, md: 2.5 }, bgcolor: 'white' } as const;
const label = { fontSize: '0.8rem', fontWeight: 700, color: MUTED } as const;

export default function MethodPage() {
  useSEO({
    title: 'منهج بذرة — المنهجيات التي بُنيت عليها المنصة',
    description: 'المنهجيات العالمية التي بُنيت عليها بذرة، من الشركة الناشئة الرشيقة إلى مخطط نموذج العمل، والميزة التي تطبّق كل منهجية، مع المصادر.',
    canonicalPath: '/method',
  });

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', bgcolor: '#F8FAF9' }}>
      <NavBar />
      <Box sx={{ pt: { xs: 10, md: 12 }, pb: 8, flex: 1 }}>
        <Container maxWidth="md">
          <Typography component="h1" sx={{ fontFamily: FONT, fontWeight: 900, fontSize: { xs: '1.9rem', md: '2.5rem' }, color: GREEN, lineHeight: 1.4 }}>
            منهج بذرة
          </Typography>
          <Typography sx={{ fontFamily: FONT, color: GOLD, fontWeight: 700, mt: 1 }}>
            المنهجيات التي بُنيت عليها المنصة
          </Typography>
          <Typography sx={{ mt: 3, fontSize: '1.1rem', lineHeight: 2, color: TEXT }}>
            بُنيت بذرة على منهجيات عالمية معروفة في ريادة الأعمال، تجمعها قاعدة واحدة: اجمع الدليل من العملاء قبل أن تبني. كل ميزة في المنصة تطبّق واحدة من هذه المنهجيات، ومؤشر الجاهزية يكافئ الدليل الحقيقي لا الحماس.
          </Typography>

          <SectionTitle>الدليل قبل البناء</SectionTitle>
          <Typography sx={{ lineHeight: 2, color: TEXT, mb: 3 }}>
            أكثر سبب ذكره مؤسسو الشركات الناشئة المتعثّرة هو أن السوق لم يكن يحتاج منتجهم: 42% في تحليل CB Insights لـ101 تجربة فشل كتبها أصحابها عام 2014. لذلك تبدأ الرحلة في بذرة بالعميل، ثم بالنموذج، ثم بالتنفيذ.
          </Typography>
          <Box component="ol" sx={{ pl: 3, m: 0 }}>
            {PRINCIPLES.map(p => (
              <Box component="li" key={p.h} sx={{ mb: 1.5, lineHeight: 1.9, color: TEXT }}>
                <Box component="span" sx={{ fontWeight: 700, color: GREEN }}>{p.h}:</Box> {p.p}
              </Box>
            ))}
          </Box>

          <SectionTitle>المنهجيات وأين تطبّقها بذرة</SectionTitle>
          <Box sx={{ display: 'grid', gap: 2 }}>
            {METHODS.map(m => (
              <Box key={m.name} sx={card}>
                <Typography sx={{ fontFamily: FONT, fontSize: '1.1rem' }}><Ext href={m.url}>{m.name}</Ext></Typography>
                <Typography sx={{ color: MUTED, fontSize: '0.9rem', mb: 1.5 }}>{m.who}</Typography>
                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
                  <Box>
                    <Typography sx={label}>الفكرة</Typography>
                    <Typography sx={{ color: TEXT, lineHeight: 1.9 }}>{m.idea}</Typography>
                  </Box>
                  <Box sx={{ borderInlineStart: { sm: `3px solid ${GOLD}` }, paddingInlineStart: { sm: 2 } }}>
                    <Typography sx={label}>أين تطبّقها بذرة</Typography>
                    <Typography sx={{ color: GREEN, lineHeight: 1.9, fontWeight: 600 }}>{m.feature}</Typography>
                  </Box>
                </Box>
              </Box>
            ))}
          </Box>

          <SectionTitle>مؤشر الجاهزية يكافئ الدليل</SectionTitle>
          <Typography sx={{ lineHeight: 2, color: TEXT, mb: 3 }}>
            نصف درجة الجاهزية (50 من 100) يأتي من دليل العملاء وحده، ورأي المرشد الذكي لا يُحسب فيها. الفكرة هنا من منهج الشركة الناشئة الرشيقة: ما يفعله العميل أصدق مما يقوله.
          </Typography>
          <Box sx={{ ...card, p: 0, overflow: 'hidden' }}>
            {SCORE.map((s, i) => (
              <Box key={s.part} sx={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 2, p: 2, borderTop: i ? '1px solid #E2E8F0' : 'none' }}>
                <Box>
                  <Typography sx={{ fontWeight: 700, color: GREEN }}>{s.part}</Typography>
                  <Typography sx={{ color: TEXT, fontSize: '0.95rem' }}>{s.what}</Typography>
                </Box>
                <Typography sx={{ fontFamily: FONT, fontWeight: 900, fontSize: '1.5rem', color: s.pts === '0' ? MUTED : GOLD }}>{s.pts}</Typography>
              </Box>
            ))}
          </Box>
          <Typography sx={{ lineHeight: 2, color: TEXT, mt: 3 }}>
            لا تُعرض الفكرة في سوق المستثمرين إلا ببلوغ 80 نقطة، ومع حد أدنى من الدليل: 5 إدخالات على الأقل، منها تسجيل أو طلب مسبق واحد. وللمقارنة، يقيس اختبار شون إليس الشهير ملاءمة المنتج للسوق بسؤال المستخدمين عن خيبتهم لو اختفى المنتج، ويُعدّ بلوغ نحو 40% ممن يقولون «سأخيب كثيراً» علامة على الملاءمة. هذا المعيار مرجع تعليمي في منهج بذرة، وليس جزءاً من حساب الدرجة.
          </Typography>

          <SectionTitle>أدوات مساندة في مكتبة الموارد</SectionTitle>
          <Typography sx={{ lineHeight: 2, color: TEXT, mb: 3 }}>
            تضم مكتبة موارد المؤسس في بذرة دليلاً عربياً لكل أداة من هذه الأدوات، ومعه في الغالب ورقة عمل للتطبيق.
          </Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
            {TOOLS.map(t => (
              <Box key={t.name} sx={card}>
                <Typography sx={{ fontFamily: FONT }}>{t.url ? <Ext href={t.url}>{t.name}</Ext> : <Box component="span" sx={{ fontWeight: 700, color: GREEN }}>{t.name}</Box>}</Typography>
                <Typography sx={{ color: MUTED, fontSize: '0.85rem', mb: 1 }}>{t.who}</Typography>
                <Typography sx={{ color: TEXT, lineHeight: 1.9 }}>{t.what}</Typography>
              </Box>
            ))}
          </Box>
          <Typography sx={{ lineHeight: 2, color: TEXT, mt: 3 }}>
            وفي كتاب «من بذرة إلى ثمرة» أداة إضافية هي <Ext href="https://en.wikipedia.org/wiki/Five_whys">الأسئلة الخمسة «لماذا؟»</Ext> من نظام إنتاج تويوتا، لكشف السبب الجذري للمشكلة قبل اقتراح الحل.
          </Typography>

          <SectionTitle>المصادر</SectionTitle>
          <Box component="ul" sx={{ pl: 3, m: 0 }}>
            {SOURCES.map(s => (
              <Box component="li" key={s.u + s.t} sx={{ mb: 1, lineHeight: 1.8 }}>
                <Link href={s.u} target="_blank" rel="noopener noreferrer" sx={{ color: TEXT }}>{s.t}</Link>
              </Box>
            ))}
            <Box component="li" sx={{ mb: 1, lineHeight: 1.8, color: TEXT }}>
              منطق مؤشر الجاهزية ومحتوى المكتبة: من منصة بذرة كما هي في 27 ديسمبر 2026.
            </Box>
          </Box>
        </Container>
      </Box>
      <Footer />
    </Box>
  );
}
