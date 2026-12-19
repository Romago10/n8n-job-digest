# Automated Job Search Digest

I originally built this workflow because I was spending a lot of time sorting through job listings that weren't relevant to what I was looking for. I wanted to automate that process and have new listings delivered in a way that made it easier to decide which roles were worth exploring.

The workflow was designed to run every six hours, collect listings from JSearch (RapidAPI) and RemoteOK, combine and deduplicate the results, rank jobs against a configurable list of skills, and send an HTML email digest through Gmail.

The parts that are most interesting to me are not specific to job searching. The same pattern of collecting information from different sources, normalizing it, filtering it against defined criteria, and delivering useful results can be applied to other monitoring and reporting problems.

## How it works

```mermaid
graph LR
  A[Schedule] --> B[JSearch]
  A --> C[RemoteOK]
  B --> D[Normalize and merge]
  C --> D
  D --> E[Deduplicate and score]
  E --> F[Build digest]
  F --> G[Gmail]
```

![Original workflow](docs/img/workflow.png)

## Example digest

<img width="900" alt="Example scored job search email digest" src="https://github.com/user-attachments/assets/e3ece613-7d65-4ad2-a09f-37c61b033e8b" />

## Try the offline example

[workflow/offline_demo.json](workflow/offline_demo.json) is a new, inactive example workflow containing fictional jobs, the scoring code, and the digest preview. It has no HTTP request or Gmail nodes, credentials, schedule, or external side effects. It is not an export of my original live workflow.

Import the JSON in an existing n8n instance and run it manually. The final node previews a subject line and HTML body rather than sending an email. The example uses the standard manual trigger and Code nodes; importing into a live n8n installation still needs to be checked.

The underlying JavaScript can also be exercised without n8n or an API. With Node.js 18+ installed, run from the repository root:

```bash
node --test tests/test_workflow.js
```

The tests check scoring, batch deduplication, filtering, digest generation, and handling of untrusted job data.

## Configure a live workflow

The original live export is not currently in this repository. To recreate its structure, use the architecture above:

1. Create a schedule trigger and configure it for every six hours.
2. Add HTTP request nodes for JSearch and RemoteOK. Configure the JSearch key using n8n credentials. Inspect each response and normalize listings to individual items with `title`, `company`, `description`, `location`, `url`, and optional `tags` (an array). Exclude any response metadata from the listings.
3. Merge the normalized streams. Add a Code node in **Run Once for All Items** mode and paste [workflow/scoring.js](workflow/scoring.js). Edit the skill terms and result limit at the top of that file.
4. Feed the ranked items into a second Code node using [workflow/email_template.js](workflow/email_template.js). If no roles match, the scoring node returns an empty list.
5. Configure a Gmail node with your own credentials and recipient, using the generated `subject` and `html` fields. Preview and test before enabling the schedule.

Keep credentials out of version control. The [example environment file](.env.example) contains placeholders for local configuration, not live keys. External API terms, limits and access costs are separate from the repository.

## Limitations and next steps

- The scoring method is a simple keyword heuristic, not a prediction of hiring suitability. Remote status and role eligibility still need manual review.
- Deduplication applies within each batch. I would add durable storage to avoid repeating results across scheduled runs.
- The workflow replaced repeated manual searches with a scheduled digest, but I haven't documented a measured time-saving comparison.
- A complete sanitized export of the live workflow, with source normalization and delivery configured, is a future addition.

[LinkedIn project walkthrough](https://www.linkedin.com/posts/rowan-celestino_automation-ai-dataanalytics-activity-7376020052971565056-w-I3)

License: [MIT](LICENSE).
