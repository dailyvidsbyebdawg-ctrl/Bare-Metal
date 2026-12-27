# Bare Metal

A 3D game about building AI computers. Start in a studio apartment during a lockdown, hunt used parts on uBay, build rigs part by part, keep them cool and powered, and train models until one beats Claude. Runs in any phone or computer browser.

**Play it:** https://dailyvidsbyebdawg-ctrl.github.io/Bare-Metal/

## Put it on your home screen

- **iPhone or iPad:** open the link in Safari, tap Share, then Add to Home Screen.
- **Android:** open the link in Chrome, tap the menu, then Install app or Add to Home screen.

Open it from the icon from then on. It runs full screen and works without a connection after the first visit.

## Bring over an old save

In the old copy of the game, open the phone in the game, then Settings, and copy the save code. Paste it in the same place here.

## Play with someone next door

1. Open the phone in the game, then **Street**, and start a street.
2. Give the other person the 6-character code. It works once.
3. They tap **Join someone's street** on the start screen.

You each keep your own apartment, money and clock. You can visit, trade, send gifts, lend fish, build at one bench and launch models together. Your save also goes online, so you can move to a new device with the key on the Street page.

## What's in here

| File | What it does |
| --- | --- |
| `index.html` | The page |
| `sim.js`, `shop.js`, `folks.js` | Rules: money, power, heat, training, shops, people |
| `world.js`, `street.js`, `parts.js` | Everything 3D |
| `net.js`, `coop.js` | Online saves and playing together |
| `config.js` | Address and public key of the online service |
| `sw.js`, `pwa.js` | Offline play and update messages |
| `supabase/schema.sql` | The online database |
| `lib/` | three.js and supabase-js (both MIT licensed) |

The key in `config.js` is meant to be public. It can only call the game's own functions, and each player's data needs that player's secret, which stays on their device.
