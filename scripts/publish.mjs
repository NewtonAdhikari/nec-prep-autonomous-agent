import fs from "node:fs/promises";
import path from "node:path";

const base = process.env.PUBLIC_MEDIA_BASE_URL?.replace(/\/$/, "");
if (!base) throw new Error("Set PUBLIC_MEDIA_BASE_URL to the public GitHub Pages site URL.");
const pageId = process.env.FACEBOOK_PAGE_ID;
const igId = process.env.INSTAGRAM_USER_ID;
const token = process.env.META_PAGE_ACCESS_TOKEN;
const version = process.env.META_GRAPH_VERSION || "v26.0";
if (!pageId || !igId || !token) throw new Error("Missing FACEBOOK_PAGE_ID, INSTAGRAM_USER_ID or META_PAGE_ACCESS_TOKEN.");

const date = process.env.POST_DATE || new Intl.DateTimeFormat("en-CA", {timeZone:"Asia/Kathmandu",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00Z`))) throw new Error("POST_DATE must be a valid YYYY-MM-DD date.");
const slot = Number(process.env.POST_SLOT || "1");
if (!Number.isInteger(slot) || slot < 1 || slot > 5) throw new Error("POST_SLOT must be an integer from 1 to 5.");
const manifest = JSON.parse(await fs.readFile(path.join("public", "daily-manifest.json"), "utf8"));
const post = manifest.posts.find(p => p.id === slot);
if (!post) throw new Error(`No post found for slot ${slot}`);
if (post.approval === "required" && process.env.GITHUB_ACTIONS === "true" && process.env.APPROVAL_GATE_PASSED !== "true") {
  throw new Error("This promotional post requires the GitHub meta-content-approval environment gate.");
}

const graph = `https://graph.facebook.com/${version}`;
const ledgerPath = path.join("state", "published.json");
await fs.mkdir(path.dirname(ledgerPath), {recursive:true});
let ledger = {schemaVersion:1, publications:{}};
try { ledger = JSON.parse(await fs.readFile(ledgerPath, "utf8")); } catch (e) { if (e.code !== "ENOENT") throw e; }
ledger.publications ||= {};

async function api(endpoint, params, method="POST") {
  const body = new URLSearchParams({...params, access_token:token});
  const url = method === "GET" ? `${graph}/${endpoint}?${body}` : `${graph}/${endpoint}`;
  let lastError;
  for (let attempt=0; attempt<4; attempt++) {
    try {
      const res = await fetch(url, {method, headers:method === "POST" ? {"Content-Type":"application/x-www-form-urlencoded"} : undefined, body:method === "POST" ? body : undefined});
      const data = await res.json().catch(()=>({message:"Meta returned a non-JSON response"}));
      if (res.ok && !data.error) return data;
      const code = data.error?.code;
      const retryable = res.status === 429 || res.status >= 500 || [1,2,4,17,32,613].includes(code);
      const err = new Error(`${endpoint}: ${JSON.stringify(data.error || data)}`);
      if (!retryable || attempt === 3) throw err;
      lastError = err;
      const retryAfter = Number(res.headers.get("retry-after"));
      await new Promise(r=>setTimeout(r, Number.isFinite(retryAfter) && retryAfter>0 ? Math.min(retryAfter*1000,60000) : (1000 * 2**attempt)));
    } catch (err) {
      if (attempt === 3 || !/fetch failed|network|timed out|socket/i.test(String(err.message))) throw err;
      lastError = err;
      await new Promise(r=>setTimeout(r,1000 * 2**attempt));
    }
  }
  throw lastError || new Error(`Meta request failed: ${endpoint}`);
}

function publicationKey(channel) { return `${date}:slot-${slot}:${channel}`; }
function alreadyPublished(channel) { return Boolean(ledger.publications[publicationKey(channel)]); }
async function recordPublished(channel, id) {
  ledger.publications[publicationKey(channel)] = {id:String(id), publishedAt:new Date().toISOString(), date, slot};
  await fs.writeFile(ledgerPath, JSON.stringify(ledger,null,2)+"\n");
  console.log(`${channel} recorded in publication ledger.`);
}
const imageUrl = `${base}/${post.image}`;
const caption = post.caption;

async function publishInstagramImage() {
  if (alreadyPublished("instagram")) { console.log("Instagram already published; skipping."); return; }
  const c = await api(`${igId}/media`, {image_url:imageUrl,caption});
  const result = await api(`${igId}/media_publish`, {creation_id:c.id});
  await recordPublished("instagram", result.id);
  console.log("Instagram image published:", result.id);
}
async function publishFacebookImage() {
  if (alreadyPublished("facebook")) { console.log("Facebook already published; skipping."); return; }
  const result = await api(`${pageId}/photos`, {url:imageUrl,caption,published:"true"});
  await recordPublished("facebook", result.post_id || result.id);
  console.log("Facebook image published:", result.id || result.post_id);
}

await publishInstagramImage();
await publishFacebookImage();
