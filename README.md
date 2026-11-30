# VOICELY AI — Speak. Understand. Act.

A mobile-first, multilingual voice-first civic complaint assistant prototype for India.

## Core flow
1. Citizen speaks or types a civic issue.
2. Browser speech recognition transcribes speech where supported.
3. The prototype classifies common complaint categories.
4. Citizen adds area and/or landmark, severity and optional photo.
5. Complaint is reviewed and read aloud using browser text-to-speech.
6. Citizen explicitly approves; complaint is saved in browser local storage.

## Run locally
No API keys, paid services, build step or package installation required.

- Open `index.html` in a modern browser, preferably Chrome or Edge.
- For microphone access, serve the folder from localhost:
  - Python: `python -m http.server 8000`
  - Open `http://localhost:8000`
- Allow microphone permission.
- Select Telugu or English, speak a complaint, add location, review and approve.

## Important limitations
- Browser speech recognition availability and language quality depend on browser, operating system, network and device. Telugu and English options are provided; actual recognition must be tested on the target device.
- The category extraction is a lightweight prototype rule set, not a production AI model.
- Complaint records are stored only in this browser's local storage; clearing browser data removes them.
- No municipal API is connected. The app does **not** officially file complaints and does not create official reference numbers. It prepares and locally saves complaint details for the citizen to submit through an official channel.
- Photo evidence is optional and is stored locally with the complaint in this browser; it is not uploaded to a server.

## Demo scenario
Say: "There is a large pothole near the main road beside my school."
Enter location: "Nuzvid"
Enter landmark: "Near the school main gate"
Review the complaint, use Read aloud, then approve and show the saved history.

## Stack
HTML, CSS and vanilla JavaScript; Web Speech API (browser-dependent); SpeechSynthesis API; localStorage.

## Privacy
This demo stores complaint text in local browser storage. Do not enter sensitive personal information. No data is sent to a server.
