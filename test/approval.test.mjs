import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const source = fs.readFileSync(new URL("../scripts/generate.mjs", import.meta.url), "utf8");
const workflow = fs.readFileSync(new URL("../.github/workflows/daily-posts.yml", import.meta.url), "utf8");
const publisher = fs.readFileSync(new URL("../scripts/publish.mjs", import.meta.url), "utf8");

test("educational slots are automatic and promotional slots require approval", () => {
  for (const [id, approval] of [[1,"automatic"],[2,"required"],[3,"automatic"],[4,"required"],[5,"required"]]) {
    assert.match(source, new RegExp(`id:${id}[^\n]*approval:"${approval}"`));
  }
});

test("promotional slots use the protected GitHub environment", () => {
  assert.match(workflow, /meta-content-approval/);
  assert.match(workflow, /\[\"2\",\"4\",\"5\"\]/);
});

test("publisher has channel-level duplicate protection and retry handling", () => {
  assert.match(publisher, /alreadyPublished/);
  assert.match(publisher, /retryable/);
  assert.match(publisher, /published\.json/);
});

test("image-only build has no FFmpeg or Reel publishing dependency", () => {
  assert.doesNotMatch(source, /ffmpeg|execFileSync|\.mp4|format:"reel"/i);
  assert.match(source, /kind:"motivation"/);
  assert.doesNotMatch(publisher, /publishInstagramReel|publishFacebookVideo|media_type:"REELS"/);
  assert.doesNotMatch(workflow, /Install FFmpeg|p\.video|\["image","video"\]/);
});
