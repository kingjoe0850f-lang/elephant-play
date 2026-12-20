# Elephant Play

[![Two screens. One sofa. Watch together with synced playback, voice and chat on desktop.](media/movie-night.png)](https://github.com/kingjoe0850f-lang/elephant-play/releases/tag/v1.4.0)

**[Download 1.4.0 for desktop](https://github.com/kingjoe0850f-lang/elephant-play/releases/tag/v1.4.0)** · [Report a playback issue](https://github.com/kingjoe0850f-lang/elephant-play/issues)

When someone says “wait, go back,” either of you can rewind. Pair your video tabs, talk over voice and send reactions without leaving the movie.

[Chrome Web Store](https://chromewebstore.google.com/detail/dcjikmomjmlgcfjjccnelniaogfchbbb) · [Browser setup](https://elephant-play-seven.vercel.app/setup.html) · [Privacy](https://elephant-play-seven.vercel.app/privacy.html)

## Desktop 1.4.0

Use the GitHub release above for paired tabs and floating chat. The store may carry an earlier release.

1. Install on both computers. Open **Watch Room** and send the invite privately.
2. Add a public video page. Supported Miruro watch links can open automatically. For other sites select **Pair movie tab** and grant optional site access if needed.
3. Keep the room open. Either viewer can play, pause, seek or change speed on compatible players. Some browsers require an initial click.
4. Open the circular chat bubble to reply or react. It fades when idle. Choose **Join voice** to opt into microphone access.

## Run from source

Chrome, Edge and Brave users can enable Developer mode in Extensions and load the chromium directory unpacked. For Firefox desktop 140+, load firefox/manifest.json as a temporary add-on through about:debugging. This Firefox build is unsigned and experimental.

Both folders are self-contained. To package one, zip its contents with manifest.json at the archive root. Each folder includes PeerJS and its MIT notice in LICENSE.txt.

## Privacy and compatibility

Only invite people you trust. Anyone with the link can join, see recent messages and control playback. Participants receive the shared URL. Never share private links or tokens. Use the room tab for private messages since a movie site could observe keystrokes in the overlay. Unpair before navigating elsewhere.

Voice and data use WebRTC and public PeerJS signaling. Participants may learn network addresses. Some networks block direct connections. The host must stay online. Each viewer needs their own authorized access. Playback quality depends on each connection and provider. Protected players, ads and native fullscreen can limit synchronization or chat.

## Testing and feedback

Two temporary Edge profiles with a sample embedded video and simulated microphones verified invite joining, chat delivery, voice connection, mute status, two-way playback controls and episode navigation. Real providers and Firefox still need wider testing.

Report issues with browser version, player type and steps to reproduce. Remove room codes, personal information and private URLs.
