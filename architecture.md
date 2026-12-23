# Tesla Currency Online — Architecture & Design

## Architecture

This is a static, multi-page HTML/CSS/JavaScript web project copied from the public `Nyerho/teslabroker` repository. Existing Firebase client modules, page-level scripts, and shared styles are preserved as the functional base. The project is served as static files from the project root on port 3000; no new server or database layer is introduced in this visual-copy pass.

## Design

### Design Movement
Screenshot-led dark fintech minimalism: compact mobile utility UI paired with a confident editorial landing page.

### Core Principles
- Make the account state immediately legible: balance, profit, actions, and history are always above the fold on dashboard views.
- Use near-black navy surfaces, electric cyan highlights, and restrained lime/teal status colors for a focused trading atmosphere.
- Keep actions compact and tactile on mobile, with rounded cards and high-contrast controls.
- Preserve the repository's existing flows and URLs while changing the visible brand and presentation.

### Color Philosophy
The homepage uses warm black and Tesla red to echo the supplied “Tesla Currency Online” screenshot. Authenticated screens use deep navy panels with cyan and mint accents so account data feels operational rather than promotional.

### Layout Paradigm
A narrow-screen-first stacked composition: branded top rail, short action strip, dense market cards, then account panels. Desktop expands the same flow into a two-column workspace without changing the hierarchy.

### Signature Elements
- Tesla red wordmark treatment with a compact mark.
- Dense navy metric cards with thin blue borders and small uppercase labels.
- Cyan/teal action controls and status chips that read like a trading terminal.

### Interaction Philosophy
Every major action is visible as a button or direct navigation link. Hover and focus states are understated; dashboard controls favor immediate feedback and short paths over decorative motion.

### Animation
Keep existing hero fades and card hover lifts, but avoid motion in the dashboard that could distract from balances or transaction status. Respect reduced-motion preferences.

### Typography System
Use Space Grotesk for display labels and headings, with DM Sans for dense account metadata, forms, and controls.

### Brand Essence
A focused digital-currency workspace for investors who want a direct view of their money and next move. Personality: direct, confident, watchful.

### Brand Voice
Headlines are short and decisive. Example lines: “Join the latest investors.” “Your balance, clearly in view.”

### Wordmark & Logo
Use the existing TeslaBroker mark as the compact icon, paired with the wordmark “Tesla Currency Online” on the landing page and “Tesla Group” in the compact member dashboard header to match the supplied screenshots.

### Signature Brand Color
Tesla red `#e21d35` is the ownable brand accent; deep navy `#070d28` is the product surface.
