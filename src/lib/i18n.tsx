import { createContext, useContext, useState, type ReactNode } from 'react'
type Lang = 'en' | 'te'
const T: Record<string, [string, string]> = {
  appName: ['e-Office Register', 'ఇ-ఆఫీస్ రిజిస్టర్'],
  tagline: ['Digital Inward, Outward & Letter Tracking', 'డిజిటల్ ఇన్‌వర్డ్, అవుట్‌వర్డ్ & లేఖల ట్రాకింగ్'],
  dashboard: ['Dashboard', 'డాష్‌బోర్డ్'], inward: ['Inward Register', 'ఇన్‌వర్డ్ రిజిస్టర్'], outward: ['Outward Register', 'అవుట్‌వర్డ్ రిజిస్టర్'],
  offices: ['Offices', 'కార్యాలయాలు'], sections: ['Sections', 'విభాగాలు'], designations: ['Designations', 'హోదాలు'], users: ['Users & Roles', 'వినియోగదారులు & పాత్రలు'], audit: ['Audit Log', 'ఆడిట్ లాగ్'],
  admin: ['Administration', 'నిర్వహణ'], registers: ['Registers', 'రిజిస్టర్లు'],
  signIn: ['Sign in', 'లాగిన్'], changePw: ['Change password', 'పాస్‌వర్డ్ మార్చండి'], newPw: ['New password (min 8 characters)', 'కొత్త పాస్‌వర్డ్ (కనీసం 8 అక్షరాలు)'], pwChanged: ['Password changed.', 'పాస్‌వర్డ్ మార్చబడింది.'], showPw: ['Show', 'చూపించు'], signUp: ['Create account', 'ఖాతా సృష్టించండి'], signOut: ['Sign out', 'లాగౌట్'], email: ['Email', 'ఇమెయిల్'], password: ['Password', 'పాస్‌వర్డ్'], fullName: ['Full name', 'పూర్తి పేరు'],
  haveAccount: ['Already have an account? Sign in', 'ఖాతా ఉందా? లాగిన్ చేయండి'], noAccount: ['New user? Create an account', 'కొత్త వినియోగదారా? ఖాతా సృష్టించండి'],
  checkMail: ['Account created. Check your email to confirm it, then sign in. An administrator must assign your role before you can see any records.', 'ఖాతా సృష్టించబడింది. మీ ఇమెయిల్‌లో నిర్ధారించి లాగిన్ చేయండి. రికార్డులు చూడాలంటే నిర్వాహకుడు మీకు పాత్ర కేటాయించాలి.'],
  noRole: ['Your account is active, but no role has been assigned yet. Please ask your office administrator to assign your role.', 'మీ ఖాతా సక్రియంగా ఉంది, కానీ ఇంకా పాత్ర కేటాయించలేదు. దయచేసి మీ కార్యాలయ నిర్వాహకుడిని సంప్రదించండి.'],
  totalInward: ['Total inward', 'మొత్తం ఇన్‌వర్డ్'], pending: ['Pending', 'పెండింగ్'], overdue: ['Overdue', 'గడువు మీరినవి'], totalOutward: ['Total outward', 'మొత్తం అవుట్‌వర్డ్'], closed: ['Disposed', 'పరిష్కరించినవి'],
  recent: ['Recent inward letters', 'ఇటీవలి ఇన్‌వర్డ్ లేఖలు'], search: ['Search', 'వెతకండి'], searchPh: ['D.No, letter no., subject, sender…', 'D.No, లేఖ సంఖ్య, విషయం, పంపినవారు…'],
  newInward: ['Register inward letter', 'ఇన్‌వర్డ్ లేఖ నమోదు'], newOutward: ['Register dispatch', 'డిస్పాచ్ నమోదు'],
  office: ['Office', 'కార్యాలయం'], year: ['Year', 'సంవత్సరం'], all: ['All', 'అన్నీ'], status: ['Status', 'స్థితి'], priority: ['Priority', 'ప్రాధాన్యం'],
  dno: ['D.No', 'D.No'], received: ['Received', 'అందిన తేదీ'], letterNo: ['Letter / Memo / GO No.', 'లేఖ / మెమో / GO సంఖ్య'], letterDate: ['Letter date', 'లేఖ తేదీ'], sender: ['Sender', 'పంపినవారు'], senderOffice: ['Sender office', 'పంపిన కార్యాలయం'],
  subject: ['Subject', 'విషయం'], refs: ['Reference numbers', 'సూచన సంఖ్యలు'], section: ['Section', 'విభాగం'], dueDate: ['Due date', 'గడువు తేదీ'], remarks: ['Remarks', 'వ్యాఖ్యలు'], confidential: ['Confidential', 'గోప్యమైనది'],
  dispatchNo: ['Dispatch No', 'డిస్పాచ్ సంఖ్య'], recipient: ['Recipient', 'అందుకునేవారు'], address: ['Address', 'చిరునామా'], dispatchDate: ['Dispatch date', 'డిస్పాచ్ తేదీ'], mode: ['Mode', 'విధానం'], postalNo: ['Postal tracking no.', 'పోస్టల్ ట్రాకింగ్ సంఖ్య'], replyTo: ['Reply to inward (tracking ID)', 'ఇన్‌వర్డ్‌కు జవాబు (ట్రాకింగ్ ID)'],
  save: ['Save', 'భద్రపరచు'], cancel: ['Cancel', 'రద్దు'], add: ['Add', 'చేర్చు'], edit: ['Edit', 'మార్చు'], loading: ['Loading…', 'లోడ్ అవుతోంది…'], empty: ['No records yet.', 'ఇంకా రికార్డులు లేవు.'], print: ['Print register', 'రిజిస్టర్ ముద్రించు'],
  prev: ['Previous', 'మునుపటి'], next: ['Next', 'తదుపరి'], of: ['of', '/'], code: ['Code', 'కోడ్'], name: ['Name', 'పేరు'], nameTe: ['Name (Telugu)', 'పేరు (తెలుగు)'], yearType: ['Register year', 'రిజిస్టర్ సంవత్సరం'],
  calendar: ['Calendar (Jan–Dec)', 'క్యాలెండర్ (జన–డిసె)'], financial: ['Financial (Apr–Mar)', 'ఆర్థిక (ఏప్రి–మార్చి)'], active: ['Active', 'సక్రియం'], rank: ['Order', 'క్రమం'],
  role: ['Role', 'పాత్ర'], roles: ['Roles', 'పాత్రలు'], grant: ['Assign role', 'పాత్ర కేటాయించు'], remove: ['Remove', 'తొలగించు'], employee: ['Employee', 'ఉద్యోగి'], designation: ['Designation', 'హోదా'], empCode: ['Employee code', 'ఉద్యోగి కోడ్'], phone: ['Phone', 'ఫోన్'],
  when: ['When', 'ఎప్పుడు'], who: ['Who', 'ఎవరు'], action: ['Action', 'చర్య'], table: ['Record', 'రికార్డు'], registered: ['Registered', 'నమోదైంది'],
  dark: ['Dark', 'డార్క్'], light: ['Light', 'లైట్'], required: ['Sender and subject are required.', 'పంపినవారు, విషయం తప్పనిసరి.'], savedOk: ['Saved.', 'భద్రపరచబడింది.'],
  phase: ['Upload a letter or take a photo to fill the entry automatically. Forwarding and tracking arrive in the next phases.', 'లేఖను అప్‌లోడ్ చేసి లేదా ఫోటో తీసి నమోదు వివరాలు ఆటోమేటిక్‌గా నింపండి. ఫార్వర్డింగ్, ట్రాకింగ్ తదుపరి దశల్లో వస్తాయి.'],
  r_super_admin: ['Super Admin', 'సూపర్ అడ్మిన్'], r_office_admin: ['Office Admin', 'కార్యాలయ అడ్మిన్'], r_inward_clerk: ['Inward Clerk', 'ఇన్‌వర్డ్ క్లర్క్'], r_outward_clerk: ['Outward Clerk', 'అవుట్‌వర్డ్ క్లర్క్'], r_officer: ['Officer', 'అధికారి'], r_section_employee: ['Section Employee', 'విభాగ ఉద్యోగి'], r_auditor: ['Read-only Auditor', 'ఆడిటర్ (చదవడం మాత్రమే)'],
  p_normal: ['Normal', 'సాధారణ'], p_urgent: ['Urgent', 'అత్యవసరం'], p_most_urgent: ['Most urgent', 'అతి అత్యవసరం'],
  s_registered: ['Registered', 'నమోదైంది'], s_forwarded: ['Forwarded', 'ఫార్వర్డ్'], s_received: ['Received', 'అందింది'], s_acknowledged: ['Acknowledged', 'అంగీకరించారు'], s_returned: ['Returned', 'తిరిగి పంపారు'], s_in_progress: ['In progress', 'ప్రగతిలో'], s_closed: ['Closed', 'మూసివేశారు'], s_reopened: ['Reopened', 'మళ్లీ తెరిచారు'],
  upTitle: ['Upload the letter — fields fill automatically', 'లేఖను అప్‌లోడ్ చేయండి — వివరాలు ఆటోమేటిక్‌గా నిండుతాయి'],
  upHint: ['PDF or photo. The letter is read on this device only; check the filled fields before saving.', 'PDF లేదా ఫోటో. లేఖను ఈ పరికరంలోనే చదువుతుంది; సేవ్ చేసే ముందు నింపిన వివరాలు సరిచూడండి.'],
  upLetter: ['Upload letter', 'లేఖ అప్‌లోడ్'], manualEntry: ['Type manually', 'చేతితో నమోదు'], upFile: ['Upload PDF / image', 'PDF / చిత్రం అప్‌లోడ్'], upCam: ['Take photo', 'ఫోటో తీయండి'],
  x_reading: ['Reading the letter…', 'లేఖను చదువుతోంది…'], x_ocrLoad: ['Preparing text recognition (first time takes about a minute)…', 'అక్షర గుర్తింపు సిద్ధమవుతోంది (మొదటిసారి ఒక నిమిషం)…'], x_ocrPage: ['Reading page {p} of {n}…', 'పేజీ {p}/{n} చదువుతోంది…'], x_ocrRun: ['Recognising text…', 'అక్షరాలను గుర్తిస్తోంది…'],
  filledN: ['{n} fields filled from the letter (green). Check once and press Save.', 'లేఖ నుండి {n} వివరాలు నిండాయి (ఆకుపచ్చ). ఒకసారి చూసి సేవ్ నొక్కండి.'],
  filledNone: ['Could not identify fields. Please type them.', 'వివరాలు గుర్తించలేకపోయింది. దయచేసి టైప్ చేయండి.'],
  seeText: ['Show text read', 'చదివిన పాఠ్యం చూపు'], badType: ['Only PDF or image files are allowed.', 'PDF లేదా చిత్రం మాత్రమే.'], tooBig: ['File is larger than 25 MB.', 'ఫైల్ 25 MB కంటే పెద్దది.'],
  fileSaved: ['letter attached', 'లేఖ జత చేయబడింది'], fileFail: ['record saved, but the letter file was not attached', 'రికార్డు సేవ్ అయింది, కానీ లేఖ ఫైల్ జత కాలేదు'],
  viewLetter: ['View letter', 'లేఖ చూడండి'],
}
const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void; t: (k: string) => string }>({ lang: 'en', setLang: () => {}, t: k => k })
export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setL] = useState<Lang>(() => (localStorage.getItem('eo-lang') as Lang) || 'en')
  const setLang = (l: Lang) => { setL(l); try { localStorage.setItem('eo-lang', l) } catch { /* ignore */ } }
  const t = (k: string) => (T[k] ? T[k][lang === 'te' ? 1 : 0] : k)
  return <Ctx.Provider value={{ lang, setLang, t }}>{children}</Ctx.Provider>
}
export const useI18n = () => useContext(Ctx)
