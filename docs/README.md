# Echoes of the Desert — Documentation

This directory is the project documentation source of truth. It separates verified current behavior from proposed work. When implementation differs from these documents, update the documentation or record the deviation; do not silently treat plans as shipped features.

## Product
- [Vision](product/VISION.md)
- [Game design document](product/GAME_DESIGN_DOCUMENT.md)
- [Gameplay and mechanics](product/GAMEPLAY_AND_MECHANICS.md)
- [World and environment](product/WORLD_AND_ENVIRONMENT.md)
- [Story and narrative](product/STORY_AND_NARRATIVE.md)
- [Localization](product/LOCALIZATION.md)

## Engineering
- [Technical overview](architecture/TECHNICAL_OVERVIEW.md)
- [Codebase structure](architecture/CODEBASE_STRUCTURE.md)
- [Game systems](architecture/GAME_SYSTEMS.md)
- [Asset pipeline](architecture/ASSET_PIPELINE.md)
- [Performance guidelines](architecture/PERFORMANCE_GUIDELINES.md)

## Design
- [Visual direction](design/VISUAL_DIRECTION.md)
- [UI/UX guidelines](design/UI_UX_GUIDELINES.md)
- [Audio design](design/AUDIO_DESIGN.md)
- [Accessibility](design/ACCESSIBILITY.md)

## Delivery
- [Roadmap](development/ROADMAP.md)
- [Backlog](development/BACKLOG.md)
- [Milestones and acceptance criteria](development/MILESTONES.md)
- [Coding standards](development/CODING_STANDARDS.md)
- [Release checklist](development/RELEASE_CHECKLIST.md)

## Quality and launch
- [Testing strategy](quality/TESTING_STRATEGY.md)
- [Performance testing](quality/PERFORMANCE_TESTING.md)
- [Browser compatibility](quality/BROWSER_COMPATIBILITY.md)
- [Playtesting plan](quality/PLAYTESTING_PLAN.md)
- [Deployment](release/DEPLOYMENT.md)
- [Public launch plan](release/PUBLIC_LAUNCH_PLAN.md)
- [Marketing strategy](release/MARKETING_STRATEGY.md)
- [Social media content](release/SOCIAL_MEDIA_CONTENT.md)
- [Release notes](release/RELEASE_NOTES.md)

## Decisions
- [Architecture decision records](decisions/README.md)
- [ADR-001: Static hosting](decisions/ADR-001-STATIC-HOSTING.md)

## Documentation rules
1. Label statements as **Current**, **Planned**, or **Open question** where status matters.
2. Do not claim an unimplemented feature exists.
3. Keep requirements testable and avoid prescribing implementation details without a reason.
4. Update roadmap, backlog and release checklist when scope or status changes.
5. Keep secrets, credentials, private player data and unpublished personal information out of this directory.
6. Link code changes to the relevant document and acceptance criterion.
