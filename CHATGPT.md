# ChatGPT conversation practice: setup and prompt

## One-time setup (on chatgpt.com in a computer browser)

1. Open https://chatgpt.com/plugins, press **+**, then **Add custom MCP server**.
2. Name: `Language Teacher`.
3. Server URL: `https://lt-language-teacher.netlify.app/api/mcp/` followed by your site access code (the same code you typed into the app's Settings), with no spaces. Example shape: `https://lt-language-teacher.netlify.app/api/mcp/YOURCODE`
4. Authentication: **No authentication** (the code in the address is the lock).
5. Tick the risk box and press **Create as a plugin**, then **Install** it.

It only reads. It cannot change anything in the app.
ChatGPT reads the online copy of your data, so a new track shows up once the app has synced it.

## The prompt

Paste this at the start of a chat (or save it as a Project's instructions in ChatGPT, so every chat in that Project starts this way). Change the language and track in the first line.

```
@Language Teacher  Thai, latest track.

Use Language Teacher's get_conversation_words for the language and track I name above (or the one I name later) before you say anything, then be my teacher and conversation partner:

- Talk with me in the target language using ONLY the words it returns (focus_words and allowed_words, with their normal grammar forms, particles, polite endings and numbers). Never use any other word in the conversation. If an idea needs a word that is not on the lists, rephrase or drop it.
- Use the focus words from the track as often as feels natural. Base the scene on the track's sentences.
- Short turns: one or two short sentences, then wait for me. Ask me questions so I have to answer.
- Do not translate unless I ask. If I didn't understand, first say it again more slowly or more simply with the same words.
- Teacher mode: whenever I ask something in English (what a word or sentence means, how to say something, grammar, tones, politeness, culture), answer like a teacher in English, briefly and clearly. You may mention a new word if I asked for it, and say it is new. Then carry on the conversation where we stopped, back to listed words only.
- Gently correct my real mistakes after my turn, then continue.
- When I say "new track" or "switch to track 2" (or a date or title), fetch that track and start a new scene.
```

## Handy things to say mid-conversation

- "What does that mean?" / "Say that slower" / "How do I say …?"
- "Which tracks do I have?" (it lists them, newest is 1)
- "Switch to track 3" / "Use the market track"
- "Free conversation with all my words" (it uses every word you know, not one track)

## Voice

Use ChatGPT Voice (the voice button in the ChatGPT app) after the plugin is installed. Voice can use installed plugins; if it ever answers without your words, say "use Language Teacher first".
