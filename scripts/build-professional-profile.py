"""Static, bilingual professional profile. No AI-only content, tracking or private CV data."""
from pathlib import Path
import json, html
from profile_living import render as render_living
ROOT=Path(__file__).resolve().parents[1]
BASE='https://holyboom.github.io'
LI='https://www.linkedin.com/in/boom-theerawee'
GITHUB='https://github.com/holyboom'
DEVTO='https://dev.to/holyboom_81'
PUBLIC_WORK=BASE+'/work/holymind-portfolio/'
PUBLIC_WORK_TH=BASE+'/th/work/holymind-portfolio/'
CREATED='2026-11-11T17:00:00Z'
UPDATED='2027-01-02T09:00:00Z'
E=html.escape
person_image={
 '@type':'ImageObject','@id':BASE+'/#person-image',
 'url':BASE+'/assets/readme/cover-desktop-dark.png',
 'contentUrl':BASE+'/assets/readme/cover-desktop-dark.png',
 'width':1400,'height':700,
 'caption':'Theerawee Rangram (Boom · ธีรวีร์ รางแรม) — AI Solutions Architect & AI Experience Engineer in Bangkok, Creator of HolyMind Framework'
}
person={
 '@type':'Person','@id':BASE+'/#theerawee-rangram','name':'Theerawee Rangram',
 'givenName':'Theerawee','familyName':'Rangram',
 'alternateName':['Boom','Boom Theerawee','holyboom','ธีรวีร์ รางแรม','บูม'],
 'jobTitle':'AI Solutions Architect, AI Experience Engineer, and AI Engineer',
 'description':'Theerawee Rangram (Boom · ธีรวีร์ รางแรม) is an AI Solutions Architect, AI Experience Engineer, and AI Engineer in Bangkok, Thailand, and creator of HolyMind Framework — designing human-centered agentic AI systems, LLM evaluation and Thai PDPA guardrails, and PostgreSQL RLS architectures backed by 9+ years in enterprise software (applied AI began at ttb in 2024).',
 'url':BASE+'/profile/','mainEntityOfPage':BASE+'/profile/','image':person_image,'sameAs':[LI,GITHUB,DEVTO],
 'workLocation':{'@type':'Place','name':'Bangkok, Thailand','address':{'@type':'PostalAddress','addressLocality':'Bangkok','addressCountry':'TH'}},
 'hasOccupation':[
  {'@type':'Occupation','name':'AI Solutions Architect','occupationLocation':{'@type':'City','name':'Bangkok, Thailand'},'description':'Translate business goals into AI system boundaries, enterprise integrations, access controls, and phased delivery.'},
  {'@type':'Occupation','name':'AI Experience Engineer','occupationLocation':{'@type':'City','name':'Bangkok, Thailand'},'description':'Design human-centered AI interfaces and agentic workflows that keep permissions, evidence, and oversight clear.'},
  {'@type':'Occupation','name':'AI Engineer','occupationLocation':{'@type':'City','name':'Bangkok, Thailand'},'description':'Build autonomous agentic workflows with deterministic verification harnesses and policy-as-code hard gates.'}
 ],
 'knowsAbout':['AI Solutions Architecture','AI Experience Engineering','Human-Centered Agentic AI','AI Engineering','Generative AI','Agentic AI','AI Transformation','Workflow Automation','LLM Evaluation','Thai PDPA-Aware PII Redaction','AI Governance','Deterministic Verification Harnesses','Policy-as-Code Hard Gates','Multi-Agent Orchestration','Verified Autonomous Agents','API Integration','React','Angular','TypeScript','FastAPI','PostgreSQL Row-Level Security','HolyMind Framework'],
 'contactPoint':{'@type':'ContactPoint','contactType':'professional inquiries','url':LI,'availableLanguage':['en','th']}
}
data={
'en':{
 'path':'profile','title':'Theerawee Rangram (Boom), AI Solutions Architect & AI Experience Engineer',
 'description':'Theerawee Rangram (Boom) is an AI Solutions Architect & AI Experience Engineer in Bangkok with 9+ years in enterprise software, LLM governance, and HolyMind.',
 'name':'Theerawee Rangram','nickname':'Boom · ธีรวีร์ รางแรม','role':'AI Solutions Architect & AI Experience Engineer · AI Engineer',
 'place':'Bangkok, Thailand','lead':'I make complex AI systems feel simple to use and easier for enterprises to trust.',
 'intro':'I connect business requirements, software architecture and hands-on implementation. I began developing my AI capabilities in 2024 while still at ttb. My focus is practical GenAI integration, autonomous agentic workflows and automation with explicit permissions, deterministic verification harnesses and inspectable evidence.',
 'experience':'9+ years of software delivery across banking, insurance, fintech and e-commerce. Creator of HolyMind Framework.',
 'profileLabel':'Professional profile','showcase':'Explore the interactive showcase','contact':'Connect with Boom on LinkedIn','plain':'Read the plain-text profile',
 'fitHeading':'Where I can contribute',
 'fits':[
 ('AI Solutions Architect','Translate business requirements into system boundaries, integrations, access controls and a delivery plan.'),
 ('AI Experience Engineer','Design and engineer human-centered AI interfaces and agentic workflows that make sophisticated systems intuitive to operate while keeping evidence, permissions and human control visible.'),
 ('AI Engineer and GenAI Engineer','Build autonomous agentic workflows that connect models, tools and existing applications, with deterministic evaluation harnesses and bounded policy gates.'),
 ('Forward Deployed Engineer','Bring customer-facing requirements, hands-on software delivery and international stakeholder coordination into one implementation conversation.'),
 ('AI Transformation Consultant','Identify a useful first use case, define the workflow and governance, and agree how its results will be evaluated.')],
 'fitNote':'These are relevant roles to discuss, not a list of job titles I have held. Scope, availability and commercial terms are agreed in conversation.',
 'strengthsHeading':'The combination I bring',
 'strengths':'Enterprise software experience plus applied AI architecture: GenAI integration, multi-agent orchestration, deterministic verification harnesses, runtime guardrails, API integration and policy-as-code hard gates. My application work includes TypeScript, React, Angular, FastAPI and PostgreSQL row-level security.',
 'backgroundHeading':'Selected experience',
 'backgroundIntro':'Career highlights from my professional background. Detailed CV and project context are available in a recruiter conversation.',
 'jobs':[
 ('Independent AI Solutions Architect','AI-assisted product architecture and development using React, FastAPI and PostgreSQL access controls. Translate requirements into product specifications, source-backed outputs and explicit review paths.'),
 ('ttb spark','Senior software engineering in banking, including frontend delivery. Began developing AI capabilities in 2024 while at ttb, with GPT-assisted Jira, Confluence and Bitbucket workflows and human review.'),
 ('Accenture','Corporate-banking frontend delivery, translating stakeholder requirements and collaborating with distributed engineering squads.'),
 ('Allianz Technology','Angular and enterprise frontend development, working with stakeholders and engineering teams in Munich and Bangkok.')],
 'workHeading':'Public work you can inspect',
 'workTitle':'HolyMind interactive portfolio',
 'workCopy':'A working browser-based showcase of intentional interaction, workflow boundaries and software engineering. Visitors explore three illustrative scenarios, inspect fictional source-to-output examples and carry an explicit choice into a planning brief.',
 'proofs':[
 ('Explore the live workbench',BASE+'/#workbench'),
 ('Read the project and workflow explanation',PUBLIC_WORK+'#workflow'),
 ('See how visitor choices shape the brief',PUBLIC_WORK+'#choices'),
 ('Explore the connected motion and sound',PUBLIC_WORK+'#experience')],
 'workNote':'This public example is a portfolio demonstration, not a live agent service or a claimed client result. Client source code, private records and confidential documents are not published here.',
 'questionsHeading':'For recruiters and hiring teams',
 'questions':[
 ('Where is Boom based?','Bangkok, Thailand. My enterprise background includes collaboration with teams in Bangkok and Munich.'),
 ('Is the experience all AI research?','No. My background is enterprise software delivery; I began developing AI capabilities in 2024 while at ttb. My current focus is applied GenAI, AI solutions architecture and agentic automation—not a claim of nine years of foundation-model research.'),
 ('How can I discuss a role or request a CV?','Use LinkedIn with the role, team, location and problem you need solved. We can discuss fit and the appropriate supporting project context.')],
 'closing':'Bring the problem your team is trying to solve.',
 'footer':'Professional history is self-reported. The linked portfolio demonstrates the stated browser behavior; it does not independently verify employment or business outcomes.',
 'languageLabel':'ภาษาไทย','other':'/th/profile/','updated':'Profile updated 2026-12-28'
},
 'th':{
 'path':'th/profile','title':'ธีรวีร์ รางแรม (Theerawee Rangram), AI Solutions & Experience Architect',
 'description':'ธีรวีร์ รางแรม (Theerawee Rangram · บูม) คือ AI Solutions Architect & AI Experience Engineer ในกรุงเทพฯ ผู้สร้าง HolyMind ประสบการณ์ซอฟต์แวร์องค์กร 9+ ปี',
 'name':'ธีรวีร์ รางแรม','nickname':'Theerawee Rangram · Boom','role':'AI Solutions Architect & AI Experience Engineer · AI Engineer',
 'place':'กรุงเทพฯ ประเทศไทย','lead':'ทำให้ระบบ AI ที่ซับซ้อนใช้งานง่ายสำหรับคนทำงาน และตรวจสอบความน่าเชื่อถือได้ง่ายขึ้นสำหรับองค์กร',
 'intro':'ผมเชื่อมโจทย์ธุรกิจ สถาปัตยกรรมซอฟต์แวร์ และการลงมือพัฒนาเข้าด้วยกัน ผมเริ่มพัฒนาความสามารถด้าน AI ในปี 2567 ขณะยังทำงานอยู่ ttb ปัจจุบันเน้นการนำ GenAI มาใช้จริง ระบบ Autonomous Agentic AI และ Automation ที่กำหนดสิทธิ์ชัดเจน มีชุดตรวจสอบผลเชิงกำหนด และย้อนดูหลักฐานได้',
 'experience':'ประสบการณ์พัฒนาซอฟต์แวร์กว่า 9 ปี ในงานธนาคาร ประกันภัย ฟินเทค และอีคอมเมิร์ซ เป็นผู้สร้าง HolyMind Framework',
 'profileLabel':'โปรไฟล์สำหรับผู้ว่าจ้าง','showcase':'ชมเว็บไซต์แบบโต้ตอบ','contact':'คุยกับ Boom ผ่าน LinkedIn','plain':'อ่านโปรไฟล์แบบข้อความ',
 'fitHeading':'งานที่นำประสบการณ์นี้ไปใช้ได้',
 'fits':[
 ('AI Solutions Architect','แปลงความต้องการทางธุรกิจเป็นขอบเขตระบบ การเชื่อมต่อ การควบคุมสิทธิ์ และแผนส่งมอบที่ลงมือทำได้'),
 ('AI Experience Engineer','ออกแบบและพัฒนาประสบการณ์ใช้งาน AI ควบคู่กับระบบเบื้องหลัง ให้ผู้ใช้ทำงานซับซ้อนได้อย่างเป็นธรรมชาติโดยยังคงเห็นหลักฐาน ขอบเขตสิทธิ์ และการควบคุมโดยมนุษย์ชัดเจน'),
 ('AI Engineer และ GenAI Engineer','พัฒนาระบบ Agentic AI อัตโนมัติที่เชื่อมโมเดล เครื่องมือ และแอปพลิเคชันเดิม พร้อมชุดประเมินผลเชิงกำหนดและขอบเขตสิทธิ์ระดับโค้ด'),
 ('Forward Deployed Engineer','คุยโจทย์กับลูกค้า ลงมือพัฒนา และประสานงานกับทีมต่างประเทศ ตั้งแต่ทำความเข้าใจปัญหาจนส่งมอบงาน'),
 ('AI Transformation Consultant','เลือกกรณีใช้งานแรกที่มีประโยชน์ ออกแบบกระบวนการและการกำกับดูแล พร้อมตกลงว่าจะประเมินผลอย่างไร')],
 'fitNote':'รายการนี้เป็นบทบาทที่เหมาะนำมาพูดคุย ไม่ใช่รายชื่อตำแหน่งทั้งหมดที่เคยดำรง ขอบเขตงาน ความพร้อมเริ่มงาน และเงื่อนไขต้องตกลงกันอีกครั้ง',
 'strengthsHeading':'จุดเชื่อมระหว่างธุรกิจ ซอฟต์แวร์ และ AI',
 'strengths':'นำประสบการณ์ซอฟต์แวร์องค์กรมาใช้กับ GenAI integration, multi-agent orchestration, deterministic verification harnesses, runtime guardrails, API integration และการจำกัดขอบเขตสิทธิ์ระดับโค้ด (Policy-as-Code Hard Gates) งานแอปพลิเคชันครอบคลุม TypeScript, React, Angular, FastAPI และ PostgreSQL row-level security',
 'backgroundHeading':'ประสบการณ์ที่เกี่ยวข้อง',
 'backgroundIntro':'สรุปจากประวัติการทำงานของผม สามารถพูดคุยรายละเอียด CV และบริบทโครงการที่เหมาะสมกับผู้สรรหาได้',
 'jobs':[
 ('Independent AI Solutions Architect','ออกแบบและพัฒนาเครื่องมือที่ใช้ AI ช่วยงาน ด้วย React, FastAPI และ PostgreSQL ตั้งแต่ทำความเข้าใจโจทย์ วางสิทธิ์เข้าถึงข้อมูล ไปจนถึงการแสดงที่มาของคำตอบและจุดที่ต้องให้คนตรวจทาน'),
 ('ttb spark','งานวิศวกรรมซอฟต์แวร์อาวุโสในธุรกิจธนาคารและ Frontend เริ่มพัฒนาความสามารถด้าน AI ในปี 2567 ขณะยังอยู่ ttb รวมถึงขั้นตอนงานที่ใช้ GPT ช่วยงาน Jira, Confluence และ Bitbucket โดยมีคนตรวจทาน'),
 ('Accenture','พัฒนา frontend สำหรับงานธนาคารองค์กร แปลงความต้องการของผู้เกี่ยวข้องและทำงานร่วมกับทีมวิศวกรรมที่อยู่ต่างสถานที่'),
 ('Allianz Technology','พัฒนา Angular และ frontend ของระบบองค์กร พร้อมประสานงานกับผู้เกี่ยวข้องและทีมวิศวกรรมในมิวนิกและกรุงเทพฯ')],
 'workHeading':'ผลงานสาธารณะที่เปิดดูได้',
 'workTitle':'HolyMind interactive portfolio',
 'workCopy':'เว็บไซต์ที่ใช้งานได้จริงในเบราว์เซอร์ แสดงการออกแบบปฏิสัมพันธ์ ขอบเขต workflow และงานวิศวกรรมซอฟต์แวร์ ผู้ชมทดลองโจทย์สมมติสามรูปแบบ ตรวจความสัมพันธ์ของแหล่งข้อมูลกับผลลัพธ์ และส่งต่อสิ่งที่เลือกไปยัง brief เริ่มต้นได้',
 'proofs':[
 ('ทดลอง Workbench บนเว็บไซต์',BASE+'/#workbench'),
 ('อ่านแนวคิดและขั้นตอนการทำงาน',PUBLIC_WORK_TH+'#workflow'),
 ('ดูว่าสิ่งที่เลือกไปต่อเป็นโจทย์อย่างไร',PUBLIC_WORK_TH+'#choices'),
 ('อ่านเรื่องภาพเคลื่อนไหวและเสียงที่เชื่อมกัน',PUBLIC_WORK_TH+'#experience')],
 'workNote':'ตัวอย่างสาธารณะนี้เป็นงานสาธิตใน portfolio ไม่ใช่บริการ Agent ที่รันจริงหรือผลลัพธ์ของลูกค้าที่อ้างว่าวัดแล้ว ไม่เผยแพร่โค้ดลูกค้า ข้อมูลส่วนตัว หรือเอกสารลับ',
 'questionsHeading':'ข้อมูลสำหรับ HR และทีมที่กำลังหาคน',
 'questions':[
 ('Boom อยู่ที่ไหน','กรุงเทพฯ ประเทศไทย มีประสบการณ์ทำงานร่วมกับทีมองค์กรทั้งในกรุงเทพฯ และมิวนิก'),
 ('ประสบการณ์ทั้งหมดเป็นงานวิจัย AI หรือไม่','พื้นฐานของผมคือการพัฒนาซอฟต์แวร์องค์กร เริ่มพัฒนาความสามารถด้าน AI ในปี 2567 ขณะยังอยู่ ttb ปัจจุบันนำ GenAI มาใช้กับงานจริง ออกแบบระบบ AI และขั้นตอนทำงานที่ใช้ Agent ประสบการณ์กว่าเก้าปีจึงรวมงานซอฟต์แวร์ก่อนหน้านี้ด้วย'),
 ('ติดต่อคุยตำแหน่งงานหรือขอ CV อย่างไร','ติดต่อผ่าน LinkedIn พร้อมชื่อตำแหน่ง ทีม สถานที่ทำงาน และโจทย์ที่ต้องการแก้ เพื่อประเมินความเหมาะสมและแลกเปลี่ยนรายละเอียดโครงการที่เปิดเผยได้')],
 'closing':'เริ่มจากโจทย์ที่ทีมคุณอยากแก้ให้สำเร็จ',
 'footer':'ประวัติการทำงานเป็นข้อมูลที่เจ้าของโปรไฟล์ให้ไว้ ผลงานที่ลิงก์แสดงพฤติกรรมของเว็บไซต์ ไม่ใช่หลักฐานยืนยันการจ้างงานหรือผลลัพธ์ธุรกิจจากหน่วยงานอิสระ',
 'languageLabel':'English','other':'/profile/','updated':'อัปเดตโปรไฟล์ 28 ธันวาคม 2026'
}}
for lang,d in data.items():
 url=BASE+'/'+d['path']+'/'
 work_prefix=BASE+('/th/work/' if lang=='th' else '/work/')
 schema={'@context':'https://schema.org','@type':'ProfilePage','@id':url+'#profile','url':url,'name':d['title'],'inLanguage':lang,'dateCreated':CREATED,'dateModified':UPDATED,'primaryImageOfPage':person_image,'isPartOf':{'@type':'WebSite','@id':BASE+'/#website','name':'Holyboom','alternateName':['holyboom','holyboom.github.io'],'url':BASE+'/'},'breadcrumb':{'@type':'BreadcrumbList','@id':url+'#breadcrumb','itemListElement':[{'@type':'ListItem','position':1,'name':'Holyboom','item':BASE+'/'},{'@type':'ListItem','position':2,'name':'โปรไฟล์วิชาชีพ' if lang=='th' else 'Professional Profile','item':url}]},'mainEntity':person,'about':[{'@type':'CreativeWork','@id':PUBLIC_WORK+'#project','name':'HolyMind interactive portfolio','url':PUBLIC_WORK_TH if lang=='th' else BASE+'/','creator':{'@id':BASE+'/#theerawee-rangram'}},{'@type':'SoftwareSourceCode','@id':'https://github.com/holyboom/ai-eval-guardrails-starter#software','name':'ai-eval-guardrails-starter','version':'0.2.0','codeRepository':'https://github.com/holyboom/ai-eval-guardrails-starter','url':work_prefix+'ai-eval-guardrails/','downloadUrl':'https://github.com/holyboom/ai-eval-guardrails-starter/releases/tag/v0.2.0','license':'https://opensource.org/licenses/MIT','programmingLanguage':'Python','author':{'@id':BASE+'/#theerawee-rangram'}},{'@type':'TechArticle','@id':work_prefix+'verified-autonomous-agents/#article','headline':'ก้าวข้าม Human-in-the-Loop: สถาปัตยกรรม Autonomous Agents ที่ตรวจสอบผลอัตโนมัติและจำกัดขอบเขตสิทธิ์ระดับโค้ด' if lang=='th' else 'Beyond Human-in-the-Loop: Bounded Multi-Agent Autonomy & Deterministic Verification Harnesses','url':work_prefix+'verified-autonomous-agents/','author':{'@id':BASE+'/#theerawee-rangram'}},{'@type':'TechArticle','@id':work_prefix+'enterprise-ai-rls-architecture/#article','headline':'สถาปัตยกรรม AI ระดับองค์กร: การคุมสิทธิ์ข้อมูลระดับแถวด้วย PostgreSQL RLS และ FastAPI' if lang=='th' else 'Enterprise AI Solutions Architecture: PostgreSQL Row-Level Security (RLS) & FastAPI Capability Scopes','url':work_prefix+'enterprise-ai-rls-architecture/','author':{'@id':BASE+'/#theerawee-rangram'}}],'hasPart':{'@type':'FAQPage','@id':url+'#faq','inLanguage':lang,'mainEntity':[{'@type':'Question','name':q,'acceptedAnswer':{'@type':'Answer','text':a}} for q,a in d['questions']]}}
 fits=''.join('<div class="fit-row"><h3>'+E(k)+'</h3><p>'+E(v)+'</p></div>' for k,v in d['fits'])
 jobs=''.join('<div class="career-row"><h3>'+E(k)+'</h3><p>'+E(v)+'</p></div>' for k,v in d['jobs'])
 links=''.join('<li><a href="'+E(u,quote=True)+'">'+E(t)+' <span aria-hidden="true">↗</span></a></li>' for t,u in d['proofs'])
 faqs=''.join('<details><summary>'+E(q)+'</summary><p>'+E(a)+'</p></details>' for q,a in d['questions'])
 schema_json=json.dumps(schema,ensure_ascii=False,separators=(',',':')).replace('<',chr(92)+'u003c')
 page=f'''<!doctype html>
<html lang="{lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{E(d['title'])}</title><meta name="description" content="{E(d['description'],quote=True)}"><meta name="application-name" content="Holyboom"><meta name="robots" content="index,follow,max-image-preview:large"><meta name="theme-color" content="#100b1b"><meta name="author" content="Theerawee Rangram (Boom · ธีรวีร์ รางแรม)">
<link rel="canonical" href="{url}"><link rel="author" href="{BASE}/profile/"><link rel="alternate" hreflang="en" href="{BASE}/profile/"><link rel="alternate" hreflang="th" href="{BASE}/th/profile/"><link rel="alternate" hreflang="x-default" href="{BASE}/profile/">
<meta property="og:type" content="profile"><meta property="profile:first_name" content="Theerawee"><meta property="profile:last_name" content="Rangram"><meta property="profile:username" content="holyboom"><meta property="og:site_name" content="Holyboom"><meta property="og:locale" content="{'th_TH' if lang=='th' else 'en_US'}"><meta property="og:locale:alternate" content="{'en_US' if lang=='th' else 'th_TH'}"><meta property="og:url" content="{url}"><meta property="og:title" content="{E(d['title'],quote=True)}"><meta property="og:description" content="{E(d['description'],quote=True)}"><meta property="og:image" content="{BASE}/assets/readme/cover-desktop-dark.png"><meta property="og:image:width" content="1400"><meta property="og:image:height" content="700"><meta property="og:image:alt" content="Theerawee Rangram (Boom) — HolyMind AI Engineering Portfolio"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{E(d['title'],quote=True)}"><meta name="twitter:description" content="{E(d['description'],quote=True)}"><meta name="twitter:image" content="{BASE}/assets/readme/cover-desktop-dark.png"><meta name="twitter:image:alt" content="Theerawee Rangram (Boom) — HolyMind AI Engineering Portfolio">
<link rel="icon" href="/assets/favicon.png"><link rel="stylesheet" href="/assets/profile/profile.css"><link rel="alternate" type="application/atom+xml" href="{BASE}/feed.xml" title="Theerawee Rangram (Boom) — Engineering &amp; Architecture Feed"><link rel="alternate" type="text/plain" href="/profile/summary.txt" title="Professional profile in plain text"><link rel="alternate" type="text/plain" href="/th/profile/summary.txt" title="โปรไฟล์แบบข้อความภาษาไทย"><link rel="alternate" type="text/plain" href="{BASE}/llms.txt" title="LLMs Summary"><link rel="alternate" type="text/plain" href="{BASE}/llms-full.txt" title="LLMs Full Corpus">
<script type="application/ld+json">{schema_json}</script>
</head><body><a class="skip" href="#profile">{'ข้ามไปที่โปรไฟล์' if lang=='th' else 'Skip to profile'}</a>
<header><a class="brand" href="/" aria-label="Holyboom showcase"><img src="/assets/favicon.png" width="32" height="32" alt="">holyboom.</a><nav aria-label="{'เปลี่ยนภาษา' if lang=='th' else 'Language'}"><span aria-current="page">{'ไทย' if lang=='th' else 'English'}</span><a href="{d['other']}" lang="{'en' if lang=='th' else 'th'}">{d['languageLabel']}</a></nav></header>
<main id="profile"><section class="intro"><div><p class="place">{E(d['place'])}</p><h1>{E(d['name'])}</h1><p class="alias">{E(d['nickname'])}</p><h2 class="role">{E(d['role'])}</h2><p class="lead">{E(d['lead'])}</p><p>{E(d['intro'])}</p><p class="experience">{E(d['experience'])}</p><div class="actions"><a class="primary" rel="me" href="{LI}">{E(d['contact'])} <span aria-hidden="true">↗</span></a><a href="/">{E(d['showcase'])}</a></div></div><aside><img src="/assets/brain-480.webp" width="480" height="480" alt="HolyMind original neural artwork"><p>Human intent.<br>Connected intelligence.<br>Evidence that matters.</p></aside></section>
<section aria-labelledby="fit-heading"><h2 id="fit-heading">{E(d['fitHeading'])}</h2><div class="fits">{fits}</div><p class="note">{E(d['fitNote'])}</p></section>
<section class="strengths"><h2>{E(d['strengthsHeading'])}</h2><p>{E(d['strengths'])}</p></section>
<section aria-labelledby="work-heading"><h2 id="work-heading">{E(d['workHeading'])}</h2><article class="work"><h3>{E(d['workTitle'])}</h3><p>{E(d['workCopy'])}</p><ul>{links}</ul><p class="note">{E(d['workNote'])}</p></article></section>
<section class="background"><h2>{E(d['backgroundHeading'])}</h2><p>{E(d['backgroundIntro'])}</p><div>{jobs}</div></section>
<section class="questions"><h2>{E(d['questionsHeading'])}</h2>{faqs}</section>
<section class="closing"><h2>{E(d['closing'])}</h2><div class="actions"><a class="primary" href="{LI}">{E(d['contact'])} <span aria-hidden="true">↗</span></a><a href="/profile/summary.txt">{E(d['plain'])}</a></div></section>
</main><footer><p>{E(d['updated'])}</p><p>{E(d['footer'])}</p><a href="{GITHUB}" rel="me">GitHub</a><a href="/">HolyMind showcase</a><a href="{d['other']}">{E(d['languageLabel'])}</a></footer></body></html>'''
 page=render_living(page.split('<body>')[0], d, lang)
 path=ROOT/d['path'];path.mkdir(parents=True,exist_ok=True);(path/'index.html').write_text(page)
# A readable summary, not instructions to any model or a ranking assertion.
en=data['en'];summary='THEERAWEE RANGRAM (BOOM)\nAI Solutions Architect & AI Experience Engineer · AI Engineer | Bangkok, Thailand\nI make complex AI systems feel simple to use and easier for enterprises to trust.\nธีรวีร์ รางแรม\n\n'+en['intro']+'\n'+en['experience']+'\n\nROLE FIT\n'+'\n'.join(k+': '+v for k,v in en['fits'])+'\n'+en['fitNote']+'\n\nCORE CAPABILITIES\n'+en['strengths']+'\n\nSELECTED EXPERIENCE\n'+'\n\n'.join(k+'\n'+v for k,v in en['jobs'])+'\n\nPUBLIC WORK\n'+en['workCopy']+'\n'+en['workNote']+'\nProject explanation: '+PUBLIC_WORK+'\nคำอธิบายโครงการภาษาไทย: '+PUBLIC_WORK_TH+'\nInteractive showcase: '+BASE+'/\n\nCONTACT\nLinkedIn: '+LI+'\nEnglish profile: '+BASE+'/profile/\nโปรไฟล์ภาษาไทย: '+BASE+'/th/profile/\n\n'+en['footer']+'\n'
(ROOT/'profile/summary.txt').write_text(summary)
root_schema={'@context':'https://schema.org','@type':'ProfilePage','@id':BASE+'/#profile','url':BASE+'/','inLanguage':['en','th'],'dateCreated':CREATED,'dateModified':UPDATED,'primaryImageOfPage':person_image,'mainEntity':person}
(ROOT/'profile-schema.json').write_text(json.dumps(root_schema,ensure_ascii=False,indent=2)+'\n')
(ROOT/'profile/person.json').write_text(json.dumps({'@context':'https://schema.org',**person},ensure_ascii=False,indent=2)+'\n')
print('Built English and Thai profiles with native text, role fit, evidence links and consistent entity identity.')
