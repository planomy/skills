# SkillsLab agent instructions

Read CONTENT_STANDARDS.md before creating, editing or reviewing any learning content. Treat its requirements as acceptance criteria, not suggestions.

- Preserve existing student progress, stable question IDs, skill ordering, account data and reporting compatibility. Do not silently change IDs or scoring semantics.
- Keep changes scoped to the requested task; do not redesign the dashboard or infrastructure during content revisions.
- Review existing code and question schema before editing. Where a new exercise needs different scoring or feedback, explicitly implement and test that behaviour rather than forcing it into an unsuitable existing format.
- Validate all affected bands, answer keys, accepted alternatives, rendering and reporting. Report tests actually run and limitations; never claim a full audit from sampling.
- Preserve strong existing questions. Do not bulk regenerate without a quality review.
- Follow the owner's latest explicit instructions if they supersede these defaults.

## Efficient maintenance (bobblab)

- Start with CODEMAP.md. Locate the feature by its named entry points, then read only the relevant function, selector, or small line range and direct dependencies. Use targeted searches rather than dumping whole large files or the entire repository into context.
- Prefer a checked-out Git workspace and a small diff. If a connector requires whole-file upload, transfer bytes without echoing them into the model's context. Never repeatedly fetch an unchanged file. Keep tool output short; avoid parallel agents and broad audits for routine fixes.
- Keep new code in focused feature modules. Do not append unrelated features to existing monoliths. Warn the owner when a module approaches 1,000 lines or 100 KB; densely packed long lines count as complexity too. Data banks and generated assets are exceptions.
- Maintain CODEMAP.md when moving responsibilities, changing dependencies, adding assets or modifying test entry points. Distinguish shared application logic from Classic and Imaginarium presentation.
- Separate refactoring from feature changes. Agree on significant architectural changes with the owner; move one small, independently testable package at a time. Preserve public functions, script load order, CSS cascade, saved data, and routes. Never bypass release tests.
- For routine changes run only the affected checks (syntax plus a focused functional test when practical), then commit once. Report exactly what was tested and what remains unverified. Avoid repeated deployment polling; the owner will visually test on Railway.
- Keep GitHub as the source of truth. Verify branch head before writing and never overwrite concurrent changes. Use a separate branch for structural refactors until accepted.
- Use lowercase **bobblab** in user-facing text. Retain legacy technical identifiers when changing them risks data compatibility.
