# The Headright Game

A historical simulation of the Virginia Headright System (1620s) built with React, designed to teach 7th-grade students about structural inequality through gameplay.

## 🎮 [Play Live](https://headright-game-ity5lpsuv-tim-kerns-projects.vercel.app)

## What is this?

The **Headright System** promised 50 acres of land to anyone who came to Virginia. Sounds fair, right?

The catch: **The land went to whoever PAID for the passage, not whoever MADE the journey.**

This game lets students experience that inequality firsthand by simulating the system with 20 colonists (1 human player + 19 bots).

## The Experience

### If you're assigned "Wealthy Planter" (18% chance):
- You start with 16 land claims (yourself + 15 sponsored servants)
- You claim the best riverfront land immediately
- You watch your estate grow effortlessly

### If you're assigned "Indentured Servant" (82% chance):
- You have 1 land claim... but you can't use it yet
- You must **work for 7 years** (7 game rounds) before you can claim land
- During those 7 years, you watch the map fill with purple (Planter) claims
- You read excerpts from **Richard Frethorne's letter** — a 12-year-old indentured servant who wrote desperate pleas for rescue before dying in Virginia
- When you're finally free, most of the good land is gone

## Educational Goals

Students learn that:
1. **"Fair rules" ≠ Fair outcomes** — The headright system had the same rules for everyone, but vastly different results
2. **Capital creates wealth faster than labor** — Planters accumulate land by spending money, not working
3. **Waiting is a cost** — By the time servants are free, opportunity has passed
4. **History has human faces** — Richard Frethorne's letters connect the game mechanics to real suffering

## Tech Stack

- **React** (Vite)
- **TailwindCSS** for styling
- **Framer Motion** for animations
- **TypeScript** for type safety

## Running Locally

```bash
# Install dependencies
npm install

# Run dev server
npm run dev

# Build for production
npm run build
```

## Deploying

This project is deployed on **Vercel**. Any push to the `master` branch will trigger a new deployment.

To deploy manually:
```bash
vercel --prod
```

## Deploying to GitHub

```bash
# Commit your changes
git add -A
git commit -m "Your commit message"

# Push to GitHub
git push origin master
```

## For Teachers

### Classroom Setup

1. **Share the live link** with students
2. Students play individually (takes ~5-10 minutes)
3. **Discussion after gameplay**:
   - "How did it feel when you couldn't claim land?"
   - "Who got the riverfront land? Why does that matter?"
   - "Does this remind you of anything in modern society?"

### Historical Context

- **Headright System**: 1618-1700s in Virginia
- **Mortality Rate**: 40-50% of servants died before finishing their contracts
- **Richard Frethorne**: Age ~12, sent to Virginia in 1622, died ~1624
- **Bacon's Rebellion (1676)**: Poor whites + Black people united against planters, terrifying the elite and leading to stricter race-based slavery laws

### Curriculum Connections

- **Economics**: Capital vs. Labor
- **Math**: Ratios, percentages, averages (built into results screen)
- **Primary Sources**: Richard Frethorne's letter
- **Structural Analysis**: How "neutral" systems produce inequality

## Credits

Created by **Tim Kerns** for 7th-grade Social Studies at Black Rock Middle School.

Originally built as a vanilla JS single-page app, remastered in React to enhance the educational impact.

## License

MIT License - Feel free to use this in your classroom!
