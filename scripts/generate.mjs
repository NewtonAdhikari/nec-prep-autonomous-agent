import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root = process.cwd();
const date = process.env.POST_DATE || new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kathmandu", year: "numeric", month: "2-digit", day: "2-digit"
}).format(new Date());
const lib = JSON.parse(await fs.readFile(path.join(root, "content/library.json"), "utf8"));
const out = path.join(root, "public", "media", date);
await fs.mkdir(out, { recursive: true });

const dayNumber = Math.floor(Date.parse(`${date}T00:00:00Z`) / 86400000);
const pick = (arr, offset=0) => arr[((dayNumber + offset) % arr.length + arr.length) % arr.length];
const slots = [
  {id:1, time:"08:00", kind:"quiz", approval:"automatic"},
  {id:2, time:"11:00", kind:"promotion", approval:"required"},
  {id:3, time:"14:00", kind:"tip", approval:"automatic"},
  {id:4, time:"17:00", kind:"feature", approval:"required"},
  {id:5, time:"20:00", kind:"motivation", approval:"required"}
];

function escapeXml(s="") {
  return String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
}
function wrap(text, max=28) {
  const words = String(text).split(/\s+/); const lines=[]; let line="";
  for (const word of words) {
    if ((line+" "+word).trim().length > max && line) { lines.push(line); line=word; }
    else line=(line+" "+word).trim();
  }
  if (line) lines.push(line);
  return lines.slice(0,5);
}
function svgCard({eyebrow,title,body,footer,portrait=false}) {
  const w=portrait?1080:1080, h=portrait?1920:1080;
  const c=lib.colors;
  const titleLines=wrap(title, portrait?20:26);
  const bodyLines=wrap(body, portrait?27:39);
  const titleY=portrait?580:410, bodyY=titleY+titleLines.length*(portrait?82:76)+55;
  const titleSvg=titleLines.map((l,i)=>`<text x="82" y="${titleY+i*(portrait?82:76)}" font-size="${portrait?68:64}" font-weight="800" fill="${c.text}">${escapeXml(l)}</text>`).join("");
  const bodySvg=bodyLines.map((l,i)=>`<text x="86" y="${bodyY+i*(portrait?54:48)}" font-size="${portrait?36:34}" fill="#D8E2EE">${escapeXml(l)}</text>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${c.background}"/><stop offset="1" stop-color="#243B55"/></linearGradient></defs>
  <rect width="100%" height="100%" fill="url(#g)"/>
  <circle cx="${portrait?900:920}" cy="130" r="230" fill="${c.primary}" opacity=".12"/>
  <rect x="72" y="72" width="190" height="12" rx="6" fill="${c.primary}"/>
  <text x="82" y="${portrait?205:205}" font-size="38" font-weight="700" letter-spacing="4" fill="${c.primary}">${escapeXml(lib.brand)}</text>
  <text x="82" y="${portrait?300:300}" font-size="26" fill="${c.accent}" letter-spacing="3">${escapeXml(eyebrow.toUpperCase())}</text>
  ${titleSvg}${bodySvg}
  <rect x="82" y="${h-245}" width="${w-164}" height="2" fill="#FFFFFF" opacity=".2"/>
  <text x="82" y="${h-170}" font-size="31" font-weight="700" fill="${c.primary}">${escapeXml(footer)}</text>
  <text x="82" y="${h-112}" font-size="25" fill="#D8E2EE">${escapeXml(lib.website.replace("https://",""))}</text>
  </svg>`;
}
const hashtags = "#NECPREP #EngineeringPreparation #EngineeringStudents #ExamPreparation #StudySmart";
function makePost(slot) {
  if (slot.kind==="quiz") {
    const q=pick(lib.quizzes,0);
    return { ...slot, title:"Daily Engineering Challenge", body:q.question, detail:q.options.map((x,i)=>`${String.fromCharCode(65+i)}. ${x}`).join("   "), caption:`🧠 ${q.topic} challenge!\n\n${q.question}\n${q.options.map((x,i)=>`${String.fromCharCode(65+i)}. ${x}`).join("\n")}\n\nComment your answer, then check the answer below: ${q.answer}.\n${q.explanation || "Review the concept and verify it with your study material."}\n\nExplore NEC PREP: ${lib.website}\n${hashtags}`, answer:q.answer, topic:q.topic, format:"image" };
  }
  if (slot.kind==="promotion") {
    const text=pick(lib.promotions,1);
    return {...slot,title:"Make Your Preparation Count",body:text,detail:"Explore NEC PREP",caption:`📚 ${text}\n\nVisit: ${lib.website}\n${hashtags}`,format:"image"};
  }
  if (slot.kind==="tip") {
    const t=pick(lib.tips,2);
    return {...slot,title:t.title,body:t.body,detail:"Save this tip for your next study session.",caption:`💡 Study tip: ${t.title}\n\n${t.body}\n\nFind preparation resources at ${lib.website}\n${hashtags}`,format:"image"};
  }
  if (slot.kind==="feature") {
    const text=pick(lib.approved_features,3);
    return {...slot,title:"Your NEC PREP Study Companion",body:text,detail:"Visit the website to explore.",caption:`🚀 ${text}\n\nStart here: ${lib.website}\n${hashtags}`,format:"image"};
  }
  const body=pick(lib.motivations,4);
  return {...slot,title:"Keep Moving Toward Your Goal",body,detail:"NEC PREP • Prepare smarter. Practice consistently.",caption:`🎯 Your preparation journey is built one focused session at a time.\n\n${body}\n\nVisit ${lib.website}\n${hashtags}`,format:"image"};
}

const posts=[];
for (const slot of slots) {
  const p=makePost(slot);
  const imageName=`post-${String(p.id).padStart(2,"0")}.jpg`;
  const svg=svgCard({eyebrow:p.kind==="quiz"?"Daily Challenge":p.kind,title:p.title,body:p.body,footer:"VISIT NEC PREP",portrait:false});
  const imagePath=path.join(out,imageName);
  await sharp(Buffer.from(svg)).jpeg({quality:90}).toFile(imagePath);
  p.image=`media/${date}/${imageName}`;
  p.approval = slot.approval;
  posts.push(p);
}
await fs.writeFile(path.join(root,"public","daily-manifest.json"),JSON.stringify({date,timezone:"Asia/Kathmandu",posts},null,2));
console.log(`Generated ${posts.length} image posts for ${date}`);
