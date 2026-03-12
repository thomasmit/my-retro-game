# Project Structure

## Directory Layout

```
/
├── .kiro/                          # Kiro IDE configuration
│   └── steering/                   # AI assistant guidance files
│       ├── App-building-rules.md   # Workshop-specific rules
│       ├── game-style-guide.md     # Visual design guidelines
│       ├── product.md              # Product overview
│       ├── tech.md                 # Tech stack documentation
│       └── structure.md            # This file
├── game-application/               # Main game directory
│   ├── game.js                     # Core game logic and rendering
│   ├── index.html                  # Game entry point
│   └── kiro-logo.png              # Player sprite image
└── kiro-logo.png                   # Kiro mascot asset (root copy)
```

## File Organization

### game-application/game.js
Main game file containing:
- Game configuration (gravity, speed, canvas dimensions)
- Player object and physics
- Platform definitions with movement properties
- Collectible items (fruits) with scoring
- Particle systems (sparkles, confetti)
- Collision detection (AABB)
- Camera system for side-scrolling
- Rendering functions (background, sprites, UI)
- Game loop using requestAnimationFrame

### game-application/index.html
- Canvas element setup
- UI elements (score, lives, high score display)
- Minimal inline CSS styling
- Script tag loading game.js

### Assets
- `kiro-logo.png` - Used as player character sprite
- All other graphics (fruits, platforms, background) are drawn programmatically using Canvas API

## Code Organization Patterns

### Object Structure
- Configuration objects at top of file
- Game state object for tracking score, lives, win/lose conditions
- Entity objects (player, platforms, collectibles) with properties
- Class-based particle systems

### Function Organization
- Update functions (updatePlayer, updatePlatforms, updateParticles)
- Rendering functions (render, drawGothicBackground)
- Collision detection helpers
- UI update functions
- Game state management (restartGame, loseLife)

### Event Handling
- Keyboard input stored in keys object
- Event listeners at module level
- Input processed in update loop
