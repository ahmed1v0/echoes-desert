# Localization

## Language strategy
Arabic is the primary language. English is the secondary language for the public demo.

Players can select either language in game settings. The public landing page also opens its selected language directly in the game. The browser stores the selection with audio settings and chapter progress.

## Requirements
- Arabic UI uses right-to-left layout where appropriate.
- English UI uses left-to-right layout.
- Avoid hard-coded user-facing strings inside gameplay logic.
- Keep mission text, dialogue, prompts and menus in a structured localization source.
- Use a consistent Arabic register and terminology.
- Verify punctuation, numerals, alignment and mixed Arabic/Latin text.
- Ensure text does not overflow at supported viewport sizes.

## Content review
Arabic text must be reviewed by a fluent speaker. English translation should preserve meaning and tone rather than translate word-for-word.

## Testing
Test every screen in both languages, including:
- Main menu and settings.
- Controls and interaction prompts.
- Guide dialogue.
- Mission objectives and discovery messages.
- Pause and completion screens.
- Error and loading messages.

## Open questions
- Formal Arabic versus a light conversational register.
- Whether subtitles are always enabled for spoken content.
- Whether language is selected on first launch or inferred from a user choice.
