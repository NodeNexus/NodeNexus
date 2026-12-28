# The pictures of my profile

[build.mjs](build.mjs) draws the board and the serial monitor. A [workflow](../.github/workflows/snake.yml) runs it every night and puts the pictures on the branch [output](https://github.com/NodeNexus/NodeNexus/tree/output), where the profile takes them from.

| To change | Edit |
|:--|:--|
| the pins, and what stands next to them | [pins.mjs](pins.mjs) |
| the lines in the serial monitor | `news` and `log` in [monitor.mjs](monitor.mjs) |
| the board | [board.mjs](board.mjs) |
| the film on its screen | [pocketos.png](pocketos.png), 78 pictures of 128 × 128, and [pocketos.json](pocketos.json), which says how long each one stays |

After a push to `main`, the profile has the new pictures within a few minutes. To see them before that:

```sh
GITHUB_TOKEN=$(gh auth token) node profile/build.mjs dist
```

There is nothing to install, Node.js 20 or later is enough. The pictures come in a dark and a light version, and in a narrow one for phones.

## Made with

- the fonts [Barlow](https://github.com/jpt/barlow) and [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono), cut down to the letters that are needed. Both are under the SIL Open Font License ([Barlow](fonts/LICENSE-Barlow.txt), [JetBrains Mono](fonts/LICENSE-JetBrainsMono.txt))
- the logos of [Simple Icons](https://simpleicons.org)
- the Hershey letters for the print on the board, see [silk.mjs](silk.mjs)
- [snk](https://github.com/Platane/snk) for the snake
