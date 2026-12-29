# NEC PREP Autonomous Social Media Agent

GitHub Actions automation for five daily image posts to a Facebook Page and Instagram Professional account. No FFmpeg, video generation, or local always-on computer is required.

## Daily schedule (Asia/Kathmandu)

| Nepal time | Slot | Content | Approval |
|---|---:|---|---|
| 08:00 | 1 | Engineering MCQ / quiz image | Automatic |
| 11:00 | 2 | NEC PREP promotion image | Required |
| 14:00 | 3 | Study tip image | Automatic |
| 17:00 | 4 | Platform highlight image | Required |
| 20:00 | 5 | Exam motivation image | Required |

Each approved slot is published to Facebook and Instagram (up to ten platform publications per day).

## Requirements

- GitHub repository and GitHub Actions enabled.
- Node.js 22 for local testing (GitHub runner installs Node.js 22).
- Meta Developer app and eligible Facebook Page / Instagram Professional account.
- Sharp is the only application dependency. No FFmpeg is used.

## GitHub setup

1. Push this project to a GitHub repository and keep the files at the repository root.
2. In **Settings → Pages**, select **GitHub Actions** as the build/deployment source.
3. In **Settings → Environments**, create `meta-content-approval`; add yourself or a trusted person as a required reviewer. Keep `github-pages` without required reviewers.
4. In **Settings → Actions → General**, allow read/write access to repository contents. The workflow records publication IDs in `state/published.json`.
5. Add these repository Actions secrets: `FACEBOOK_PAGE_ID`, `INSTAGRAM_USER_ID`, and `META_PAGE_ACCESS_TOKEN`.
6. Add repository variable `META_GRAPH_VERSION` with a currently supported Meta Graph API version.
7. Run **Actions → NEC PREP - Hybrid social publishing → Run workflow**, starting with slot 1.

`PUBLIC_MEDIA_BASE_URL` is not required: the workflow uses the GitHub Pages deployment URL.

## Hybrid approval

Slots 1 and 3 publish automatically. Slots 2, 4 and 5 wait for a reviewer in the `meta-content-approval` environment. GitHub Environment required reviewers must be configured for this gate to work.

## Local verification

```powershell
npm install
npm test
$env:POST_DATE = "2026-12-30"
npm run generate
```

Generated images and the manifest are placed under `public/`. The project does not run the live publisher locally unless `npm run publish` is explicitly executed with valid Meta credentials.

## Meta permissions

For the Facebook Login route, common permissions include `pages_show_list`, `pages_read_engagement`, `pages_manage_posts`, `instagram_basic`, and `instagram_content_publish`. Exact requirements depend on Meta's current API route and policies. Never commit access tokens or paste them into chat.

Official documentation:
- https://developers.facebook.com/docs/instagram-platform/content-publishing/
- https://developers.facebook.com/docs/graph-api/

## Content review

Edit `content/library.json`. Verify all quiz answers, explanations, promotional copy and feature claims against the current NEC syllabus and actual portal functionality before enabling unattended publication.

## Duplicate protection and limitations

A channel-level ledger skips a Facebook or Instagram slot/date already recorded as published. If Meta accepts a post but the runner crashes before recording it, inspect the social account before retrying to avoid duplicates. GitHub scheduled workflows are best-effort and can start late.

## Security

Store Meta tokens only in GitHub Actions Secrets. Limit environment reviewers. Rotate credentials if exposed. Do not place student records or private information in public media assets.
