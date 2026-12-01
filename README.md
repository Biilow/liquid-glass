# Liquid Glass

A theme mod for Claude Code sessions in the Claude desktop app, on macOS and Windows. Panels frost over a moving backdrop you pick, with a tint, strength and blur of your choosing.

Type `/glass` to open the settings panel: backdrop, tint, strength, blur, motion, pointer, pointer size and glass messages. Changes apply at once and are remembered. `/glass motion lively` and the like set one from the keyboard, and `/glass reset` restores the defaults.

**Pointer** sets what the mouse does to a moving backdrop: `glow` (the default) lights the shader scenes around it, `liquid` drags any backdrop along behind it like water, and `off` leaves the backdrop alone. **Size** (drag the slider under Pointer, or type `/glass size 1.5`) makes the glow or the wake smaller or bigger, from 0.5× to 3×. Nothing follows the pointer while Motion is still.

Twenty-two backdrops and Photo wash, from felt and paper textures to shader scenes like water ripples, clouds and halftone. All art is vector, drawn in code; several scenes began as AI-generated drawings, redrawn as vector. No image files are bundled.

**Photo wash** makes a backdrop from a photo of yours: `/glass-photo ~/Pictures/beach.jpg`, or press **Choose a photo…** under the backdrops in the panel (or paste the path into the field beside it). On Windows a path looks like `/glass-photo C:\Users\you\Pictures\beach.jpg` (or `~\Pictures\beach.jpg`). The photo is shrunk on your computer to six colours with a tool the system already has (`sips` on macOS, PowerShell on Windows); only those colours are kept, and nothing is sent anywhere. Windows reads JPEG, PNG, GIF, BMP and TIFF photos.

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install liquid-glass --marketplace Biilow/liquid-glass
```

From a shell:

```bash
claude plugin install liquid-glass --marketplace Biilow/liquid-glass
```

Answer `y` to add the marketplace, then pick a scope (user is first). In the desktop app, where `/plugin` does not run: click + next to the prompt box, then Plugins, Add marketplace with `Biilow/liquid-glass`, then Add plugin. Start a new session afterwards, then type `/glass`.

## Licence

MIT, see `LICENSE`, except `hooks/make-colors.js` and `hooks/make-colors.d.ts`, which are copied unchanged from Anthropic's Claude Code mod kit and remain Anthropic's.

An independent fan project, not affiliated with or endorsed by Apple or Anthropic.
